//! Local worktree read and safety integration tests.
#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use std::{fs, path::Path};

use git2::build::CheckoutBuilder;
use gitcanvas_core::{
    error::AppError,
    image::{ImageOutcome, ImageVersion},
    repository::ActiveRepo,
    worktree::{
        get_worktree_file_content, get_worktree_file_diff, get_worktree_fingerprint,
        get_worktree_image, get_worktree_snapshot, ContentVersion, WorktreeFileContentRequest,
        WorktreeFileDiffRequest, WorktreeImageRequest, WorktreeSide, WorktreeSnapshotRequest,
    },
};
use support::{git, Fixture};

fn clean_checkout(fixture: &Fixture, commit: git2::Oid) {
    fixture.repo.set_head("refs/heads/main").unwrap();
    fixture
        .repo
        .checkout_tree(
            fixture.repo.find_commit(commit).unwrap().as_object(),
            Some(CheckoutBuilder::new().force()),
        )
        .unwrap();
}

fn png(width: u32, height: u32) -> Vec<u8> {
    let mut bytes = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR".to_vec();
    bytes.extend_from_slice(&width.to_be_bytes());
    bytes.extend_from_slice(&height.to_be_bytes());
    bytes
}

#[test]
fn reads_staged_and_unstaged_image_versions_from_their_exact_sources() {
    let fixture = Fixture::new();
    let initial = png(2, 3);
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("icon.png", &initial)],
    );
    clean_checkout(&fixture, commit);

    let staged = png(4, 5);
    fs::write(fixture.dir.path().join("icon.png"), &staged).unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("icon.png")).unwrap();
    index.write().unwrap();

    let previous = get_worktree_image(
        &active(&fixture),
        &WorktreeImageRequest {
            side: WorktreeSide::Staged,
            path: "icon.png".into(),
            previous_path: None,
            version: ImageVersion::Previous,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    let saved = get_worktree_image(
        &active(&fixture),
        &WorktreeImageRequest {
            side: WorktreeSide::Staged,
            path: "icon.png".into(),
            previous_path: None,
            version: ImageVersion::Saved,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert!(matches!(previous.outcome, ImageOutcome::Image { image } if image.width == Some(2)));
    assert!(matches!(saved.outcome, ImageOutcome::Image { image } if image.width == Some(4)));

    let unstaged = png(6, 7);
    fs::write(fixture.dir.path().join("icon.png"), &unstaged).unwrap();
    let previous = get_worktree_image(
        &active(&fixture),
        &WorktreeImageRequest {
            side: WorktreeSide::Unstaged,
            path: "icon.png".into(),
            previous_path: None,
            version: ImageVersion::Previous,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    let saved = get_worktree_image(
        &active(&fixture),
        &WorktreeImageRequest {
            side: WorktreeSide::Unstaged,
            path: "icon.png".into(),
            previous_path: None,
            version: ImageVersion::Saved,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert!(matches!(previous.outcome, ImageOutcome::Image { image } if image.width == Some(4)));
    assert!(matches!(saved.outcome, ImageOutcome::Image { image } if image.width == Some(6)));
}

fn active(fixture: &Fixture) -> ActiveRepo {
    ActiveRepo::validate(fixture.dir.path()).unwrap()
}

#[test]
fn separates_staged_unstaged_and_new_files() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"one\n")],
    );
    clean_checkout(&fixture, commit);

    fs::write(fixture.dir.path().join("a.txt"), "one\nstaged\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("a.txt")).unwrap();
    index.write().unwrap();
    fs::write(fixture.dir.path().join("a.txt"), "one\nstaged\nunstaged\n").unwrap();
    fs::write(fixture.dir.path().join("new.txt"), "new\n").unwrap();

    let snapshot = get_worktree_snapshot(
        &active(&fixture),
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: None,
            limit: None,
            expected_revision: None,
        },
    )
    .unwrap();

    assert_eq!(snapshot.staged.files.len(), 1);
    assert_eq!(snapshot.staged.files[0].path, "a.txt");
    assert_eq!(snapshot.staged.insertions, 1);
    assert_eq!(snapshot.unstaged.files.len(), 2);
    assert!(snapshot
        .unstaged
        .files
        .iter()
        .any(|file| file.path == "a.txt"));
    assert!(snapshot
        .unstaged
        .files
        .iter()
        .any(|file| file.path == "new.txt"));
    assert_eq!(snapshot.unstaged.insertions, 2);
}

#[test]
fn includes_new_files_but_respects_gitignore_for_reads_and_listing() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[
            (".gitignore", b"ignored.txt\n"),
            ("tracked.txt", b"tracked\n"),
        ],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("untracked.txt"), "external\n").unwrap();
    fs::write(fixture.dir.path().join("ignored.txt"), "generated\n").unwrap();

    let repository = active(&fixture);
    let snapshot = get_worktree_snapshot(
        &repository,
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: None,
            limit: None,
            expected_revision: None,
        },
    )
    .unwrap();
    assert!(snapshot
        .unstaged
        .files
        .iter()
        .any(|file| file.path == "untracked.txt"));
    assert!(!snapshot
        .unstaged
        .files
        .iter()
        .any(|file| file.path == "ignored.txt"));

    let untracked = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Unstaged,
            path: "untracked.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(untracked.text.as_deref(), Some("external\n"));

    let error = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Unstaged,
            path: "ignored.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap_err();
    assert!(matches!(error, AppError::WorktreeFileUnavailable(_)));
}

#[test]
fn reads_the_index_or_disk_version_of_a_local_file() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"one\n")],
    );
    clean_checkout(&fixture, commit);

    fs::write(fixture.dir.path().join("a.txt"), "one\nstaged\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("a.txt")).unwrap();
    index.write().unwrap();
    fs::write(fixture.dir.path().join("a.txt"), "one\nstaged\ndisk\n").unwrap();

    let repository = active(&fixture);
    let staged = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Staged,
            path: "a.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    let unstaged = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Unstaged,
            path: "a.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();

    assert_eq!(staged.text.as_deref(), Some("one\nstaged\n"));
    assert_eq!(unstaged.text.as_deref(), Some("one\nstaged\ndisk\n"));
}

#[test]
fn old_content_requests_default_to_saved_version() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("file.md", b"saved\n")],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("file.md"), "disk\n").unwrap();
    let request: WorktreeFileContentRequest = serde_json::from_value(serde_json::json!({
        "side": "staged",
        "path": "file.md",
        "expected_revision": null,
        "expand": false
    }))
    .unwrap();
    assert_eq!(request.version, ContentVersion::Saved);
    assert_eq!(request.previous_path, None);
    let response = get_worktree_file_content(&active(&fixture), &request).unwrap();
    assert_eq!(response.text.as_deref(), Some("saved\n"));
}

#[test]
fn stale_revision_is_rejected_for_worktree_content() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("file.md", b"saved\n")],
    );
    clean_checkout(&fixture, commit);
    let error = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            side: WorktreeSide::Unstaged,
            path: "file.md".into(),
            version: ContentVersion::Saved,
            previous_path: None,
            expected_revision: Some("stale".into()),
            expand: false,
        },
    )
    .unwrap_err();
    assert!(matches!(error, AppError::WorktreeChanged(_)));
}

#[test]
fn stale_content_revision_can_be_retried_with_the_updated_revision() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("file.md", b"saved\n")],
    );
    clean_checkout(&fixture, commit);
    let active = active(&fixture);
    let initial = get_worktree_snapshot(
        &active,
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: None,
            limit: None,
            expected_revision: None,
        },
    )
    .unwrap();
    fs::write(fixture.dir.path().join("file.md"), "updated\n").unwrap();
    let stale = get_worktree_file_content(
        &active,
        &WorktreeFileContentRequest {
            side: WorktreeSide::Unstaged,
            path: "file.md".into(),
            version: ContentVersion::Saved,
            previous_path: None,
            expected_revision: Some(initial.revision),
            expand: false,
        },
    )
    .unwrap_err();
    assert!(matches!(stale, AppError::WorktreeChanged(_)));
    let updated = get_worktree_snapshot(
        &active,
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: None,
            limit: None,
            expected_revision: None,
        },
    )
    .unwrap();
    let content = get_worktree_file_content(
        &active,
        &WorktreeFileContentRequest {
            side: WorktreeSide::Unstaged,
            path: "file.md".into(),
            version: ContentVersion::Saved,
            previous_path: None,
            expected_revision: Some(updated.revision),
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(content.text.as_deref(), Some("updated\n"));
}

#[test]
fn reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("old.md", b"head\n")],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("old.md"), "index\n").unwrap();
    fs::write(fixture.dir.path().join("new.md"), "index\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("old.md")).unwrap();
    index.remove_path(Path::new("old.md")).unwrap();
    index.add_path(Path::new("new.md")).unwrap();
    index.write().unwrap();
    fs::write(fixture.dir.path().join("new.md"), "disk\n").unwrap();

    let active = active(&fixture);
    for (side, version, expected) in [
        (WorktreeSide::Staged, ContentVersion::Previous, "head\n"),
        (WorktreeSide::Staged, ContentVersion::Saved, "index\n"),
        (WorktreeSide::Unstaged, ContentVersion::Previous, "index\n"),
        (WorktreeSide::Unstaged, ContentVersion::Saved, "disk\n"),
    ] {
        let response = get_worktree_file_content(
            &active,
            &WorktreeFileContentRequest {
                side,
                path: "new.md".into(),
                version,
                previous_path: Some("old.md".into()),
                expected_revision: None,
                expand: false,
            },
        )
        .unwrap();
        assert_eq!(response.text.as_deref(), Some(expected));
    }
}

#[test]
fn staged_blob_limits_are_checked_before_reading_the_content() {
    let fixture = Fixture::new();
    let contents = vec![b'x'; 32 * 1024 * 1024 + 1];
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"base\n"), ("huge.txt", &contents)],
    );
    clean_checkout(&fixture, commit);
    fs::write(
        fixture.dir.path().join("huge.txt"),
        [&contents[..], b"changed"].concat(),
    )
    .unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("huge.txt")).unwrap();
    index.write().unwrap();

    let repository = active(&fixture);
    let withheld = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Staged,
            path: "huge.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        withheld.bytes,
        (contents.len() + b"changed".len()).to_string()
    );
    assert_eq!(
        withheld.omitted,
        Some(gitcanvas_core::diff::DiffOmission::TooLarge)
    );
    assert_eq!(
        withheld.status,
        gitcanvas_core::worktree::WorktreeContentStatus::TooLarge
    );
    assert!(withheld.text.is_none());

    let previous = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            side: WorktreeSide::Staged,
            path: "huge.txt".into(),
            version: ContentVersion::Previous,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        previous.status,
        gitcanvas_core::worktree::WorktreeContentStatus::TooLarge
    );

    let error = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Staged,
            path: "huge.txt".into(),
            expected_revision: None,
            expand: true,
        },
    )
    .unwrap_err();
    assert!(matches!(error, AppError::ResourceLimitExceeded(_)));
    assert!(matches!(
        error,
        AppError::ResourceLimitExceeded(message)
            if message.contains("huge.txt") && message.contains("33554432")
    ));
}

#[test]
fn loads_one_file_diff_only_when_requested_and_pages_summaries() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"one\n"), ("b.txt", b"two\n")],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("a.txt"), "changed\n").unwrap();
    fs::write(fixture.dir.path().join("b.txt"), "changed\n").unwrap();

    let repository = active(&fixture);
    let page = get_worktree_snapshot(
        &repository,
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: None,
            limit: Some(1),
            expected_revision: None,
        },
    )
    .unwrap();
    assert_eq!(page.unstaged.files.len(), 1);
    assert_eq!(page.unstaged.total_files, 2);
    let cursor = page.unstaged.next_cursor.clone().unwrap();
    assert!(cursor.starts_with(&page.revision));

    // Following the cursor reaches the second file, exactly once.
    let next = get_worktree_snapshot(
        &repository,
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: Some(cursor.clone()),
            limit: Some(1),
            expected_revision: Some(page.revision.clone()),
        },
    )
    .unwrap();
    assert_eq!(next.unstaged.files.len(), 1);
    assert_ne!(next.unstaged.files[0].path, page.unstaged.files[0].path);
    assert!(next.unstaged.next_cursor.is_none());

    let detail = get_worktree_file_diff(
        &repository,
        &WorktreeFileDiffRequest {
            side: WorktreeSide::Unstaged,
            path: "a.txt".into(),
            expected_revision: Some(page.revision),
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(detail.file.path, "a.txt");
    assert!(detail.file.patch.is_some());

    // Once the changes move on, the same cursor no longer names the same file.
    fs::write(fixture.dir.path().join("a.txt"), "changed again\n").unwrap();
    let stale = get_worktree_snapshot(
        &repository,
        &WorktreeSnapshotRequest {
            staged_cursor: None,
            unstaged_cursor: Some(cursor),
            limit: Some(1),
            expected_revision: None,
        },
    )
    .unwrap_err();
    assert!(matches!(stale, AppError::StaleCursor(_)), "{stale:?}");
}

#[test]
fn rejects_invalid_worktree_page_sizes_instead_of_clamping() {
    let fixture = Fixture::new();
    let repository = active(&fixture);
    for limit in [0, 251] {
        let error = get_worktree_snapshot(
            &repository,
            &WorktreeSnapshotRequest {
                staged_cursor: None,
                unstaged_cursor: None,
                limit: Some(limit),
                expected_revision: None,
            },
        )
        .unwrap_err();
        assert!(matches!(error, AppError::InvalidInput(_)), "{error:?}");
    }
}

#[test]
fn fingerprint_changes_when_worktree_metadata_changes() {
    let fixture = Fixture::new();
    let repository = active(&fixture);
    let path = fixture.dir.path().join("fingerprint.txt");

    fs::write(&path, "one").unwrap();
    let first = get_worktree_fingerprint(&repository).unwrap();
    assert_eq!(
        first.revision,
        get_worktree_fingerprint(&repository).unwrap().revision
    );
    fs::write(&path, "a longer value").unwrap();
    let second = get_worktree_fingerprint(&repository).unwrap();

    assert_ne!(first.revision, second.revision);
}

#[test]
fn fingerprint_changes_when_staged_content_is_updated() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files("refs/heads/main", "initial", &[], 1_000, &[]);
    clean_checkout(&fixture, commit);
    let path = fixture.dir.path().join("staged.txt");
    fs::write(&path, "before\n").unwrap();
    git(&fixture, &["add", "--", "staged.txt"]);

    let repository = active(&fixture);
    let before = get_worktree_fingerprint(&repository).unwrap();
    let before_diff = get_worktree_file_diff(
        &repository,
        &WorktreeFileDiffRequest {
            side: WorktreeSide::Staged,
            path: "staged.txt".into(),
            expected_revision: Some(before.revision.clone()),
            expand: false,
        },
    )
    .unwrap();
    assert!(before_diff.file.patch.unwrap().contains("before\n"));

    fs::write(&path, "after\n").unwrap();
    git(&fixture, &["add", "--", "staged.txt"]);

    let after = get_worktree_fingerprint(&repository).unwrap();
    assert_ne!(before.revision, after.revision);
    let after_diff = get_worktree_file_diff(
        &repository,
        &WorktreeFileDiffRequest {
            side: WorktreeSide::Staged,
            path: "staged.txt".into(),
            expected_revision: Some(after.revision),
            expand: false,
        },
    )
    .unwrap();
    assert!(after_diff.file.patch.unwrap().contains("after\n"));
}

#[test]
fn rejects_traversal_absolute_paths_and_external_symlinks() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"one\n")],
    );
    clean_checkout(&fixture, commit);
    let outside = tempfile::tempdir().unwrap();
    fs::write(outside.path().join("secret.txt"), "secret\n").unwrap();
    #[cfg(unix)]
    std::os::unix::fs::symlink(
        outside.path().join("secret.txt"),
        fixture.dir.path().join("outside.txt"),
    )
    .unwrap();
    #[cfg(unix)]
    std::os::unix::fs::symlink("a.txt", fixture.dir.path().join("internal-link.txt")).unwrap();

    let repository = active(&fixture);
    for path in [
        "../secret.txt",
        "/tmp/secret.txt",
        "../repo2/a.txt",
        ".git/config",
    ] {
        let error = get_worktree_file_content(
            &repository,
            &WorktreeFileContentRequest {
                version: ContentVersion::Saved,
                previous_path: None,
                side: WorktreeSide::Unstaged,
                path: path.into(),
                expected_revision: None,
                expand: false,
            },
        )
        .unwrap_err();
        assert!(matches!(error, AppError::PathOutsideRepository(_)));
    }

    #[cfg(unix)]
    let error = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Unstaged,
            path: "outside.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap_err();
    #[cfg(unix)]
    assert!(matches!(error, AppError::PathOutsideRepository(_)));

    #[cfg(unix)]
    let error = get_worktree_file_content(
        &repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Unstaged,
            path: "internal-link.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap_err();
    #[cfg(unix)]
    assert!(matches!(error, AppError::WorktreeFileUnavailable(_)));
}

#[test]
fn reports_binary_invalid_utf8_and_resource_limits_consistently() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("binary.bin", b"\0binary"), ("invalid.txt", &[0xff, b'\n'])],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("binary.bin"), b"\0binary").unwrap();
    fs::write(fixture.dir.path().join("invalid.txt"), [0xff, b'\n']).unwrap();
    let mut late_nul = vec![b'x'; 8_001];
    late_nul.push(0);
    fs::write(fixture.dir.path().join("late-nul.txt"), late_nul).unwrap();

    let repository = active(&fixture);
    assert_binary_omitted(&repository, "binary.bin");
    assert_previous_binary_status(&repository);
    assert_binary_omitted(&repository, "invalid.txt");

    let late_nul = unstaged_saved(&repository, "late-nul.txt", false);
    assert!(late_nul.text.is_some());

    assert_resource_limits(&fixture, &repository);

    let fingerprint = get_worktree_fingerprint(&repository).unwrap();
    assert!(!fingerprint.revision.is_empty());
}

/// Lectura del lado no preparado, versión guardada: la forma que usa la vista de diff local.
fn unstaged_saved(
    repository: &ActiveRepo,
    path: &str,
    expand: bool,
) -> gitcanvas_core::worktree::WorktreeFileContent {
    get_worktree_file_content(
        repository,
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Unstaged,
            path: path.into(),
            expected_revision: None,
            expand,
        },
    )
    .unwrap()
}

fn assert_binary_omitted(repository: &ActiveRepo, path: &str) {
    let content = unstaged_saved(repository, path, false);
    assert_eq!(
        content.status,
        gitcanvas_core::worktree::WorktreeContentStatus::Binary
    );
    assert_eq!(
        content.omitted,
        Some(gitcanvas_core::diff::DiffOmission::Binary)
    );
    assert!(content.text.is_none());
}

/// Un archivo de más de 2 MiB queda como `TooLarge` sin texto, y se expande solo bajo petición.
fn assert_resource_limits(fixture: &Fixture, repository: &ActiveRepo) {
    let huge = vec![b'x'; 2 * 1024 * 1024 + 1];
    fs::write(fixture.dir.path().join("huge.txt"), huge).unwrap();
    let response = unstaged_saved(repository, "huge.txt", false);
    assert_eq!(
        response.omitted,
        Some(gitcanvas_core::diff::DiffOmission::TooLarge)
    );
    assert!(response.text.is_none());

    let expanded = unstaged_saved(repository, "huge.txt", true);
    assert!(expanded.text.is_some());
}

fn assert_previous_binary_status(repository: &gitcanvas_core::repository::ActiveRepo) {
    let previous_binary = get_worktree_file_content(
        repository,
        &WorktreeFileContentRequest {
            side: WorktreeSide::Unstaged,
            path: "binary.bin".into(),
            version: ContentVersion::Previous,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        previous_binary.status,
        gitcanvas_core::worktree::WorktreeContentStatus::Binary
    );
}

#[test]
fn rejects_unresolved_index_conflicts() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"base\n")],
    );
    clean_checkout(&fixture, commit);
    let ancestor = fixture.repo.blob(b"base\n").unwrap();
    let ours = fixture.repo.blob(b"ours\n").unwrap();
    let theirs = fixture.repo.blob(b"theirs\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.clear().unwrap();
    for (stage, id) in [(1, ancestor), (2, ours), (3, theirs)] {
        index
            .add(&git2::IndexEntry {
                ctime: git2::IndexTime::new(0, 0),
                mtime: git2::IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: 0,
                id,
                flags: stage << 12,
                flags_extended: 0,
                path: b"a.txt".to_vec(),
            })
            .unwrap();
    }
    index.write().unwrap();

    let content = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            version: ContentVersion::Saved,
            previous_path: None,
            side: WorktreeSide::Staged,
            path: "a.txt".into(),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        content.status,
        gitcanvas_core::worktree::WorktreeContentStatus::Conflict
    );
    assert_eq!(
        content.omitted,
        Some(gitcanvas_core::diff::DiffOmission::Conflict)
    );
    assert!(content.text.is_none());
    let previous = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            side: WorktreeSide::Staged,
            path: "a.txt".into(),
            version: ContentVersion::Previous,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        previous.status,
        gitcanvas_core::worktree::WorktreeContentStatus::Conflict
    );
    assert_eq!(
        previous.omitted,
        Some(gitcanvas_core::diff::DiffOmission::Conflict)
    );
    assert!(previous.text.is_none());

    for version in [ContentVersion::Saved, ContentVersion::Previous] {
        let unstaged = get_worktree_file_content(
            &active(&fixture),
            &WorktreeFileContentRequest {
                side: WorktreeSide::Unstaged,
                path: "a.txt".into(),
                version,
                previous_path: None,
                expected_revision: None,
                expand: false,
            },
        )
        .unwrap();
        assert_eq!(
            unstaged.status,
            gitcanvas_core::worktree::WorktreeContentStatus::Conflict
        );
        assert!(unstaged.text.is_none());
        assert_eq!(
            unstaged.omitted,
            Some(gitcanvas_core::diff::DiffOmission::Conflict)
        );
    }
}

#[test]
fn mv19_t2_cada_origen_local_invalido_solo_omite_ese_lado() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "four content origins",
        &[],
        1_000,
        &[
            ("head.md", b"HEAD \xff\n"),
            ("index.md", b"HEAD valid\n"),
            ("previous.md", b"HEAD valid\n"),
            ("disk.md", b"HEAD valid\n"),
        ],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("head.md"), "disk valid\n").unwrap();
    fs::write(fixture.dir.path().join("index.md"), "disk valid\n").unwrap();
    fs::write(fixture.dir.path().join("previous.md"), "index valid\n").unwrap();
    fs::write(fixture.dir.path().join("disk.md"), [0xff, b'\n']).unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("head.md")).unwrap();
    index
        .add_frombuffer(
            &git2::IndexEntry {
                ctime: git2::IndexTime::new(0, 0),
                mtime: git2::IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: 0,
                id: git2::Oid::ZERO_SHA1,
                flags: 0,
                flags_extended: 0,
                path: b"index.md".to_vec(),
            },
            b"index \xff\n",
        )
        .unwrap();
    index
        .add_frombuffer(
            &git2::IndexEntry {
                ctime: git2::IndexTime::new(0, 0),
                mtime: git2::IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: 0,
                id: git2::Oid::ZERO_SHA1,
                flags: 0,
                flags_extended: 0,
                path: b"previous.md".to_vec(),
            },
            b"index \xff\n",
        )
        .unwrap();
    index.write().unwrap();

    let repository = active(&fixture);
    for (path, side, version) in [
        ("head.md", WorktreeSide::Staged, ContentVersion::Previous),
        ("index.md", WorktreeSide::Staged, ContentVersion::Saved),
        (
            "previous.md",
            WorktreeSide::Unstaged,
            ContentVersion::Previous,
        ),
        ("disk.md", WorktreeSide::Unstaged, ContentVersion::Saved),
    ] {
        let expected_bytes = match path {
            "head.md" => "7",
            "index.md" | "previous.md" => "8",
            "disk.md" => "2",
            _ => unreachable!("only the four origin fixtures are iterated"),
        };
        assert_binary_origin(&repository, path, side, version, expected_bytes);
    }
    for (path, side, version) in [
        ("head.md", WorktreeSide::Staged, ContentVersion::Saved),
        ("index.md", WorktreeSide::Staged, ContentVersion::Previous),
        ("previous.md", WorktreeSide::Unstaged, ContentVersion::Saved),
        ("disk.md", WorktreeSide::Unstaged, ContentVersion::Previous),
    ] {
        assert_readable_origin(&repository, path, side, version);
    }
}

#[test]
fn mv19_t3_indice_reabierto_conserva_etapas_sin_etapa_cero() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "conflict base",
        &[],
        1_000,
        &[("renamed.md", b"base\n")],
    );
    clean_checkout(&fixture, commit);
    let mut index = fixture.repo.index().unwrap();
    index.clear().unwrap();
    for (stage, bytes) in [
        (1_u16, b"ancestor\n".as_slice()),
        (2_u16, b"ours\n".as_slice()),
        (3_u16, b"theirs\n".as_slice()),
    ] {
        let id = fixture.repo.blob(bytes).unwrap();
        index
            .add(&git2::IndexEntry {
                ctime: git2::IndexTime::new(0, 0),
                mtime: git2::IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: u32::try_from(bytes.len()).expect("fixture size fits in u32"),
                id,
                flags: stage << 12,
                flags_extended: 0,
                path: b"renamed.md".to_vec(),
            })
            .unwrap();
    }
    index.write().unwrap();
    drop(index);
    let reopened = git2::Repository::open(fixture.dir.path()).unwrap();
    let entries: Vec<_> = reopened.index().unwrap().iter().collect();
    assert_eq!(entries.len(), 3);
    assert!(entries.iter().all(|entry| entry.flags >> 12 != 0));
    assert_ne!(entries[0].id, entries[1].id);
    assert_ne!(entries[1].id, entries[2].id);

    let repository = active(&fixture);
    for side in [WorktreeSide::Staged, WorktreeSide::Unstaged] {
        for version in [ContentVersion::Previous, ContentVersion::Saved] {
            let response = get_worktree_file_content(
                &repository,
                &WorktreeFileContentRequest {
                    side,
                    path: "renamed.md".into(),
                    version,
                    previous_path: Some("old-name.md".into()),
                    expected_revision: None,
                    expand: false,
                },
            )
            .unwrap();
            assert_eq!(
                response.status,
                gitcanvas_core::worktree::WorktreeContentStatus::Conflict
            );
            assert_eq!(
                response.omitted,
                Some(gitcanvas_core::diff::DiffOmission::Conflict)
            );
            assert!(response.text.is_none());
        }
    }
}

fn assert_binary_origin(
    repository: &ActiveRepo,
    path: &str,
    side: WorktreeSide,
    version: ContentVersion,
    bytes: &str,
) {
    let response = get_worktree_file_content(
        repository,
        &WorktreeFileContentRequest {
            side,
            path: path.into(),
            version,
            previous_path: None,
            expected_revision: None,
            expand: true,
        },
    )
    .unwrap();
    assert_eq!(
        response.status,
        gitcanvas_core::worktree::WorktreeContentStatus::Binary
    );
    assert_eq!(
        response.omitted,
        Some(gitcanvas_core::diff::DiffOmission::Binary)
    );
    assert!(response.text.is_none());
    assert_eq!(response.bytes, bytes);
}

fn assert_readable_origin(
    repository: &ActiveRepo,
    path: &str,
    side: WorktreeSide,
    version: ContentVersion,
) {
    let response = get_worktree_file_content(
        repository,
        &WorktreeFileContentRequest {
            side,
            path: path.into(),
            version,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert!(response.text.is_some(), "{path}/{side:?}/{version:?}");
}

#[test]
fn returns_typed_intent_to_add_without_reading_its_placeholder_blob() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("base.txt", b"base\n")],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("intent.txt"), "working content\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("intent.txt")).unwrap();
    let mut entry = index.get_path(Path::new("intent.txt"), 0).unwrap();
    entry.flags_extended = git2::IndexEntryExtendedFlag::INTENT_TO_ADD.bits();
    index.add(&entry).unwrap();
    index.write().unwrap();

    let result = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            side: WorktreeSide::Staged,
            path: "intent.txt".into(),
            version: ContentVersion::Saved,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        result.status,
        gitcanvas_core::worktree::WorktreeContentStatus::IntentToAdd
    );
    assert!(result.text.is_none());

    let previous = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            side: WorktreeSide::Staged,
            path: "intent.txt".into(),
            version: ContentVersion::Previous,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        previous.status,
        gitcanvas_core::worktree::WorktreeContentStatus::NoPrevious
    );
    assert!(previous.text.is_none());
}

#[test]
fn staged_new_file_previous_version_is_no_previous() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("base.txt", b"base\n")],
    );
    clean_checkout(&fixture, commit);
    fs::write(fixture.dir.path().join("new.txt"), "new\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("new.txt")).unwrap();
    index.write().unwrap();
    let result = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            side: WorktreeSide::Staged,
            path: "new.txt".into(),
            version: ContentVersion::Previous,
            previous_path: None,
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        result.status,
        gitcanvas_core::worktree::WorktreeContentStatus::NoPrevious
    );
    assert!(result.text.is_none());
}

#[test]
fn previous_rename_reports_conflict_on_previous_path_before_reading_head() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("old.txt", b"HEAD text\n")],
    );
    clean_checkout(&fixture, commit);
    let mut index = fixture.repo.index().unwrap();
    index.clear().unwrap();
    let base = fixture.repo.blob(b"base\n").unwrap();
    let ours = fixture.repo.blob(b"ours\n").unwrap();
    let theirs = fixture.repo.blob(b"theirs\n").unwrap();
    for (stage, id) in [(1, base), (2, ours), (3, theirs)] {
        index
            .add(&git2::IndexEntry {
                ctime: git2::IndexTime::new(0, 0),
                mtime: git2::IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: 0,
                id,
                flags: stage << 12,
                flags_extended: 0,
                path: b"old.txt".to_vec(),
            })
            .unwrap();
    }
    let new_blob = fixture.repo.blob(b"INDEX text\n").unwrap();
    index
        .add(&git2::IndexEntry {
            ctime: git2::IndexTime::new(0, 0),
            mtime: git2::IndexTime::new(0, 0),
            dev: 0,
            ino: 0,
            mode: 0o100_644,
            uid: 0,
            gid: 0,
            file_size: 0,
            id: new_blob,
            flags: 0,
            flags_extended: 0,
            path: b"new.txt".to_vec(),
        })
        .unwrap();
    index.write().unwrap();
    let result = get_worktree_file_content(
        &active(&fixture),
        &WorktreeFileContentRequest {
            side: WorktreeSide::Staged,
            path: "new.txt".into(),
            version: ContentVersion::Previous,
            previous_path: Some("old.txt".into()),
            expected_revision: None,
            expand: false,
        },
    )
    .unwrap();
    assert_eq!(
        result.status,
        gitcanvas_core::worktree::WorktreeContentStatus::Conflict
    );
    assert!(result.text.is_none());
}

#[test]
fn a_staged_file_that_is_then_removed_reads_as_unavailable_not_stale() {
    // The order an editor and `git` produce: stage a new file, change and
    // re-stage it, then delete it and stage the deletion.
    let fixture = Fixture::new();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "initial",
        &[],
        1_000,
        &[("a.txt", b"one\n")],
    );
    clean_checkout(&fixture, commit);
    let file = fixture.dir.path().join("staged.txt");
    fs::write(&file, "before\n").unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.add_path(Path::new("staged.txt")).unwrap();
    index.write().unwrap();
    fs::write(&file, "after\n").unwrap();
    index.add_path(Path::new("staged.txt")).unwrap();
    index.write().unwrap();

    let repository = active(&fixture);
    let request = |expected: &str| WorktreeFileDiffRequest {
        side: WorktreeSide::Staged,
        path: "staged.txt".into(),
        expected_revision: Some(expected.to_owned()),
        expand: false,
    };
    let snapshot = |repository: &ActiveRepo| {
        get_worktree_snapshot(
            repository,
            &WorktreeSnapshotRequest {
                staged_cursor: None,
                unstaged_cursor: None,
                limit: None,
                expected_revision: None,
            },
        )
        .unwrap()
    };
    let before = snapshot(&repository);
    assert!(get_worktree_file_diff(&repository, &request(&before.revision)).is_ok());

    fs::remove_file(&file).unwrap();
    let mut index = fixture.repo.index().unwrap();
    index.remove_path(Path::new("staged.txt")).unwrap();
    index.write().unwrap();

    // The old revision is refused as stale...
    let stale = get_worktree_file_diff(&repository, &request(&before.revision)).unwrap_err();
    assert!(matches!(stale, AppError::WorktreeChanged(_)), "{stale:?}");
    // ...and under the new one the file is simply gone. This is what lets the
    // interface close the view instead of retrying forever.
    let after = snapshot(&repository);
    assert_ne!(after.revision, before.revision);
    let gone = get_worktree_file_diff(&repository, &request(&after.revision)).unwrap_err();
    assert!(
        matches!(gone, AppError::WorktreeFileUnavailable(_)),
        "{gone:?}"
    );
    // And the revision is stable while nothing changes.
    assert_eq!(snapshot(&repository).revision, after.revision);
}
