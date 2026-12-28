//! Saving stashes against real storage and libgit2.

#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use std::fs;

use std::{collections::BTreeMap, path::Path};

use git2::{build::CheckoutBuilder, Oid, Status, StatusOptions};
use gitcanvas_core::{
    error::AppError,
    recovery::{RecoveryKind, RecoveryStore, RECOVERY_REF_PREFIX},
    repository::ActiveRepo,
    stash::{get_stash_anchors, get_stashes, StashListRequest},
    stash_write::{
        apply_stash, branch_from_stash, drop_stash, pop_stash, save_and_switch, save_stash,
        undo_drop_stash, ApplyRefusal, ApplyStashOutcome, ApplyStashRequest, BranchFromStashOrigin,
        BranchFromStashOutcome, BranchFromStashRequest, DropStashOutcome, DropStashRequest,
        PopStashOutcome, SaveAndSwitchOutcome, SaveAndSwitchRequest, SaveStashOutcome,
        SaveStashRequest, UndoDropOutcome,
    },
    write_lock::with_repository_write_lock,
};
use support::Fixture;

fn open(fixture: &Fixture) -> ActiveRepo {
    ActiveRepo::validate(fixture.dir.path()).unwrap()
}

fn request(message: &str, include_untracked: bool) -> SaveStashRequest {
    SaveStashRequest {
        message: message.to_owned(),
        include_untracked,
    }
}

/// `main` checked out with a tracked `a.txt` and an ignore rule for `*.log`.
fn fixture() -> (Fixture, Oid) {
    let fixture = Fixture::new();
    let base = fixture.commit_files(
        "refs/heads/main",
        "base",
        &[],
        1_000,
        &[("a.txt", b"a\n"), (".gitignore", b"*.log\n")],
    );
    fixture.repo.set_head("refs/heads/main").unwrap();
    fixture
        .repo
        .checkout_head(Some(CheckoutBuilder::default().force()))
        .unwrap();
    (fixture, base)
}

fn stash_messages(fixture: &Fixture) -> Vec<String> {
    let mut repo = git2::Repository::open(fixture.dir.path()).unwrap();
    let mut messages = Vec::new();
    repo.stash_foreach(|_, message, _| {
        messages.push(message.to_owned());
        true
    })
    .unwrap();
    messages
}

fn dirty_paths(fixture: &Fixture) -> Vec<String> {
    let mut options = StatusOptions::new();
    options.include_untracked(true).recurse_untracked_dirs(true);
    fixture
        .repo
        .statuses(Some(&mut options))
        .unwrap()
        .iter()
        .map(|entry| entry.path().unwrap().to_owned())
        .collect()
}

#[test]
fn save_tracked_changes_with_message() {
    let (fixture, _) = fixture();
    fs::write(fixture.dir.path().join("a.txt"), "changed\n").unwrap();

    let outcome = save_stash(&open(&fixture), &request("my work", false)).unwrap();

    let SaveStashOutcome::Saved { id, message } = outcome else {
        panic!("expected a saved stash");
    };
    assert_eq!(message, "my work");
    let messages = stash_messages(&fixture);
    assert_eq!(messages.len(), 1);
    assert!(messages[0].contains("my work"), "{messages:?}");
    let mut repo = git2::Repository::open(fixture.dir.path()).unwrap();
    let mut ids = Vec::new();
    repo.stash_foreach(|_, _, oid| {
        ids.push(oid.to_string());
        true
    })
    .unwrap();
    assert_eq!(ids, vec![id]);
    assert!(dirty_paths(&fixture).is_empty());
    assert_eq!(
        fs::read_to_string(fixture.dir.path().join("a.txt")).unwrap(),
        "a\n"
    );
}

#[test]
fn save_without_changes_is_refused() {
    let (fixture, _) = fixture();

    let outcome = save_stash(&open(&fixture), &request("nothing", true)).unwrap();

    assert!(matches!(outcome, SaveStashOutcome::NothingToStash));
    assert!(stash_messages(&fixture).is_empty());
}

#[test]
fn save_leaves_untracked_files_when_excluded() {
    let (fixture, _) = fixture();
    fs::write(fixture.dir.path().join("a.txt"), "changed\n").unwrap();
    fs::write(fixture.dir.path().join("new.txt"), "new\n").unwrap();

    save_stash(&open(&fixture), &request("tracked only", false)).unwrap();

    assert_eq!(
        fs::read_to_string(fixture.dir.path().join("new.txt")).unwrap(),
        "new\n"
    );
    assert_eq!(dirty_paths(&fixture), vec!["new.txt".to_owned()]);
}

#[test]
fn save_includes_untracked_but_not_ignored_files() {
    let (fixture, _) = fixture();
    fs::write(fixture.dir.path().join("new.txt"), "new\n").unwrap();
    fs::write(fixture.dir.path().join("debug.log"), "log\n").unwrap();

    let outcome = save_stash(&open(&fixture), &request("with new", true)).unwrap();

    assert!(matches!(outcome, SaveStashOutcome::Saved { .. }));
    assert!(!fixture.dir.path().join("new.txt").exists());
    assert!(fixture.dir.path().join("debug.log").exists());
    assert_eq!(stash_messages(&fixture).len(), 1);
}

#[test]
fn save_defaults_the_message_to_the_branch() {
    let (fixture, _) = fixture();
    fs::write(fixture.dir.path().join("a.txt"), "changed\n").unwrap();

    let outcome = save_stash(&open(&fixture), &request("   ", false)).unwrap();

    let SaveStashOutcome::Saved { message, .. } = outcome else {
        panic!("expected a saved stash");
    };
    assert_eq!(message, "main");
    assert!(stash_messages(&fixture)[0].contains("main"));
}

#[test]
fn save_on_unborn_head_is_refused() {
    let fixture = Fixture::new();
    fs::write(fixture.dir.path().join("new.txt"), "new\n").unwrap();

    let error = save_stash(&open(&fixture), &request("early", true)).unwrap_err();

    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");
    assert!(stash_messages(&fixture).is_empty());
    assert!(fixture.dir.path().join("new.txt").exists());
}

// ---- apply -----------------------------------------------------------------

fn two_files() -> (Fixture, Oid) {
    let fixture = Fixture::new();
    let base = fixture.commit_files(
        "refs/heads/main",
        "base",
        &[],
        1_000,
        &[("a.txt", b"a\n"), ("b.txt", b"b\n")],
    );
    fixture.repo.set_head("refs/heads/main").unwrap();
    fixture
        .repo
        .checkout_head(Some(CheckoutBuilder::default().force()))
        .unwrap();
    (fixture, base)
}

fn newest_id(fixture: &Fixture) -> String {
    let mut repo = git2::Repository::open(fixture.dir.path()).unwrap();
    let mut id = None;
    repo.stash_foreach(|_, _, oid| {
        id.get_or_insert(oid.to_string());
        true
    })
    .unwrap();
    id.unwrap()
}

fn apply_newest(fixture: &Fixture) -> ApplyStashOutcome {
    apply_in(&open(fixture), newest_id(fixture))
}

fn apply_in(active: &ActiveRepo, id: String) -> ApplyStashOutcome {
    apply_stash(active, &ApplyStashRequest { index: 0, id }).unwrap()
}

/// Every file outside `.git` plus the raw index, to prove a refusal wrote nothing.
fn snapshot(root: &Path, index: &Path) -> (BTreeMap<String, Vec<u8>>, Vec<u8>) {
    fn walk(dir: &Path, root: &Path, into: &mut BTreeMap<String, Vec<u8>>) {
        for entry in fs::read_dir(dir).unwrap() {
            let path = entry.unwrap().path();
            if path.file_name().is_some_and(|name| name == ".git") {
                continue;
            }
            if path.is_dir() {
                walk(&path, root, into);
            } else {
                let key = path
                    .strip_prefix(root)
                    .unwrap()
                    .to_string_lossy()
                    .into_owned();
                into.insert(key, fs::read(&path).unwrap());
            }
        }
    }
    let mut files = BTreeMap::new();
    walk(root, root, &mut files);
    (files, fs::read(index).unwrap_or_default())
}

fn status_of(fixture: &Fixture, path: &str) -> Status {
    let repo = git2::Repository::open(fixture.dir.path()).unwrap();
    repo.status_file(Path::new(path)).unwrap()
}

fn read(fixture: &Fixture, path: &str) -> String {
    fs::read_to_string(fixture.dir.path().join(path)).unwrap()
}

fn commit_on_main(fixture: &Fixture, base: Oid, files: &[(&str, &[u8])]) {
    fixture.commit_files("refs/heads/main", "advance", &[base], 2_000, files);
    fixture
        .repo
        .checkout_head(Some(CheckoutBuilder::default().force()))
        .unwrap();
}

#[test]
fn apply_without_overlap_keeps_the_stash() {
    let (fixture, base) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "stashed\n").unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();
    commit_on_main(&fixture, base, &[("a.txt", b"a\n"), ("b.txt", b"b2\n")]);
    let id = newest_id(&fixture);

    let outcome = apply_in(&open(&fixture), id.clone());

    assert!(matches!(outcome, ApplyStashOutcome::Applied { id: ref applied } if *applied == id));
    assert_eq!(read(&fixture, "a.txt"), "stashed\n");
    assert_eq!(read(&fixture, "b.txt"), "b2\n");
    assert_eq!(stash_messages(&fixture).len(), 1);
    assert_eq!(newest_id(&fixture), id);
}

#[test]
fn apply_refuses_a_content_conflict_without_touching_the_tree() {
    let (fixture, base) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "stashed\n").unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();
    commit_on_main(&fixture, base, &[("a.txt", b"other\n"), ("b.txt", b"b\n")]);
    let index = fixture.dir.path().join(".git/index");
    let before = snapshot(fixture.dir.path(), &index);

    let outcome = apply_newest(&fixture);

    let ApplyStashOutcome::Refused { reason, paths } = outcome else {
        panic!("expected a refusal");
    };
    assert_eq!(reason, ApplyRefusal::ContentConflict);
    assert_eq!(paths, vec!["a.txt".to_owned()]);
    assert_eq!(snapshot(fixture.dir.path(), &index), before);
    assert_eq!(stash_messages(&fixture).len(), 1);
}

#[test]
fn apply_refuses_overlapping_local_changes() {
    let (fixture, _) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "stashed\n").unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    let index = fixture.dir.path().join(".git/index");
    let before = snapshot(fixture.dir.path(), &index);

    let outcome = apply_newest(&fixture);

    let ApplyStashOutcome::Refused { reason, paths } = outcome else {
        panic!("expected a refusal");
    };
    assert_eq!(reason, ApplyRefusal::LocalChanges);
    assert_eq!(paths, vec!["a.txt".to_owned()]);
    assert_eq!(snapshot(fixture.dir.path(), &index), before);
}

#[test]
fn apply_refuses_untracked_collisions() {
    let (fixture, _) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "stashed\n").unwrap();
    fs::write(fixture.dir.path().join("new.txt"), "from stash\n").unwrap();
    save_stash(&open(&fixture), &request("work", true)).unwrap();
    fs::write(fixture.dir.path().join("new.txt"), "in the way\n").unwrap();
    let index = fixture.dir.path().join(".git/index");
    let before = snapshot(fixture.dir.path(), &index);

    let outcome = apply_newest(&fixture);

    let ApplyStashOutcome::Refused { reason, paths } = outcome else {
        panic!("expected a refusal");
    };
    assert_eq!(reason, ApplyRefusal::UntrackedCollision);
    assert_eq!(paths, vec!["new.txt".to_owned()]);
    assert_eq!(snapshot(fixture.dir.path(), &index), before);
}

#[test]
fn apply_refuses_a_stale_sha() {
    let (fixture, _) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "first\n").unwrap();
    save_stash(&open(&fixture), &request("first", false)).unwrap();
    let seen = newest_id(&fixture);
    fs::write(fixture.dir.path().join("a.txt"), "second\n").unwrap();
    save_stash(&open(&fixture), &request("second", false)).unwrap();
    let index = fixture.dir.path().join(".git/index");
    let before = snapshot(fixture.dir.path(), &index);

    let outcome = apply_in(&open(&fixture), seen);

    assert!(matches!(outcome, ApplyStashOutcome::Changed), "{outcome:?}");
    assert_eq!(snapshot(fixture.dir.path(), &index), before);
    assert_eq!(stash_messages(&fixture).len(), 2);
}

#[test]
fn apply_targets_the_active_worktree() {
    let (fixture, _) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "stashed\n").unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();
    let id = newest_id(&fixture);
    let holder = tempfile::tempdir().unwrap();
    let linked = holder.path().join("linked");
    fixture.repo.worktree("linked", &linked, None).unwrap();
    let active = ActiveRepo::validate(&linked).unwrap();

    let outcome = apply_in(&active, id);

    assert!(
        matches!(outcome, ApplyStashOutcome::Applied { .. }),
        "{outcome:?}"
    );
    assert_eq!(
        fs::read_to_string(linked.join("a.txt")).unwrap(),
        "stashed\n"
    );
    assert_eq!(read(&fixture, "a.txt"), "a\n");
    assert_eq!(stash_messages(&fixture).len(), 1);
}

#[test]
fn apply_restores_the_staged_selection() {
    let (fixture, _) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "staged\n").unwrap();
    fs::write(fixture.dir.path().join("b.txt"), "unstaged\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("a.txt")).unwrap();
    index.write().unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();

    let outcome = apply_newest(&fixture);

    assert!(
        matches!(outcome, ApplyStashOutcome::Applied { .. }),
        "{outcome:?}"
    );
    assert_eq!(status_of(&fixture, "a.txt"), Status::INDEX_MODIFIED);
    assert_eq!(status_of(&fixture, "b.txt"), Status::WT_MODIFIED);
    assert_eq!(read(&fixture, "a.txt"), "staged\n");
    assert_eq!(read(&fixture, "b.txt"), "unstaged\n");
}

#[test]
fn apply_refuses_when_the_index_cannot_be_restored() {
    let (fixture, base) = two_files();
    // Staged "A", then the file is changed again to "Z" in the working tree.
    fs::write(fixture.dir.path().join("a.txt"), "A\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("a.txt")).unwrap();
    index.write().unwrap();
    fs::write(fixture.dir.path().join("a.txt"), "Z\n").unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();
    // HEAD later reaches "Z": the files merge cleanly, the staged "A" cannot.
    commit_on_main(&fixture, base, &[("a.txt", b"Z\n"), ("b.txt", b"b\n")]);
    let index_path = fixture.dir.path().join(".git/index");
    let before = snapshot(fixture.dir.path(), &index_path);

    let outcome = apply_newest(&fixture);

    let ApplyStashOutcome::Refused { reason, paths } = outcome else {
        panic!("expected a refusal");
    };
    assert_eq!(reason, ApplyRefusal::IndexNotRestorable);
    assert_eq!(paths, vec!["a.txt".to_owned()]);
    assert_eq!(snapshot(fixture.dir.path(), &index_path), before);
}

fn stash_one(fixture: &Fixture, text: &str, message: &str) -> String {
    fs::write(fixture.dir.path().join("a.txt"), text).unwrap();
    save_stash(&open(fixture), &request(message, false)).unwrap();
    newest_id(fixture)
}

fn drop_request(index: u32, id: &str) -> DropStashRequest {
    DropStashRequest {
        index,
        id: id.to_owned(),
    }
}

fn store() -> (tempfile::TempDir, RecoveryStore) {
    let data = tempfile::tempdir().unwrap();
    let store = RecoveryStore::new(data.path().join("recovery"));
    (data, store)
}

#[test]
fn dropping_the_last_stash_leaves_a_readable_empty_list() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "one\n", "only one");
    let (_data, store) = store();
    let active = open(&fixture);
    drop_stash(&active, &store, &drop_request(0, &id)).unwrap();

    let empty = |label: &str| {
        let page = get_stashes(&active, &StashListRequest::default())
            .unwrap_or_else(|error| panic!("{label}: {error:?}"));
        assert!(page.entries.is_empty(), "{label}");
        get_stash_anchors(&active).unwrap_or_else(|error| panic!("{label}: {error:?}"));
    };
    empty("after the drop");

    // Whatever the drop left behind, an emptied reflog without a ref is empty.
    let log = fixture.dir.path().join(".git/logs/refs/stash");
    assert!(fixture.repo.find_reference("refs/stash").is_err());
    fs::create_dir_all(log.parent().unwrap()).unwrap();
    fs::write(&log, "").unwrap();
    empty("with an empty reflog and no ref");
}

#[test]
fn drop_removes_and_records_the_stash() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "one\n", "keep me");
    let (_data, store) = store();
    let active = open(&fixture);

    let outcome = drop_stash(&active, &store, &drop_request(0, &id)).unwrap();

    let DropStashOutcome::Dropped {
        id: dropped,
        message,
        shared_with,
        ..
    } = outcome
    else {
        panic!("{outcome:?}");
    };
    assert_eq!(dropped, id);
    assert!(message.contains("keep me"), "{message}");
    assert!(shared_with.is_empty());
    assert!(stash_messages(&fixture).is_empty());
    let entries = store.list(&active).unwrap().entries;
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].kind, RecoveryKind::Stash);
    assert_eq!(entries[0].sha, id);
    assert!(entries[0].name.contains("keep me"));
    assert!(entries[0].recoverable);
}

#[test]
fn drop_warns_about_other_worktrees() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "one\n", "shared");
    let linked_dir = tempfile::tempdir().unwrap();
    let linked = linked_dir.path().join("linked");
    fixture.repo.worktree("linked", &linked, None).unwrap();
    let (_data, store) = store();

    let outcome = drop_stash(&open(&fixture), &store, &drop_request(0, &id)).unwrap();

    let DropStashOutcome::Dropped { shared_with, .. } = outcome else {
        panic!("{outcome:?}");
    };
    assert_eq!(shared_with.len(), 1, "{shared_with:?}");
    assert!(shared_with[0].contains("linked"), "{shared_with:?}");
}

#[test]
fn drop_refuses_a_stale_sha() {
    let (fixture, _) = two_files();
    let seen = stash_one(&fixture, "first\n", "first");
    stash_one(&fixture, "second\n", "second");
    let (_data, store) = store();
    let active = open(&fixture);

    let outcome = drop_stash(&active, &store, &drop_request(0, &seen)).unwrap();

    assert!(matches!(outcome, DropStashOutcome::Changed), "{outcome:?}");
    assert_eq!(stash_messages(&fixture).len(), 2);
    assert!(store.list(&active).unwrap().entries.is_empty());
    assert!(!store.record_path(&active).unwrap().exists());
}

#[test]
fn undo_drop_restores_the_newest_stash() {
    let (fixture, _) = two_files();
    let older = stash_one(&fixture, "older\n", "older");
    let newer = stash_one(&fixture, "newer\n", "newer");
    let (_data, store) = store();
    let active = open(&fixture);
    let DropStashOutcome::Dropped { recovery_id, .. } =
        drop_stash(&active, &store, &drop_request(0, &newer)).unwrap()
    else {
        panic!("not dropped");
    };
    assert_eq!(newest_id(&fixture), older);

    let outcome = undo_drop_stash(&active, &store, &recovery_id).unwrap();

    assert!(
        matches!(&outcome, UndoDropOutcome::Restored { id } if *id == newer),
        "{outcome:?}"
    );
    assert_eq!(newest_id(&fixture), newer);
    let messages = stash_messages(&fixture);
    assert_eq!(messages.len(), 2);
    assert!(messages[0].contains("newer"), "{messages:?}");
    assert!(store.list(&active).unwrap().entries.is_empty());
}

#[test]
fn undo_drop_refuses_a_collected_object() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "one\n", "gone");
    let (_data, store) = store();
    let active = open(&fixture);
    let DropStashOutcome::Dropped { recovery_id, .. } =
        drop_stash(&active, &store, &drop_request(0, &id)).unwrap()
    else {
        panic!("not dropped");
    };
    let refs: Vec<String> = fixture
        .repo
        .references_glob(&format!("{RECOVERY_REF_PREFIX}*"))
        .unwrap()
        .map(|reference| reference.unwrap().name().unwrap().to_owned())
        .collect();
    for name in refs {
        fixture
            .repo
            .find_reference(&name)
            .unwrap()
            .delete()
            .unwrap();
    }
    support::git(&fixture, &["reflog", "expire", "--expire=now", "--all"]);
    support::git(&fixture, &["gc", "--prune=now", "--quiet"]);

    let outcome = undo_drop_stash(&active, &store, &recovery_id).unwrap();

    assert!(
        matches!(outcome, UndoDropOutcome::NotRecoverable),
        "{outcome:?}"
    );
    assert!(stash_messages(&fixture).is_empty());
}

#[test]
fn drop_is_refused_without_a_recovery_entry() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "one\n", "must stay");
    let data = tempfile::tempdir().unwrap();
    // A file where the record directory should be: the record cannot be written.
    fs::write(data.path().join("recovery"), "not a directory").unwrap();
    let store = RecoveryStore::new(data.path().join("recovery"));
    let active = open(&fixture);

    let result = drop_stash(&active, &store, &drop_request(0, &id));

    assert!(result.is_err(), "{result:?}");
    assert_eq!(stash_messages(&fixture).len(), 1);
    assert_eq!(newest_id(&fixture), id);
    let pinned = fixture
        .repo
        .references_glob(&format!("{RECOVERY_REF_PREFIX}*"))
        .unwrap()
        .count();
    assert_eq!(pinned, 0);
}

// ---- pop -------------------------------------------------------------------

fn pop_request(index: u32, id: &str) -> ApplyStashRequest {
    ApplyStashRequest {
        index,
        id: id.to_owned(),
    }
}

#[test]
fn pop_removes_the_stash_after_applying() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "popped\n", "pop me");
    let (_data, store) = store();

    let outcome = pop_stash(&open(&fixture), &store, &pop_request(0, &id)).unwrap();

    assert!(
        matches!(&outcome, PopStashOutcome::Popped { id: popped, .. } if *popped == id),
        "{outcome:?}"
    );
    assert_eq!(read(&fixture, "a.txt"), "popped\n");
    assert!(stash_messages(&fixture).is_empty());
}

#[test]
fn pop_keeps_the_stash_when_refused() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "popped\n", "keep");
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    let (_data, store) = store();
    let active = open(&fixture);

    let outcome = pop_stash(&active, &store, &pop_request(0, &id)).unwrap();

    let PopStashOutcome::Refused { reason, paths } = outcome else {
        panic!("{outcome:?}");
    };
    assert_eq!(reason, ApplyRefusal::LocalChanges);
    assert_eq!(paths, vec!["a.txt".to_owned()]);
    assert_eq!(read(&fixture, "a.txt"), "local\n");
    assert_eq!(newest_id(&fixture), id);
    assert!(store.list(&active).unwrap().entries.is_empty());
}

#[test]
fn pop_reports_a_failed_removal() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "popped\n", "stays");
    let data = tempfile::tempdir().unwrap();
    // The recovery record cannot be written, so the drop is refused.
    fs::write(data.path().join("recovery"), "not a directory").unwrap();
    let store = RecoveryStore::new(data.path().join("recovery"));

    let outcome = pop_stash(&open(&fixture), &store, &pop_request(0, &id)).unwrap();

    let PopStashOutcome::NotRemoved { id: kept, detail } = outcome else {
        panic!("{outcome:?}");
    };
    assert_eq!(kept, id);
    assert!(!detail.is_empty());
    assert_eq!(read(&fixture, "a.txt"), "popped\n");
    assert_eq!(newest_id(&fixture), id);
}

#[test]
fn foreign_index_lock_is_reported_and_kept() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "popped\n", "locked");
    let lock = fixture.dir.path().join(".git").join("index.lock");
    fs::write(&lock, "held by another process").unwrap();
    let (_data, store) = store();
    let active = open(&fixture);

    let error = pop_stash(&active, &store, &pop_request(0, &id)).unwrap_err();
    let apply_error = apply_stash(&active, &pop_request(0, &id)).unwrap_err();

    assert!(matches!(error, AppError::RepositoryBusy(_)), "{error:?}");
    assert!(
        matches!(apply_error, AppError::RepositoryBusy(_)),
        "{apply_error:?}"
    );
    assert_eq!(fs::read(&lock).unwrap(), b"held by another process");
    assert_eq!(read(&fixture, "a.txt"), "a\n");
    assert_eq!(newest_id(&fixture), id);
}

#[test]
fn pop_records_the_removed_stash() {
    let (fixture, _) = two_files();
    let id = stash_one(&fixture, "popped\n", "undo me");
    let (_data, store) = store();
    let active = open(&fixture);
    fs::write(fixture.dir.path().join("b.txt"), "x\n").unwrap();
    let before_b = read(&fixture, "b.txt");

    let PopStashOutcome::Popped {
        recovery_id,
        message,
        ..
    } = pop_stash(&active, &store, &pop_request(0, &id)).unwrap()
    else {
        panic!("not popped");
    };

    assert!(message.contains("undo me"), "{message}");
    assert_eq!(read(&fixture, "b.txt"), before_b);
    let entries = store.list(&active).unwrap().entries;
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].id, recovery_id);
    assert_eq!(entries[0].sha, id);
    let outcome = undo_drop_stash(&active, &store, &recovery_id).unwrap();
    assert!(
        matches!(&outcome, UndoDropOutcome::Restored { id: restored } if *restored == id),
        "{outcome:?}"
    );
    assert_eq!(newest_id(&fixture), id);
}

// ---- branch from a stash ---------------------------------------------------

fn branch_request(id: &str, name: &str, origin: BranchFromStashOrigin) -> BranchFromStashRequest {
    BranchFromStashRequest {
        index: 0,
        id: id.to_owned(),
        name: name.to_owned(),
        origin,
    }
}

/// A stash with `a.txt` staged and `b.txt` unstaged, then `main` moves on so
/// the stash no longer applies there.
fn diverged() -> (Fixture, Oid, String) {
    let (fixture, base) = two_files();
    fs::write(fixture.dir.path().join("a.txt"), "staged\n").unwrap();
    fs::write(fixture.dir.path().join("b.txt"), "unstaged\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("a.txt")).unwrap();
    index.write().unwrap();
    save_stash(&open(&fixture), &request("work", false)).unwrap();
    let id = newest_id(&fixture);
    commit_on_main(&fixture, base, &[("a.txt", b"moved\n"), ("b.txt", b"b\n")]);
    (fixture, base, id)
}

fn head_name(fixture: &Fixture) -> String {
    let repo = git2::Repository::open(fixture.dir.path()).unwrap();
    let head = repo.head().unwrap();
    head.shorthand().unwrap().to_owned()
}

fn branch_exists(fixture: &Fixture, name: &str) -> bool {
    let repo = git2::Repository::open(fixture.dir.path()).unwrap();
    let found = repo.find_branch(name, git2::BranchType::Local).is_ok();
    found
}

#[test]
fn branch_from_stash_applies_on_the_base_commit() {
    let (fixture, base, id) = diverged();
    let (_data, store) = store();
    assert!(matches!(
        apply_newest(&fixture),
        ApplyStashOutcome::Refused { .. }
    ));

    let outcome = branch_from_stash(
        &open(&fixture),
        &store,
        &branch_request(&id, "rescue", BranchFromStashOrigin::Apply),
    )
    .unwrap();

    let BranchFromStashOutcome::Applied {
        branch,
        base: target,
        saved_local,
        ..
    } = outcome
    else {
        panic!("{outcome:?}");
    };
    assert_eq!(branch, "rescue");
    assert_eq!(target, base.to_string());
    assert!(saved_local.is_none());
    assert_eq!(head_name(&fixture), "rescue");
    let tip = fixture
        .repo
        .find_branch("rescue", git2::BranchType::Local)
        .unwrap()
        .get()
        .target()
        .unwrap();
    assert_eq!(tip, base);
    assert_eq!(read(&fixture, "a.txt"), "staged\n");
    assert_eq!(read(&fixture, "b.txt"), "unstaged\n");
    assert_eq!(status_of(&fixture, "a.txt"), Status::INDEX_MODIFIED);
    assert_eq!(status_of(&fixture, "b.txt"), Status::WT_MODIFIED);
}

#[test]
fn branch_from_apply_keeps_the_stash() {
    let (fixture, _, id) = diverged();
    let (_data, store) = store();
    let active = open(&fixture);

    let outcome = branch_from_stash(
        &active,
        &store,
        &branch_request(&id, "rescue", BranchFromStashOrigin::Apply),
    )
    .unwrap();

    assert!(
        matches!(outcome, BranchFromStashOutcome::Applied { .. }),
        "{outcome:?}"
    );
    assert_eq!(newest_id(&fixture), id);
    assert!(store.list(&active).unwrap().entries.is_empty());
}

#[test]
fn branch_from_pop_removes_and_records_the_stash() {
    let (fixture, _, id) = diverged();
    let (_data, store) = store();
    let active = open(&fixture);

    let outcome = branch_from_stash(
        &active,
        &store,
        &branch_request(&id, "rescue", BranchFromStashOrigin::Pop),
    )
    .unwrap();

    let BranchFromStashOutcome::Popped {
        id: popped,
        recovery_id,
        ..
    } = outcome
    else {
        panic!("{outcome:?}");
    };
    assert_eq!(popped, id);
    assert_eq!(head_name(&fixture), "rescue");
    assert_eq!(read(&fixture, "a.txt"), "staged\n");
    assert!(stash_messages(&fixture).is_empty());
    let entries = store.list(&active).unwrap().entries;
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].sha, id);
    let undone = undo_drop_stash(&active, &store, &recovery_id).unwrap();
    assert!(
        matches!(undone, UndoDropOutcome::Restored { .. }),
        "{undone:?}"
    );
    assert_eq!(newest_id(&fixture), id);
}

#[test]
fn branch_from_stash_saves_local_changes_first() {
    let (fixture, _, id) = diverged();
    let (_data, store) = store();
    // A tracked edit and an untracked file that collides with the stash result.
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    fs::write(fixture.dir.path().join("c.txt"), "untracked\n").unwrap();

    let outcome = branch_from_stash(
        &open(&fixture),
        &store,
        &branch_request(&id, "rescue", BranchFromStashOrigin::Apply),
    )
    .unwrap();

    let BranchFromStashOutcome::Applied { saved_local, .. } = outcome else {
        panic!("{outcome:?}");
    };
    let saved = saved_local.expect("local changes were saved");
    assert_eq!(head_name(&fixture), "rescue");
    assert_eq!(read(&fixture, "a.txt"), "staged\n");
    assert!(!fixture.dir.path().join("c.txt").exists());
    let messages = stash_messages(&fixture);
    assert_eq!(messages.len(), 2, "{messages:?}");
    assert_eq!(newest_id(&fixture), saved);
}

#[test]
fn branch_from_stash_refuses_invalid_names() {
    let (fixture, _, id) = diverged();
    let (_data, store) = store();
    let active = open(&fixture);
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    let index_path = fixture.dir.path().join(".git").join("index");
    let before = snapshot(fixture.dir.path(), &index_path);

    for name in ["", "bad name", "a..b", "main"] {
        let error = branch_from_stash(
            &active,
            &store,
            &branch_request(&id, name, BranchFromStashOrigin::Pop),
        )
        .unwrap_err();
        assert!(
            matches!(error, AppError::InvalidInput(_) | AppError::Conflict(_)),
            "{name}: {error:?}"
        );
    }

    assert_eq!(snapshot(fixture.dir.path(), &index_path), before);
    assert_eq!(head_name(&fixture), "main");
    assert!(!branch_exists(&fixture, "bad name"));
    assert_eq!(stash_messages(&fixture).len(), 1);
    assert_eq!(newest_id(&fixture), id);
    assert!(store.list(&active).unwrap().entries.is_empty());
}

#[test]
fn branch_from_stash_keeps_the_stash_on_failure() {
    let (fixture, _, id) = diverged();
    let (_data, store) = store();
    let lock = fixture.dir.path().join(".git").join("index.lock");
    fs::write(&lock, "held by another process").unwrap();

    let outcome = branch_from_stash(
        &open(&fixture),
        &store,
        &branch_request(&id, "rescue", BranchFromStashOrigin::Pop),
    )
    .unwrap();

    let BranchFromStashOutcome::Failed { detail, .. } = outcome else {
        panic!("{outcome:?}");
    };
    assert!(!detail.is_empty());
    assert_eq!(newest_id(&fixture), id);
    assert!(store.list(&open(&fixture)).unwrap().entries.is_empty());
    assert_eq!(fs::read(&lock).unwrap(), b"held by another process");

    // A removal that fails after the apply keeps the stash and says so.
    fs::remove_file(&lock).unwrap();
    let (fixture, _, id) = diverged();
    let data = tempfile::tempdir().unwrap();
    fs::write(data.path().join("recovery"), "not a directory").unwrap();
    let broken = RecoveryStore::new(data.path().join("recovery"));
    let outcome = branch_from_stash(
        &open(&fixture),
        &broken,
        &branch_request(&id, "rescue", BranchFromStashOrigin::Pop),
    )
    .unwrap();
    let BranchFromStashOutcome::NotRemoved { id: kept, .. } = outcome else {
        panic!("{outcome:?}");
    };
    assert_eq!(kept, id);
    assert_eq!(read(&fixture, "a.txt"), "staged\n");
    assert_eq!(newest_id(&fixture), id);
}

fn switch_request(branch: &str, include_untracked: bool) -> SaveAndSwitchRequest {
    SaveAndSwitchRequest {
        branch: branch.to_owned(),
        message: "before switching".to_owned(),
        include_untracked,
    }
}

/// `main` checked out plus a `feature` branch that adds a tracked `u.txt`.
fn with_feature() -> Fixture {
    let (fixture, base) = fixture();
    fixture.commit_files(
        "refs/heads/feature",
        "feature",
        &[base],
        2_000,
        &[
            ("a.txt", b"a\n"),
            (".gitignore", b"*.log\n"),
            ("u.txt", b"theirs\n"),
        ],
    );
    fixture
}

#[test]
fn save_and_switch_stashes_then_checks_out() {
    let fixture = with_feature();
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    fs::write(fixture.dir.path().join("new.txt"), "untracked\n").unwrap();

    let outcome = save_and_switch(&open(&fixture), &switch_request("feature", true)).unwrap();

    let SaveAndSwitchOutcome::Switched {
        branch,
        stash_id,
        message,
    } = outcome
    else {
        panic!("{outcome:?}");
    };
    assert_eq!(branch, "feature");
    assert_eq!(message.as_deref(), Some("before switching"));
    assert_eq!(stash_id.as_deref(), Some(newest_id(&fixture).as_str()));
    assert_eq!(head_name(&fixture), "feature");
    assert!(
        dirty_paths(&fixture).is_empty(),
        "{:?}",
        dirty_paths(&fixture)
    );
    assert_eq!(stash_messages(&fixture).len(), 1);
}

#[test]
fn save_and_switch_keeps_the_stash_on_failure() {
    let fixture = with_feature();
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    // Untracked and left out of the stash, so it collides with `feature`.
    fs::write(fixture.dir.path().join("u.txt"), "mine\n").unwrap();

    let outcome = save_and_switch(&open(&fixture), &switch_request("feature", false)).unwrap();

    let SaveAndSwitchOutcome::SwitchFailed {
        branch,
        stash_id,
        detail,
        ..
    } = outcome
    else {
        panic!("{outcome:?}");
    };
    assert_eq!(branch, "feature");
    assert!(!detail.is_empty());
    assert_eq!(stash_id, newest_id(&fixture));
    assert_eq!(head_name(&fixture), "main");
    assert_eq!(read(&fixture, "u.txt"), "mine\n");
    assert_eq!(stash_messages(&fixture).len(), 1);

    // A missing target is rejected before anything is saved.
    fs::write(fixture.dir.path().join("a.txt"), "again\n").unwrap();
    let error = save_and_switch(&open(&fixture), &switch_request("nope", true)).unwrap_err();
    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");
    assert_eq!(stash_messages(&fixture).len(), 1);
    assert_eq!(read(&fixture, "a.txt"), "again\n");
}

#[test]
fn save_and_switch_never_reapplies() {
    let fixture = with_feature();
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    fs::write(fixture.dir.path().join("new.txt"), "untracked\n").unwrap();

    save_and_switch(&open(&fixture), &switch_request("feature", true)).unwrap();

    assert_eq!(read(&fixture, "a.txt"), "a\n");
    assert!(!fixture.dir.path().join("new.txt").exists());
    assert_eq!(read(&fixture, "u.txt"), "theirs\n");
    assert!(dirty_paths(&fixture).is_empty());
    assert_eq!(stash_messages(&fixture).len(), 1, "the stash stays listed");

    // With nothing to save the switch still works and creates no stash.
    let outcome = save_and_switch(&open(&fixture), &switch_request("main", true)).unwrap();
    let SaveAndSwitchOutcome::Switched { stash_id, .. } = outcome else {
        panic!("{outcome:?}");
    };
    assert_eq!(stash_id, None);
    assert_eq!(head_name(&fixture), "main");
    assert_eq!(stash_messages(&fixture).len(), 1);
}

#[test]
fn concurrent_writes_are_serialized() {
    use std::sync::{
        atomic::{AtomicUsize, Ordering},
        mpsc, Arc,
    };
    use std::time::Duration;

    let fixture = with_feature();
    fs::write(fixture.dir.path().join("a.txt"), "local\n").unwrap();
    let first = open(&fixture);
    let second = open(&fixture);
    let inside = Arc::new(AtomicUsize::new(0));
    let peak = Arc::new(AtomicUsize::new(0));

    let (started_tx, started_rx) = mpsc::channel();
    let (release_tx, release_rx) = mpsc::channel::<()>();
    let holder = {
        let (inside, peak) = (Arc::clone(&inside), Arc::clone(&peak));
        std::thread::spawn(move || {
            with_repository_write_lock(&first, || {
                peak.fetch_max(inside.fetch_add(1, Ordering::SeqCst) + 1, Ordering::SeqCst);
                started_tx.send(()).unwrap();
                release_rx.recv().unwrap();
                inside.fetch_sub(1, Ordering::SeqCst);
                Ok(())
            })
        })
    };
    started_rx.recv_timeout(Duration::from_secs(5)).unwrap();

    let (done_tx, done_rx) = mpsc::channel();
    let contender = {
        let (inside, peak) = (Arc::clone(&inside), Arc::clone(&peak));
        std::thread::spawn(move || {
            let result = with_repository_write_lock(&second, || {
                peak.fetch_max(inside.fetch_add(1, Ordering::SeqCst) + 1, Ordering::SeqCst);
                let outcome = save_and_switch(&second, &switch_request("feature", true));
                inside.fetch_sub(1, Ordering::SeqCst);
                outcome
            });
            done_tx.send(result).unwrap();
        })
    };
    // While the first write holds the lock the second does not run.
    assert!(done_rx.recv_timeout(Duration::from_millis(300)).is_err());
    assert_eq!(head_name(&fixture), "main");

    release_tx.send(()).unwrap();
    let outcome = done_rx
        .recv_timeout(Duration::from_secs(5))
        .unwrap()
        .unwrap();
    assert!(matches!(outcome, SaveAndSwitchOutcome::Switched { .. }));
    holder.join().unwrap().unwrap();
    contender.join().unwrap();
    assert_eq!(peak.load(Ordering::SeqCst), 1, "writes never overlapped");
    assert_eq!(head_name(&fixture), "feature");
}
