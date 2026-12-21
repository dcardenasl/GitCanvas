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
    actions::{push_confirmed, push_confirmed_with, push_first, ConfirmedPushOutcome, PushOutcome},
    error::AppError,
    repo_setup::{get_remote_setup, PushPlan, RemoteOffer},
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

/// A repository on `work` with one commit, an `origin` bare and a ready plan.
fn planned() -> (Fixture, TempDir, Repository, git2::Oid, PushPlan) {
    let (local, remote_dir, remote) = connected();
    let tip = local.commit("refs/heads/work", "base", &[], 1_000);
    local.repo.set_head("refs/heads/work").unwrap();
    let plan = plan_of(&local);
    (local, remote_dir, remote, tip, plan)
}

fn plan_of(local: &Fixture) -> PushPlan {
    let RemoteOffer::Ready { plan } = get_remote_setup(&open(local)).unwrap().offer else {
        panic!("expected a ready plan")
    };
    plan
}

fn assert_stale_and_untouched(local: &Fixture, remote: &Repository, plan: &PushPlan) {
    let before = config_file(local);
    let error = push_confirmed(&open(local), plan).unwrap_err();
    assert!(matches!(error, AppError::Conflict(_)), "{error:?}");
    assert_eq!(config_file(local), before);
    assert!(remote.references().unwrap().next().is_none());
}

#[test]
fn confirmed_first_push_publishes_only_the_planned_branch_then_tracks_it() {
    let (local, _remote_dir, remote, tip, plan) = planned();
    local.commit("refs/heads/other", "other", &[], 2_000);
    local
        .repo
        .tag_lightweight(
            "v1",
            local.repo.find_commit(tip).unwrap().as_object(),
            false,
        )
        .unwrap();

    let outcome = push_confirmed(&open(&local), &plan).unwrap();

    assert_eq!(
        outcome,
        ConfirmedPushOutcome::Pushed {
            branch: "work".into(),
            remote: "origin".into()
        }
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
}

#[test]
fn a_plan_is_rejected_without_writing_when_one_variable_changes() {
    // Branch moved after the plan was read.
    let (local, _dir, remote, tip, plan) = planned();
    local.commit("refs/heads/work", "moved", &[tip], 3_000);
    assert_stale_and_untouched(&local, &remote, &plan);

    // Another branch with the same commit is now checked out.
    let (local, _dir, remote, tip, plan) = planned();
    local
        .repo
        .reference("refs/heads/twin", tip, false, "twin")
        .unwrap();
    local.repo.set_head("refs/heads/twin").unwrap();
    assert_stale_and_untouched(&local, &remote, &plan);

    // Tracking appeared.
    let (local, _dir, remote, _tip, plan) = planned();
    let mut config = local.repo.config().unwrap();
    config.set_str("branch.work.remote", "origin").unwrap();
    config
        .set_str("branch.work.merge", "refs/heads/work")
        .unwrap();
    assert_stale_and_untouched(&local, &remote, &plan);

    // Only the merge ref changed.
    let (local, _dir, remote, _tip, plan) = planned();
    let mut config = local.repo.config().unwrap();
    config.set_str("branch.work.remote", "origin").unwrap();
    config
        .set_str("branch.work.merge", "refs/heads/elsewhere")
        .unwrap();
    assert_stale_and_untouched(&local, &remote, &plan);

    // The remote URL changed.
    let (local, _dir, remote, _tip, plan) = planned();
    local
        .repo
        .remote_set_url("origin", "/tmp/somewhere-else.git")
        .unwrap();
    assert_stale_and_untouched(&local, &remote, &plan);

    // A push URL appeared.
    let (local, _dir, remote, _tip, plan) = planned();
    local
        .repo
        .remote_set_pushurl("origin", Some("/tmp/other-push.git"))
        .unwrap();
    assert_stale_and_untouched(&local, &remote, &plan);

    // The named remote changed in the presented plan.
    let (local, _dir, remote, _tip, mut plan) = planned();
    plan.remote = "elsewhere".to_owned();
    assert_stale_and_untouched(&local, &remote, &plan);

    // The destination ref changed in the presented plan.
    let (local, _dir, remote, _tip, mut plan) = planned();
    plan.target_ref = "refs/heads/elsewhere".to_owned();
    assert_stale_and_untouched(&local, &remote, &plan);

    // The plan names another root.
    let (local, _dir, remote, _tip, mut plan) = planned();
    plan.root.push_str("-elsewhere");
    assert_stale_and_untouched(&local, &remote, &plan);

    // HEAD became detached.
    let (local, _dir, remote, tip, plan) = planned();
    local.repo.set_head_detached(tip).unwrap();
    assert_stale_and_untouched(&local, &remote, &plan);
}

#[test]
fn a_rejected_confirmed_push_leaves_tracking_intact() {
    let (local, remote_dir, remote, _tip, plan) = planned();
    let peer = Fixture::new();
    let theirs = peer.commit("refs/heads/work", "theirs", &[], 1_000);
    peer.repo
        .remote("origin", remote_dir.path().to_str().unwrap())
        .unwrap()
        .push(&["refs/heads/work:refs/heads/work"], None)
        .unwrap();
    let before = config_file(&local);

    let outcome = push_confirmed(&open(&local), &plan).unwrap();

    assert_eq!(
        outcome,
        ConfirmedPushOutcome::RejectedNonFastForward {
            branch: "work".into()
        }
    );
    assert_eq!(config_file(&local), before);
    assert_eq!(remote.refname_to_id("refs/heads/work").unwrap(), theirs);
}

#[test]
fn a_local_failure_after_remote_acceptance_reports_the_push_as_done() {
    let (local, _remote_dir, remote, tip, plan) = planned();
    let before = config_file(&local);
    let mut attempts = 0;

    let outcome = push_confirmed_with(&open(&local), &plan, |_, _| {
        attempts += 1;
        Err(git2::Error::from_str("config is read-only"))
    })
    .unwrap();

    assert_eq!(attempts, 1);
    assert!(
        matches!(
            &outcome,
            ConfirmedPushOutcome::PushedTrackingNotSaved { branch, remote, reason }
                if branch == "work" && remote == "origin" && reason.contains("read-only")
        ),
        "{outcome:?}"
    );
    assert_eq!(remote.refname_to_id("refs/heads/work").unwrap(), tip);
    assert_eq!(config_file(&local), before);
}
