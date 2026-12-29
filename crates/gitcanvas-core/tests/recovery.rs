//! Recovery record and private reference integration tests.
#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use std::{fs, path::Path};

use git2::{Oid, Signature};
use gitcanvas_core::{
    error::AppError,
    history::{get_commits, HistoryRequest},
    recovery::{RecoveryKind, RecoveryStore, MAX_ENTRIES, RECOVERY_REF_PREFIX},
    refs::get_repository_refs,
    repository::ActiveRepo,
};
use support::{git, Fixture};
use tempfile::TempDir;

/// A commit no branch reaches, like a dropped stash or a deleted branch tip.
fn orphan(fixture: &Fixture, message: &str) -> Oid {
    let signature = Signature::now("Test Author", "test@example.com").unwrap();
    let tree = fixture
        .repo
        .find_tree(fixture.repo.treebuilder(None).unwrap().write().unwrap())
        .unwrap();
    fixture
        .repo
        .commit(None, &signature, &signature, message, &tree, &[])
        .unwrap()
}

fn setup() -> (Fixture, ActiveRepo, TempDir, RecoveryStore) {
    let fixture = Fixture::new();
    fixture.commit("HEAD", "root", &[], 1);
    let active = ActiveRepo::validate(fixture.dir.path()).unwrap();
    let data = tempfile::tempdir().unwrap();
    let store = RecoveryStore::new(data.path().join("recovery"));
    (fixture, active, data, store)
}

fn recovery_refs(active: &ActiveRepo) -> Vec<String> {
    active
        .open()
        .unwrap()
        .references_glob(&format!("{RECOVERY_REF_PREFIX}*"))
        .unwrap()
        .map(|reference| reference.unwrap().name().unwrap().to_owned())
        .collect()
}

fn collect_garbage(fixture: &Fixture) {
    git(fixture, &["reflog", "expire", "--expire=now", "--all"]);
    git(fixture, &["gc", "--prune=now", "--quiet"]);
}

#[test]
fn records_entry_with_kind_sha_name_and_date() {
    let (fixture, active, _data, store) = setup();
    let sha = orphan(&fixture, "wip").to_string();

    let before = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();
    let recorded = store
        .record(&active, RecoveryKind::Stash, &sha, "On main: wip")
        .unwrap();
    let after = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();

    assert_eq!(recorded.notice, None);
    let list = store.list(&active).unwrap();
    assert_eq!(list.entries.len(), 1);
    let entry = &list.entries[0];
    assert_eq!(entry.kind, RecoveryKind::Stash);
    assert_eq!(entry.sha, sha);
    assert_eq!(entry.name, "On main: wip");
    assert!(entry.recoverable);
    let when: u64 = entry.recorded_at.parse().unwrap();
    assert!((before..=after).contains(&when));

    store
        .record(&active, RecoveryKind::Branch, &sha, "feature/x")
        .unwrap();
    let kinds: Vec<_> = store
        .list(&active)
        .unwrap()
        .entries
        .iter()
        .map(|e| (e.kind, e.name.clone()))
        .collect();
    assert_eq!(
        kinds,
        vec![
            (RecoveryKind::Stash, "On main: wip".to_owned()),
            (RecoveryKind::Branch, "feature/x".to_owned())
        ]
    );
}

#[test]
fn keeps_only_the_latest_twenty() {
    let (fixture, active, _data, store) = setup();
    let mut shas = Vec::new();
    for index in 0..=MAX_ENTRIES {
        let sha = orphan(&fixture, &format!("c{index}")).to_string();
        store
            .record(&active, RecoveryKind::Branch, &sha, &format!("b{index}"))
            .unwrap();
        shas.push(sha);
    }

    let list = store.list(&active).unwrap();
    assert_eq!(list.entries.len(), MAX_ENTRIES);
    assert_eq!(list.entries[0].name, "b1");
    assert_eq!(
        list.entries[MAX_ENTRIES - 1].name,
        format!("b{MAX_ENTRIES}")
    );
    assert_eq!(recovery_refs(&active).len(), MAX_ENTRIES);
}

#[test]
fn marks_collected_object_as_unrecoverable() {
    let (fixture, active, _data, store) = setup();
    let gone = orphan(&fixture, "lost").to_string();
    let kept = orphan(&fixture, "kept").to_string();
    store
        .record(&active, RecoveryKind::Branch, &gone, "lost")
        .unwrap();
    store
        .record(&active, RecoveryKind::Branch, &kept, "kept")
        .unwrap();

    // Someone removes the private reference outside the app.
    let lost_ref = recovery_refs(&active)
        .into_iter()
        .find(|name| name.ends_with(&gone))
        .unwrap();
    active
        .open()
        .unwrap()
        .find_reference(&lost_ref)
        .unwrap()
        .delete()
        .unwrap();
    collect_garbage(&fixture);

    let list = store.list(&active).unwrap();
    let flags: Vec<_> = list
        .entries
        .iter()
        .map(|e| (&*e.name, e.recoverable))
        .collect();
    assert_eq!(flags, vec![("lost", false), ("kept", true)]);
}

#[test]
fn ignores_an_unreadable_record() {
    let (fixture, active, _data, store) = setup();
    let sha = orphan(&fixture, "wip").to_string();
    store
        .record(&active, RecoveryKind::Stash, &sha, "first")
        .unwrap();
    let path = store.record_path(&active).unwrap();
    fs::write(&path, b"{ not json").unwrap();

    let list = store.list(&active).unwrap();
    assert!(list.entries.is_empty());
    assert!(list.notice.is_some());
    let set_aside: Vec<_> = fs::read_dir(path.parent().unwrap())
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p != &path)
        .collect();
    assert_eq!(set_aside.len(), 1);
    assert_eq!(fs::read(&set_aside[0]).unwrap(), b"{ not json");

    // A new record starts and works.
    let recorded = store
        .record(&active, RecoveryKind::Stash, &sha, "second")
        .unwrap();
    assert_eq!(recorded.notice, None);
    assert_eq!(store.list(&active).unwrap().entries.len(), 1);

    // An unknown schema version is also unreadable.
    fs::write(&path, br#"{"version":99,"next_seq":1,"entries":[]}"#).unwrap();
    assert!(store.list(&active).unwrap().notice.is_some());
}

#[test]
fn isolates_records_by_common_directory() {
    let (fixture, active, _data, store) = setup();
    let other = Fixture::new();
    other.commit("HEAD", "root", &[], 1);
    let other_active = ActiveRepo::validate(other.dir.path()).unwrap();

    let worktree_parent = tempfile::tempdir().unwrap();
    let worktree_path = worktree_parent.path().join("linked");
    git(
        &fixture,
        &[
            "worktree",
            "add",
            "-b",
            "linked",
            worktree_path.to_str().unwrap(),
        ],
    );
    let linked = ActiveRepo::validate(Path::new(&worktree_path)).unwrap();

    let sha = orphan(&fixture, "wip").to_string();
    store
        .record(&active, RecoveryKind::Stash, &sha, "shared")
        .unwrap();

    assert_eq!(store.list(&linked).unwrap().entries.len(), 1);
    assert_eq!(
        store.record_path(&active).unwrap(),
        store.record_path(&linked).unwrap()
    );
    assert!(store.list(&other_active).unwrap().entries.is_empty());
    assert_ne!(
        store.record_path(&active).unwrap(),
        store.record_path(&other_active).unwrap()
    );
}

#[test]
fn recovery_ref_keeps_the_object_through_gc() {
    let (fixture, active, _data, store) = setup();
    let sha = orphan(&fixture, "wip").to_string();
    let unpinned = orphan(&fixture, "unpinned").to_string();
    store
        .record(&active, RecoveryKind::Stash, &sha, "wip")
        .unwrap();

    let refs = recovery_refs(&active);
    assert_eq!(refs.len(), 1);
    assert!(refs[0].starts_with(RECOVERY_REF_PREFIX));
    collect_garbage(&fixture);

    let repo = active.open().unwrap();
    assert!(repo.find_commit(Oid::from_str(&sha).unwrap()).is_ok());
    // The control: an object with no reference does not survive.
    assert!(repo.find_commit(Oid::from_str(&unpinned).unwrap()).is_err());
    assert!(store.list(&active).unwrap().entries[0].recoverable);
}

#[test]
fn evicted_and_undone_entries_drop_their_ref() {
    let (fixture, active, _data, store) = setup();
    let mut ids = Vec::new();
    for index in 0..=MAX_ENTRIES {
        let sha = orphan(&fixture, &format!("c{index}")).to_string();
        let recorded = store
            .record(&active, RecoveryKind::Branch, &sha, &format!("b{index}"))
            .unwrap();
        ids.push(recorded.entry.id);
    }
    // The first one was evicted: its ref is gone, the others remain.
    let refs = recovery_refs(&active);
    assert!(!refs.iter().any(|name| name.ends_with(&ids[0])));
    assert!(refs.iter().any(|name| name.ends_with(&ids[1])));

    let undone = store.remove(&active, &ids[1]).unwrap().unwrap();
    assert_eq!(undone.name, "b1");
    assert!(!recovery_refs(&active)
        .iter()
        .any(|name| name.ends_with(&ids[1])));
    assert_eq!(store.list(&active).unwrap().entries.len(), MAX_ENTRIES - 1);
    assert_eq!(store.remove(&active, &ids[1]).unwrap(), None);
}

#[test]
fn eviction_fails_when_the_old_ref_cannot_be_deleted() {
    let (fixture, active, _data, store) = setup();
    let mut ids = Vec::new();
    for index in 0..MAX_ENTRIES {
        let sha = orphan(&fixture, &format!("c{index}")).to_string();
        let recorded = store
            .record(&active, RecoveryKind::Branch, &sha, &format!("b{index}"))
            .unwrap();
        ids.push(recorded.entry.id);
    }
    // A stale lock makes deleting the oldest reference fail.
    let lock = active
        .open()
        .unwrap()
        .commondir()
        .join(format!("{RECOVERY_REF_PREFIX}{}.lock", ids[0]));
    fs::write(&lock, b"").unwrap();

    let extra = orphan(&fixture, "extra").to_string();
    let result = store.record(&active, RecoveryKind::Branch, &extra, "extra");
    assert!(result.is_err(), "{result:?}");

    // Nothing changed: same entries, same references, no stray new one.
    let list = store.list(&active).unwrap();
    assert_eq!(list.entries.len(), MAX_ENTRIES);
    assert_eq!(list.entries[0].name, "b0");
    assert_eq!(recovery_refs(&active).len(), MAX_ENTRIES);

    // Once the lock is gone the same call succeeds and the old ref leaves.
    fs::remove_file(&lock).unwrap();
    store
        .record(&active, RecoveryKind::Branch, &extra, "extra")
        .unwrap();
    assert!(!recovery_refs(&active)
        .iter()
        .any(|name| name.ends_with(&ids[0])));
    assert_eq!(recovery_refs(&active).len(), MAX_ENTRIES);
}

#[test]
fn removal_failure_keeps_record_and_ref_consistent() {
    let (fixture, active, _data, store) = setup();
    let sha = orphan(&fixture, "wip").to_string();
    let id = store
        .record(&active, RecoveryKind::Stash, &sha, "wip")
        .unwrap()
        .entry
        .id;

    // A stale lock makes deleting the reference fail.
    let lock = active
        .open()
        .unwrap()
        .commondir()
        .join(format!("{RECOVERY_REF_PREFIX}{id}.lock"));
    fs::write(&lock, b"").unwrap();
    let result = store.remove(&active, &id);
    assert!(result.is_err(), "{result:?}");

    // Entry and reference both remain.
    let list = store.list(&active).unwrap();
    assert_eq!(list.entries.len(), 1);
    assert_eq!(list.entries[0].id, id);
    assert!(list.entries[0].recoverable);
    assert_eq!(recovery_refs(&active).len(), 1);

    // Once the lock is gone the removal succeeds and both leave together.
    fs::remove_file(&lock).unwrap();
    let removed = store.remove(&active, &id).unwrap().unwrap();
    assert_eq!(removed.id, id);
    assert!(store.list(&active).unwrap().entries.is_empty());
    assert!(recovery_refs(&active).is_empty());
}

#[test]
fn refuses_when_the_record_cannot_be_written() {
    let (fixture, active, data, _store) = setup();
    let sha = orphan(&fixture, "wip").to_string();

    // The record directory is a regular file, so nothing can be created in it.
    let blocked = data.path().join("blocked");
    fs::write(&blocked, b"file").unwrap();
    let store = RecoveryStore::new(&blocked);
    let result = store.record(&active, RecoveryKind::Stash, &sha, "wip");
    assert!(matches!(result, Err(AppError::Io(_))), "{result:?}");
    // No reference is left behind for an entry that does not exist.
    assert!(recovery_refs(&active).is_empty());

    // An object that does not exist cannot be pinned either.
    let working = RecoveryStore::new(data.path().join("ok"));
    let missing = "1".repeat(40);
    assert!(working
        .record(&active, RecoveryKind::Stash, &missing, "gone")
        .is_err());
    assert!(working
        .record(&active, RecoveryKind::Stash, "nope", "bad")
        .is_err());
    assert!(recovery_refs(&active).is_empty());
    assert!(working.list(&active).unwrap().entries.is_empty());
}

#[test]
fn recovery_refs_are_hidden_from_history_and_lists() {
    let (fixture, active, _data, store) = setup();
    let sha = orphan(&fixture, "only reachable through recovery").to_string();
    let recorded = store
        .record(&active, RecoveryKind::Branch, &sha, "gone")
        .unwrap();
    assert_eq!(recovery_refs(&active).len(), 1);

    let snapshot = get_repository_refs(&active).unwrap();
    assert!(snapshot
        .branches
        .iter()
        .all(|b| !b.full_name.contains("gitcanvas")));
    assert!(snapshot.tags.is_empty());
    assert!(!snapshot.roots.contains(&sha));

    let page = get_commits(
        &active,
        &HistoryRequest {
            limit: 50,
            cursor: None,
            roots: None,
            references: None,
        },
    )
    .unwrap();
    assert!(page.commits.iter().all(|c| c.id != sha));
    assert!(page.references.iter().all(|r| !r.contains("gitcanvas")));

    // Asking for one explicitly is refused rather than silently honoured.
    let explicit = get_commits(
        &active,
        &HistoryRequest {
            limit: 50,
            cursor: None,
            roots: None,
            references: Some(vec![format!("{RECOVERY_REF_PREFIX}{}", recorded.entry.id)]),
        },
    );
    assert!(matches!(explicit, Err(AppError::InvalidInput(_))));
}
