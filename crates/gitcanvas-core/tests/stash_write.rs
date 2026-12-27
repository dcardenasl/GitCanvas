//! Saving stashes against real storage and libgit2.

#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use std::fs;

use git2::{build::CheckoutBuilder, Oid, StatusOptions};
use gitcanvas_core::{
    error::AppError,
    repository::ActiveRepo,
    stash_write::{save_stash, SaveStashOutcome, SaveStashRequest},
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
