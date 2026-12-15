//! Repository initialization and `origin` connection integration tests.
#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

use std::fs;

use git2::{Config, Repository};
use gitcanvas_core::error::AppError;
use gitcanvas_core::repo_setup::{
    connect_origin, init_repository_with, ConnectOutcome, InitOutcome,
};
use gitcanvas_core::repository::ActiveRepo;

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

fn repository_without_origin() -> (tempfile::TempDir, ActiveRepo) {
    let target = tempfile::tempdir().unwrap();
    Repository::init(target.path()).unwrap();
    let active = ActiveRepo::validate(target.path()).unwrap();
    (target, active)
}

fn local_config(dir: &std::path::Path) -> String {
    fs::read_to_string(dir.join(".git/config")).unwrap()
}

#[test]
fn connect_adds_origin_for_https_and_ssh() {
    for url in [
        "https://example.com/owner/repo.git",
        "https://example.com:8443/group/sub/repo",
        "git@example.com:owner/repo.git",
        "ssh://git@example.com/owner/repo.git",
        "ssh://example.com:2222/owner/repo.git",
    ] {
        let (target, active) = repository_without_origin();

        let outcome = connect_origin(&active, url).unwrap();

        assert_eq!(outcome, ConnectOutcome::Connected { url: url.into() });
        let config = Config::open(&target.path().join(".git/config"))
            .unwrap()
            .snapshot()
            .unwrap();
        assert_eq!(config.get_str("remote.origin.url").unwrap(), url);
        assert_eq!(
            config.get_str("remote.origin.fetch").unwrap(),
            "+refs/heads/*:refs/remotes/origin/*"
        );
    }
}

#[test]
fn connect_keeps_existing_origin() {
    for (stored, shown) in [
        (
            "https://example.com/owner/old.git",
            "https://example.com/owner/old.git",
        ),
        // Credentials written outside the app must not travel back to callers.
        (
            "https://user:secret@example.com/owner/old.git",
            "https://example.com/owner/old.git",
        ),
        (
            "ssh://git:secret@example.com/owner/old.git",
            "ssh://git@example.com/owner/old.git",
        ),
    ] {
        let (target, active) = repository_without_origin();
        Repository::open(target.path())
            .unwrap()
            .remote("origin", stored)
            .unwrap();
        let before = local_config(target.path());

        let outcome = connect_origin(&active, "https://example.com/owner/new.git").unwrap();

        assert_eq!(outcome, ConnectOutcome::OriginExists { url: shown.into() });
        assert_eq!(local_config(target.path()), before);
    }
}

#[test]
fn connect_rejects_unsafe_urls() {
    let (target, active) = repository_without_origin();
    let before = local_config(target.path());

    for url in [
        "https://user:secret@example.com/owner/repo.git",
        "https://secret@example.com/owner/repo.git",
        "https://@example.com/owner/repo.git",
        "https://example.com/owner/repo.git?access_token=secret",
        "https://example.com/owner/repo.git#secret",
        "ssh://git:secret@example.com/owner/repo.git",
        "ssh://git%3Asecret@example.com/owner/repo.git",
        "git:secret@example.com:owner/repo.git",
        "http://example.com/owner/repo.git",
        "git://example.com/owner/repo.git",
        "file:///tmp/repo.git",
        "ext::sh -c id",
        "/tmp/repo.git",
        "owner/repo",
        "",
        "https://",
        "https://example.com",
        "https://example.com/",
        "https:///example.com/owner/repo.git",
        "https://example.com\\@evil.test/owner/repo.git",
        "https://example.com/owner/re po.git",
        "https://example.com/owner/repo.git\n",
        "ssh://-oProxyCommand=id/repo",
        "ssh://-user@example.com/repo",
        "git@-oProxyCommand=id:repo",
        "git@example.com:",
        "git@:owner/repo.git",
        "git@example.com/owner:repo",
    ] {
        let error = connect_origin(&active, url).unwrap_err();

        let AppError::InvalidInput(message) = error else {
            panic!("unexpected error for {url:?}: {error:?}");
        };
        assert!(!message.contains("secret"), "{message}");
        assert_eq!(local_config(target.path()), before, "{url:?}");
    }
}
