#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]
//! The explicit first push of a branch, against a bare repository on disk.

mod support;

use std::fs;

use git2::{BranchType, Repository};
use gitcanvas_core::{
    actions::{push_first, PushOutcome},
    error::AppError,
    repository::ActiveRepo,
};
use support::Fixture;
use tempfile::TempDir;

fn open(fixture: &Fixture) -> ActiveRepo {
    ActiveRepo::validate(fixture.dir.path()).unwrap()
}

/// A repository whose `origin` is an empty bare repository.
fn connected() -> (Fixture, TempDir, Repository) {
    let remote_dir = tempfile::tempdir().unwrap();
    let remote = Repository::init_bare(remote_dir.path()).unwrap();
    let local = Fixture::new();
    local
        .repo
        .remote("origin", remote_dir.path().to_str().unwrap())
        .unwrap();
    (local, remote_dir, remote)
}

fn config_file(fixture: &Fixture) -> String {
    fs::read_to_string(fixture.repo.path().join("config")).unwrap()
}

#[test]
fn first_push_sets_upstream() {
    let (local, _remote_dir, remote) = connected();
    let tip = local.commit("refs/heads/work", "base", &[], 1_000);
    local.commit("refs/heads/other", "other", &[], 2_000);
    local
        .repo
        .tag_lightweight(
            "v1",
            local.repo.find_commit(tip).unwrap().as_object(),
            false,
        )
        .unwrap();
    local.repo.set_head("refs/heads/work").unwrap();

    let outcome = push_first(&open(&local)).unwrap();

    assert!(
        matches!(
            &outcome,
            PushOutcome::Pushed { branch, remote } if branch == "work" && remote == "origin"
        ),
        "{outcome:?}"
    );
    assert_eq!(remote.refname_to_id("refs/heads/work").unwrap(), tip);
    assert!(remote.find_reference("refs/heads/other").is_err());
    assert!(remote.find_reference("refs/tags/v1").is_err());

    let config = local.repo.config().unwrap().snapshot().unwrap();
    assert_eq!(config.get_str("branch.work.remote").unwrap(), "origin");
    assert_eq!(
        config.get_str("branch.work.merge").unwrap(),
        "refs/heads/work"
    );
    let branch = local.repo.find_branch("work", BranchType::Local).unwrap();
    assert_eq!(
        branch.upstream().unwrap().name().unwrap(),
        Some("origin/work")
    );
}

#[test]
fn first_push_without_commits_is_refused() {
    let (local, _remote_dir, remote) = connected();
    let before = config_file(&local);

    let error = push_first(&open(&local)).unwrap_err();

    assert!(
        matches!(&error, AppError::InvalidInput(reason) if reason.contains("no commits")),
        "{error:?}"
    );
    assert_eq!(config_file(&local), before);
    assert!(remote.references().unwrap().next().is_none());
}

#[test]
fn rejected_first_push_sets_no_upstream() {
    let (local, remote_dir, remote) = connected();
    // The remote already has an unrelated history under the same branch name.
    let peer = Fixture::new();
    let theirs = peer.commit("refs/heads/work", "theirs", &[], 1_000);
    peer.repo
        .remote("origin", remote_dir.path().to_str().unwrap())
        .unwrap()
        .push(&["refs/heads/work:refs/heads/work"], None)
        .unwrap();
    local.commit("refs/heads/work", "mine", &[], 2_000);
    local.repo.set_head("refs/heads/work").unwrap();
    let before = config_file(&local);

    let outcome = push_first(&open(&local)).unwrap();

    assert!(
        matches!(&outcome, PushOutcome::RejectedNonFastForward { branch } if branch == "work"),
        "{outcome:?}"
    );
    assert_eq!(config_file(&local), before);
    assert_eq!(remote.refname_to_id("refs/heads/work").unwrap(), theirs);
}
