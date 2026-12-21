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
    connect_origin, get_remote_setup, init_repository_with, ConnectOutcome, InitOutcome, PushMode,
    RemoteBlockReason, RemoteHead, RemoteOffer, RemoteOrigin,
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
fn remote_setup_reports_unborn_head_and_absent_origin_without_writing() {
    let (target, active) = repository_without_origin();
    let before = local_config(target.path());

    let setup = get_remote_setup(&active).unwrap();

    assert!(matches!(setup.head, RemoteHead::Unborn { .. }));
    assert_eq!(setup.origin, RemoteOrigin::Absent);
    assert_eq!(
        setup.offer,
        RemoteOffer::Blocked {
            reason: RemoteBlockReason::NeedsCommit
        }
    );
    assert_eq!(local_config(target.path()), before);
}

#[test]
fn remote_setup_builds_first_push_plan_for_committed_branch() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    let commit = repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository
        .remote("origin", "https://example.com/acme/repo.git")
        .unwrap();
    let branch_name = repository.head().unwrap().shorthand().unwrap().to_owned();

    let setup = get_remote_setup(&active).unwrap();

    assert!(matches!(
        setup.head,
        RemoteHead::Branch { ref branch, ref tip }
            if branch == &branch_name && tip == &commit.to_string()
    ));
    let RemoteOffer::Ready { plan } = setup.offer else {
        panic!("expected ready plan")
    };
    assert_eq!(plan.mode, PushMode::First);
    assert_eq!(plan.root, active.path().to_str().unwrap());
    assert_eq!(plan.remote, "origin");
    assert_eq!(plan.push_url, "https://example.com/acme/repo.git");
    assert_eq!(plan.target_ref, format!("refs/heads/{branch_name}"));
}

#[test]
fn remote_setup_reports_detached_head_and_blocks_a_push() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    let commit = repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository.set_head_detached(commit).unwrap();
    let before = local_config(target.path());

    let setup = get_remote_setup(&active).unwrap();

    assert_eq!(
        setup.head,
        RemoteHead::Detached {
            tip: commit.to_string()
        }
    );
    assert_eq!(
        setup.offer,
        RemoteOffer::Blocked {
            reason: RemoteBlockReason::DetachedHead
        }
    );
    assert_eq!(local_config(target.path()), before);
}

#[test]
fn remote_setup_uses_sanitized_ssh_origin_and_distinct_pushurl() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository
        .remote("origin", "ssh://git@example.com/acme/read.git")
        .unwrap();
    repository
        .remote_set_pushurl("origin", Some("ssh://git@example.com/acme/write.git"))
        .unwrap();

    let setup = get_remote_setup(&active).unwrap();

    assert_eq!(
        setup.origin,
        RemoteOrigin::Present {
            url: "ssh://git@example.com/acme/read.git".into()
        }
    );
    let RemoteOffer::Ready { plan } = setup.offer else {
        panic!("expected ready plan")
    };
    assert_eq!(plan.mode, PushMode::First);
    assert_eq!(plan.push_url, "ssh://git@example.com/acme/write.git");
}

#[test]
fn remote_setup_redacts_secrets_from_origin_and_push_destination() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository
        .remote(
            "origin",
            "https://user:sentinel@example.com/acme/repo.git?token=sentinel",
        )
        .unwrap();

    let setup = get_remote_setup(&active).unwrap();
    let json = serde_json::to_string(&setup).unwrap();

    assert!(!json.contains("sentinel"), "{json}");
    assert!(
        matches!(setup.origin, RemoteOrigin::Present { ref url } if url == "https://example.com/acme/repo.git")
    );
}

#[test]
fn remote_setup_blocks_unparseable_or_non_http_url_secrets() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository
        .remote("origin", "ftp://user:sentinel@example.com/repo")
        .unwrap();

    let setup = get_remote_setup(&active).unwrap();
    let json = serde_json::to_string(&setup).unwrap();

    assert!(!json.contains("sentinel"), "{json}");
    assert_eq!(setup.origin, RemoteOrigin::Unavailable);
    assert_eq!(
        setup.offer,
        RemoteOffer::Blocked {
            reason: RemoteBlockReason::UnsafeDestination
        }
    );
}

#[test]
fn remote_setup_uses_tracking_remote_and_pushurl_without_local_tracking_ref() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository
        .remote("team", "https://example.com/acme/read.git")
        .unwrap();
    repository
        .remote_set_pushurl("team", Some("git@example.com:acme/push.git"))
        .unwrap();
    let branch = repository.head().unwrap().shorthand().unwrap().to_owned();
    let mut config = repository.config().unwrap();
    config
        .set_str(&format!("branch.{branch}.remote"), "team")
        .unwrap();
    config
        .set_str(&format!("branch.{branch}.merge"), "refs/heads/review")
        .unwrap();

    let setup = get_remote_setup(&active).unwrap();

    let RemoteOffer::Ready { plan } = setup.offer else {
        panic!("expected ready plan")
    };
    assert_eq!(plan.mode, PushMode::Tracked);
    assert_eq!(plan.remote, "team");
    assert_eq!(plan.target_ref, "refs/heads/review");
    assert_eq!(plan.push_url, "git@example.com:acme/push.git");
    assert_eq!(setup.origin, RemoteOrigin::Absent);
}

#[test]
fn remote_setup_blocks_partial_tracking_without_writing() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    let branch = repository.head().unwrap().shorthand().unwrap().to_owned();
    let mut config = repository.config().unwrap();
    config
        .set_str(&format!("branch.{branch}.remote"), "team")
        .unwrap();
    let before = local_config(target.path());

    let setup = get_remote_setup(&active).unwrap();

    assert_eq!(
        setup.offer,
        RemoteOffer::Blocked {
            reason: RemoteBlockReason::InvalidTracking
        }
    );
    assert_eq!(local_config(target.path()), before);
}

#[test]
fn remote_setup_blocks_duplicate_tracking_values_without_writing() {
    let (target, active) = repository_without_origin();
    let repository = Repository::open(target.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repository.treebuilder(None).unwrap().write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repository
        .remote("team", "https://example.com/acme/repo.git")
        .unwrap();
    let branch = repository.head().unwrap().shorthand().unwrap().to_owned();
    let mut config = repository.config().unwrap();
    let remote_key = format!("branch.{branch}.remote");
    let merge_key = format!("branch.{branch}.merge");
    config.set_str(&remote_key, "team").unwrap();
    config.set_multivar(&remote_key, "^$", "origin").unwrap();
    config.set_str(&merge_key, "refs/heads/review").unwrap();
    let before = local_config(target.path());
    assert!(before.contains("remote = team\n"), "{before}");
    assert!(before.contains("remote = origin\n"), "{before}");

    let setup = get_remote_setup(&active).unwrap();

    assert_eq!(
        setup.offer,
        RemoteOffer::Blocked {
            reason: RemoteBlockReason::InvalidTracking
        }
    );
    assert_eq!(local_config(target.path()), before);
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
