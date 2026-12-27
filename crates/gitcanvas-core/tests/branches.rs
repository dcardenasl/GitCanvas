//! Branch creation and renaming against real storage and libgit2.

#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use std::fs;

use git2::{build::CheckoutBuilder, BranchType, Oid};
use gitcanvas_core::{
    branches::{create_branch, rename_branch, CreateBranchOutcome, CreateBranchRequest},
    error::AppError,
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
