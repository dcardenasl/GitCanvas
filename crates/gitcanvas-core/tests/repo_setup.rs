//! Repository initialization integration tests.
#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

use std::fs;

use git2::{Config, Repository};
use gitcanvas_core::error::AppError;
use gitcanvas_core::repo_setup::{init_repository_with, InitOutcome};

fn empty_config(dir: &std::path::Path) -> Config {
    let mut config = Config::new().unwrap();
    config
        .add_file(
            &dir.join("isolated-gitconfig"),
            git2::ConfigLevel::Global,
            true,
        )
        .unwrap();
    config
}

#[test]
fn init_without_default_branch_uses_main() {
    let home = tempfile::tempdir().unwrap();
    let target = tempfile::tempdir().unwrap();
    let config = empty_config(home.path());

    let outcome = init_repository_with(target.path(), Some(&config)).unwrap();

    assert_eq!(
        outcome,
        InitOutcome {
            branch: "main".into()
        }
    );
    let repo = Repository::open(target.path()).unwrap();
    assert!(repo.head().is_err());
    assert_eq!(repo.references().unwrap().count(), 0);
    let head = fs::read_to_string(target.path().join(".git/HEAD")).unwrap();
    assert_eq!(head.trim(), "ref: refs/heads/main");
}

#[test]
fn init_honours_default_branch() {
    let home = tempfile::tempdir().unwrap();
    let target = tempfile::tempdir().unwrap();
    let mut config = empty_config(home.path());
    config.set_str("init.defaultBranch", "trunk").unwrap();

    let outcome = init_repository_with(target.path(), Some(&config)).unwrap();

    assert_eq!(outcome.branch, "trunk");
    let head = fs::read_to_string(target.path().join(".git/HEAD")).unwrap();
    assert_eq!(head.trim(), "ref: refs/heads/trunk");
}

#[test]
fn init_inside_work_tree_is_refused() {
    let home = tempfile::tempdir().unwrap();
    let outer = tempfile::tempdir().unwrap();
    Repository::init(outer.path()).unwrap();
    let inner = outer.path().join("sub");
    fs::create_dir(&inner).unwrap();
    let config = empty_config(home.path());

    let error = init_repository_with(&inner, Some(&config)).unwrap_err();

    let AppError::InvalidRepository(message) = error else {
        panic!("unexpected error {error:?}");
    };
    let root = Repository::open(outer.path())
        .unwrap()
        .workdir()
        .unwrap()
        .display()
        .to_string();
    assert!(message.contains(&root), "{message} should name {root}");
    assert!(!inner.join(".git").exists());
    assert_eq!(fs::read_dir(&inner).unwrap().count(), 0);
}

#[test]
fn init_inside_unreadable_repository_writes_nothing() {
    let home = tempfile::tempdir().unwrap();
    let outer = tempfile::tempdir().unwrap();
    Repository::init(outer.path())
        .unwrap()
        .config()
        .unwrap()
        .set_i32("core.repositoryformatversion", 99)
        .unwrap();
    let inner = outer.path().join("sub");
    fs::create_dir(&inner).unwrap();
    let config = empty_config(home.path());

    let error = init_repository_with(&inner, Some(&config)).unwrap_err();

    assert!(matches!(error, AppError::Git(_)), "{error:?}");
    assert_eq!(fs::read_dir(&inner).unwrap().count(), 0);
}
