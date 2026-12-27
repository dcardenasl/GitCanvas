//! Branch creation, renaming, deletion and undo against real storage and libgit2.

#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use std::fs;

use git2::{build::CheckoutBuilder, BranchType, Oid, WorktreeAddOptions};
use gitcanvas_core::{
    branches::{
        create_branch, delete_branch, preview_branch_deletion, preview_branch_deletion_with_limit,
        rename_branch, undo_delete_branch, CreateBranchOutcome, CreateBranchRequest,
        DeleteBranchOutcome, DeleteBranchRequest, UndoDeleteBranchOutcome,
    },
    error::AppError,
    recovery::{RecoveryKind, RecoveryStore, RECOVERY_REF_PREFIX},
    repository::ActiveRepo,
};
use support::Fixture;

fn open(fixture: &Fixture) -> ActiveRepo {
    ActiveRepo::validate(fixture.dir.path()).unwrap()
}

fn request(name: &str, from: Option<Oid>, checkout: bool) -> CreateBranchRequest {
    CreateBranchRequest {
        name: name.to_owned(),
        from: from.map(|id| id.to_string()),
        checkout,
    }
}

/// `main` checked out with `a.txt`, plus a `side` commit that changes it.
fn fixture() -> (Fixture, Oid, Oid) {
    let fixture = Fixture::new();
    let base = fixture.commit_files("refs/heads/main", "base", &[], 1_000, &[("a.txt", b"a\n")]);
    let side = fixture.commit_files(
        "refs/heads/side",
        "side",
        &[base],
        2_000,
        &[("a.txt", b"side\n")],
    );
    fixture.repo.set_head("refs/heads/main").unwrap();
    fixture
        .repo
        .checkout_head(Some(CheckoutBuilder::default().force()))
        .unwrap();
    (fixture, base, side)
}

fn branch_names(fixture: &Fixture) -> Vec<String> {
    let mut names: Vec<_> = fixture
        .repo
        .branches(Some(BranchType::Local))
        .unwrap()
        .map(|entry| entry.unwrap().0.name().unwrap().unwrap().to_owned())
        .collect();
    names.sort();
    names
}

#[test]
fn create_from_head_without_checkout() {
    let (fixture, base, _) = fixture();
    // HEAD's own branch tracks something; the new branch must not inherit it.
    let mut config = fixture.repo.config().unwrap();
    config.set_str("branch.main.remote", "origin").unwrap();
    config
        .set_str("branch.main.merge", "refs/heads/main")
        .unwrap();

    let outcome = create_branch(&open(&fixture), &request("feature", None, false)).unwrap();

    match outcome {
        CreateBranchOutcome::Created { branch, target } => {
            assert_eq!(branch, "feature");
            assert_eq!(target, base.to_string());
        }
        other => panic!("unexpected {other:?}"),
    }
    let branch = fixture
        .repo
        .find_branch("feature", BranchType::Local)
        .unwrap();
    assert_eq!(branch.get().target(), Some(base));
    assert_eq!(fixture.repo.head().unwrap().shorthand().unwrap(), "main");
    assert!(branch.upstream().is_err(), "no upstream");
    assert!(config.get_string("branch.feature.remote").is_err());
    assert!(config.get_string("branch.feature.merge").is_err());
}

#[test]
fn create_from_a_selected_commit() {
    let (fixture, base, side) = fixture();

    let outcome = create_branch(&open(&fixture), &request("pick", Some(side), false)).unwrap();

    match outcome {
        CreateBranchOutcome::Created { branch, target } => {
            assert_eq!(branch, "pick");
            assert_eq!(target, side.to_string());
        }
        other => panic!("unexpected {other:?}"),
    }
    let branch = fixture.repo.find_branch("pick", BranchType::Local).unwrap();
    assert_eq!(branch.get().target(), Some(side));
    assert_ne!(branch.get().target(), Some(base));
    assert_eq!(fixture.repo.head().unwrap().shorthand().unwrap(), "main");
}

#[test]
fn create_refuses_invalid_or_existing_names() {
    let (fixture, _, _) = fixture();
    let before = branch_names(&fixture);
    let active = open(&fixture);

    for bad in [
        "",
        "has space",
        "a..b",
        "-lead",
        "trail.lock",
        "x~1",
        "HEAD",
        "end/",
    ] {
        let error = create_branch(&active, &request(bad, None, false)).unwrap_err();
        assert!(
            matches!(error, AppError::InvalidInput(_)),
            "{bad:?}: {error:?}"
        );
    }
    let error = create_branch(&active, &request("side", None, false)).unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    let missing = "0".repeat(40);
    let error = create_branch(
        &active,
        &CreateBranchRequest {
            name: "ghost".into(),
            from: Some(missing),
            checkout: false,
        },
    )
    .unwrap_err();
    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");

    assert_eq!(branch_names(&fixture), before, "nothing was written");
}

#[test]
fn create_and_switch_reports_a_blocked_checkout() {
    let (fixture, base, side) = fixture();
    fs::write(fixture.dir.path().join("a.txt"), b"work in progress\n").unwrap();

    let outcome = create_branch(&open(&fixture), &request("pick", Some(side), true)).unwrap();

    match outcome {
        CreateBranchOutcome::CreatedCheckoutBlocked {
            branch,
            target,
            conflicts,
        } => {
            assert_eq!(branch, "pick");
            assert_eq!(target, side.to_string());
            assert!(conflicts.iter().any(|entry| entry.path == "a.txt"));
        }
        other => panic!("expected a blocked checkout, got {other:?}"),
    }
    let created = fixture.repo.find_branch("pick", BranchType::Local).unwrap();
    assert_eq!(created.get().target(), Some(side));
    assert_eq!(fixture.repo.head().unwrap().shorthand().unwrap(), "main");
    assert_eq!(fixture.repo.head().unwrap().target(), Some(base));
    assert_eq!(
        fs::read(fixture.dir.path().join("a.txt")).unwrap(),
        b"work in progress\n"
    );

    // With a clean tree the same request switches.
    fs::write(fixture.dir.path().join("a.txt"), b"a\n").unwrap();
    let outcome = create_branch(&open(&fixture), &request("pick2", Some(side), true)).unwrap();
    assert!(matches!(
        outcome,
        CreateBranchOutcome::CreatedAndSwitched { .. }
    ));
    assert_eq!(fixture.repo.head().unwrap().shorthand().unwrap(), "pick2");
}

#[test]
fn rename_keeps_the_upstream() {
    let (fixture, base, _) = fixture();
    fixture
        .repo
        .remote("origin", "https://example.invalid/r.git")
        .unwrap();
    fixture
        .repo
        .reference("refs/remotes/origin/side", base, true, "fixture")
        .unwrap();
    let mut local = fixture.repo.find_branch("side", BranchType::Local).unwrap();
    local.set_upstream(Some("origin/side")).unwrap();
    drop(local);

    let renamed = rename_branch(&open(&fixture), "side", "renamed").unwrap();

    assert_eq!(renamed, "renamed");
    assert_eq!(branch_names(&fixture), ["main", "renamed"]);
    let branch = fixture
        .repo
        .find_branch("renamed", BranchType::Local)
        .unwrap();
    let upstream = branch.upstream().unwrap();
    assert_eq!(upstream.name().unwrap(), Some("origin/side"));
    let config = fixture.repo.config().unwrap();
    assert_eq!(
        config.get_string("branch.renamed.remote").unwrap(),
        "origin"
    );
    assert_eq!(
        config.get_string("branch.renamed.merge").unwrap(),
        "refs/heads/side"
    );
    assert!(config.get_string("branch.side.remote").is_err());
    assert!(
        fixture
            .repo
            .find_reference("refs/remotes/origin/side")
            .is_ok(),
        "the remote-tracking ref is untouched"
    );
    assert!(fixture
        .repo
        .find_reference("refs/remotes/origin/renamed")
        .is_err());
}

#[test]
fn rename_refuses_invalid_or_existing_names() {
    let (fixture, _, _) = fixture();
    let before = branch_names(&fixture);
    let active = open(&fixture);

    for bad in ["", "has space", "a..b", "-lead", "x.lock"] {
        let error = rename_branch(&active, "side", bad).unwrap_err();
        assert!(
            matches!(error, AppError::InvalidInput(_)),
            "{bad:?}: {error:?}"
        );
    }
    let error = rename_branch(&active, "side", "main").unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    let error = rename_branch(&active, "side", "side").unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    let error = rename_branch(&active, "nope", "other").unwrap_err();
    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");

    assert_eq!(branch_names(&fixture), before, "nothing was written");
}

fn store(data: &tempfile::TempDir) -> RecoveryStore {
    RecoveryStore::new(data.path().join("recovery"))
}

fn delete(name: &str, tip: Oid, confirm_unmerged: bool) -> DeleteBranchRequest {
    DeleteBranchRequest {
        name: name.to_owned(),
        tip: tip.to_string(),
        confirm_unmerged,
    }
}

fn add_branch(fixture: &Fixture, name: &str, at: Oid) {
    fixture
        .repo
        .branch(name, &fixture.repo.find_commit(at).unwrap(), false)
        .unwrap();
}

#[test]
fn delete_a_reachable_branch() {
    let (fixture, base, _) = fixture();
    add_branch(&fixture, "old", base);
    let data = tempfile::tempdir().unwrap();
    let store = store(&data);
    let active = open(&fixture);

    let preview = preview_branch_deletion(&active, "old").unwrap();
    assert!(!preview.unmerged);
    assert_eq!(preview.unmerged_commits, 0);
    assert!(!preview.limit_reached);
    assert_eq!(preview.tip, base.to_string());

    // A reachable branch needs no unmerged confirmation.
    let outcome = delete_branch(&active, &store, &delete("old", base, false)).unwrap();

    let DeleteBranchOutcome::Deleted {
        branch,
        tip,
        recovery_id,
        ..
    } = outcome
    else {
        panic!("expected a deletion, got {outcome:?}");
    };
    assert_eq!(branch, "old");
    assert_eq!(tip, base.to_string());
    assert_eq!(branch_names(&fixture), ["main", "side"]);
    let entries = store.list(&active).unwrap().entries;
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].id, recovery_id);
    assert_eq!(entries[0].kind, RecoveryKind::Branch);
    assert_eq!(entries[0].name, "old");
    assert_eq!(entries[0].sha, base.to_string());
    assert!(fixture
        .repo
        .find_reference(&format!("{RECOVERY_REF_PREFIX}{recovery_id}"))
        .is_ok());
}

#[test]
fn delete_refuses_current_and_checked_out_branches() {
    let (fixture, base, side) = fixture();
    let holder = tempfile::tempdir().unwrap();
    let linked = holder.path().join("linked");
    let side_ref = fixture.repo.find_reference("refs/heads/side").unwrap();
    let mut options = WorktreeAddOptions::new();
    options.reference(Some(&side_ref));
    fixture
        .repo
        .worktree("linked", &linked, Some(&options))
        .unwrap();
    let data = tempfile::tempdir().unwrap();
    let store = store(&data);
    let active = open(&fixture);

    let error = delete_branch(&active, &store, &delete("main", base, true)).unwrap_err();
    assert!(
        matches!(&error, AppError::Conflict(message) if message.contains("current branch")),
        "{error:?}"
    );
    let error = delete_branch(&active, &store, &delete("side", side, true)).unwrap_err();
    assert!(
        matches!(&error, AppError::Conflict(message) if message.contains("`linked`")),
        "{error:?}"
    );
    // The linked worktree sees the main one the same way.
    let from_linked = ActiveRepo::validate(&linked).unwrap();
    let error = delete_branch(&from_linked, &store, &delete("main", base, true)).unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    let error = preview_branch_deletion(&active, "side").unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");

    assert_eq!(branch_names(&fixture), ["main", "side"]);
    assert!(store.list(&active).unwrap().entries.is_empty());
}

#[test]
fn delete_an_unmerged_branch_needs_confirmation() {
    let (fixture, _, side) = fixture();
    let data = tempfile::tempdir().unwrap();
    let store = store(&data);
    let active = open(&fixture);

    let outcome = delete_branch(&active, &store, &delete("side", side, false)).unwrap();

    let DeleteBranchOutcome::NeedsConfirmation { preview } = outcome else {
        panic!("expected a confirmation request, got {outcome:?}");
    };
    assert_eq!(preview.branch, "side");
    assert_eq!(preview.tip, side.to_string());
    assert_eq!(preview.unmerged_commits, 1);
    assert!(preview.unmerged);
    assert!(!preview.limit_reached);
    assert_eq!(branch_names(&fixture), ["main", "side"], "nothing written");
    assert!(store.list(&active).unwrap().entries.is_empty());

    let outcome = delete_branch(&active, &store, &delete("side", side, true)).unwrap();
    assert!(matches!(outcome, DeleteBranchOutcome::Deleted { .. }));
    assert_eq!(branch_names(&fixture), ["main"]);
    assert_eq!(store.list(&active).unwrap().entries.len(), 1);
}

#[test]
fn unmerged_check_is_conservative_at_its_limit() {
    let (fixture, base, _) = fixture();
    let mut tip = base;
    for step in 0..5_i64 {
        tip = fixture.commit_files(
            "refs/heads/long",
            "long",
            &[tip],
            3_000 + step,
            &[("a.txt", b"long\n")],
        );
    }
    add_branch(&fixture, "old", base);
    let active = open(&fixture);

    let counted = preview_branch_deletion_with_limit(&active, "long", 10).unwrap();
    assert_eq!(counted.unmerged_commits, 5);
    assert!(counted.unmerged && !counted.limit_reached);
    let exact = preview_branch_deletion_with_limit(&active, "long", 5).unwrap();
    assert_eq!(exact.unmerged_commits, 5);
    assert!(
        exact.limit_reached,
        "reaching the limit is treated as cut off"
    );
    assert!(exact.unmerged);

    let cut = preview_branch_deletion_with_limit(&active, "long", 3).unwrap();
    assert!(cut.limit_reached, "more commits remain than the limit");
    assert!(cut.unmerged, "a cut-off check counts as unmerged");
    assert_eq!(cut.unmerged_commits, 3);

    // A reachable branch visits nothing, so no limit can make it unmerged.
    let reachable = preview_branch_deletion_with_limit(&active, "old", 0).unwrap();
    assert!(!reachable.unmerged && !reachable.limit_reached);
}

#[test]
fn delete_refuses_a_stale_tip() {
    let (fixture, base, side) = fixture();
    let data = tempfile::tempdir().unwrap();
    let store = store(&data);
    let active = open(&fixture);

    let error = delete_branch(&active, &store, &delete("side", base, true)).unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    let error = delete_branch(&active, &store, &delete("gone", side, true)).unwrap_err();
    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");
    let error = delete_branch(
        &active,
        &store,
        &DeleteBranchRequest {
            name: "side".into(),
            tip: "nope".into(),
            confirm_unmerged: true,
        },
    )
    .unwrap_err();
    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");

    assert_eq!(branch_names(&fixture), ["main", "side"]);
    assert_eq!(fixture.repo.refname_to_id("refs/heads/side").unwrap(), side);
    assert!(store.list(&active).unwrap().entries.is_empty());
    let recovery_refs = fixture
        .repo
        .references_glob(&format!("{RECOVERY_REF_PREFIX}*"))
        .unwrap()
        .count();
    assert_eq!(recovery_refs, 0, "no reference was written");
}

#[test]
fn undo_delete_recreates_the_branch() {
    let (fixture, base, side) = fixture();
    let data = tempfile::tempdir().unwrap();
    let store = store(&data);
    let active = open(&fixture);
    let DeleteBranchOutcome::Deleted { recovery_id, .. } =
        delete_branch(&active, &store, &delete("side", side, true)).unwrap()
    else {
        panic!("expected a deletion");
    };

    // The name is taken again: refuse and keep the entry for later.
    add_branch(&fixture, "side", base);
    let error = undo_delete_branch(&active, &store, &recovery_id).unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    assert_eq!(fixture.repo.refname_to_id("refs/heads/side").unwrap(), base);
    assert_eq!(store.list(&active).unwrap().entries.len(), 1);
    fixture
        .repo
        .find_branch("side", BranchType::Local)
        .unwrap()
        .delete()
        .unwrap();

    let outcome = undo_delete_branch(&active, &store, &recovery_id).unwrap();

    let UndoDeleteBranchOutcome::Restored { branch, tip } = outcome else {
        panic!("expected a restore, got {outcome:?}");
    };
    assert_eq!(branch, "side");
    assert_eq!(tip, side.to_string());
    assert_eq!(fixture.repo.refname_to_id("refs/heads/side").unwrap(), side);
    assert!(store.list(&active).unwrap().entries.is_empty());
    let error = undo_delete_branch(&active, &store, &recovery_id).unwrap_err();
    assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");
}

#[test]
fn unmerged_check_ignores_recovery_refs() {
    let (fixture, _, side) = fixture();
    let data = tempfile::tempdir().unwrap();
    let store = store(&data);
    let active = open(&fixture);
    // Deleting pins the tip under the private recovery namespace.
    delete_branch(&active, &store, &delete("side", side, true)).unwrap();
    fixture
        .repo
        .reference("refs/stash", side, true, "stash keeps it too")
        .unwrap();
    add_branch(&fixture, "again", side);

    let preview = preview_branch_deletion(&active, "again").unwrap();

    assert!(preview.unmerged, "recovery refs and the stash do not merge");
    assert_eq!(preview.unmerged_commits, 1);
    // A remote-tracking ref does count.
    fixture
        .repo
        .reference("refs/remotes/origin/again", side, true, "fixture")
        .unwrap();
    let preview = preview_branch_deletion(&active, "again").unwrap();
    assert!(!preview.unmerged);
}
