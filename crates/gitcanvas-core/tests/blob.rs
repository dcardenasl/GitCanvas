//! Commit file content integration tests.
#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]

mod support;

use gitcanvas_core::{
    blob::{get_file_content, FileContentRequest, LARGE_FILE_LINE_LIMIT},
    diff::DiffOmission,
    error::AppError,
    repository::ActiveRepo,
};
use support::Fixture;

fn request(commit: &str, path: &str, expand: bool) -> FileContentRequest {
    FileContentRequest {
        commit_id: commit.to_owned(),
        path: path.to_owned(),
        expand,
    }
}

fn open(fixture: &Fixture) -> ActiveRepo {
    ActiveRepo::validate(fixture.dir.path()).unwrap()
}

#[test]
fn reads_a_file_exactly_as_it_stands_at_that_commit() {
    let fixture = Fixture::new();
    let first = fixture.commit_files(
        "refs/heads/main",
        "first",
        &[],
        1_000,
        &[("a.txt", b"one\ntwo\n")],
    );
    let second = fixture.commit_files(
        "refs/heads/main",
        "second",
        &[first],
        2_000,
        &[("a.txt", b"one\ntwo\nthree\n")],
    );

    let active = open(&fixture);

    // The older commit must still yield the older contents, which is the whole
    // point of reading a blob at a commit rather than from the worktree.
    let old = get_file_content(&active, &request(&first.to_string(), "a.txt", false)).unwrap();
    assert_eq!(old.text.as_deref(), Some("one\ntwo\n"));
    assert_eq!(old.lines, 2);

    let new = get_file_content(&active, &request(&second.to_string(), "a.txt", false)).unwrap();
    assert_eq!(new.text.as_deref(), Some("one\ntwo\nthree\n"));
    assert_eq!(new.lines, 3);
}

#[test]
fn binary_content_is_never_returned_as_text() {
    let fixture = Fixture::new();
    let binary: Vec<u8> = (0u8..=255).cycle().take(4_096).collect();
    let commit = fixture.commit_files(
        "refs/heads/main",
        "first",
        &[],
        1_000,
        &[("blob.bin", &binary)],
    );

    let content = get_file_content(
        &open(&fixture),
        &request(&commit.to_string(), "blob.bin", false),
    )
    .unwrap();

    assert_eq!(content.omitted, Some(DiffOmission::Binary));
    assert!(content.text.is_none());
    assert_eq!(content.bytes, "4096", "the size stays available");
}

#[test]
fn a_large_file_is_withheld_until_it_is_asked_for() {
    let fixture = Fixture::new();
    let mut big = String::new();
    for line in 0..=LARGE_FILE_LINE_LIMIT + 10 {
        use std::fmt::Write as _;
        writeln!(big, "line {line}").unwrap();
    }
    let commit = fixture.commit_files(
        "refs/heads/main",
        "first",
        &[],
        1_000,
        &[("huge.txt", big.as_bytes())],
    );
    let active = open(&fixture);

    let withheld =
        get_file_content(&active, &request(&commit.to_string(), "huge.txt", false)).unwrap();
    assert_eq!(withheld.omitted, Some(DiffOmission::TooLarge));
    assert!(withheld.text.is_none());
    assert!(
        withheld.lines > LARGE_FILE_LINE_LIMIT,
        "the line count stays available even when the text does not"
    );

    let expanded =
        get_file_content(&active, &request(&commit.to_string(), "huge.txt", true)).unwrap();
    assert_eq!(expanded.omitted, None);
    assert!(expanded.text.is_some());
}

#[test]
fn blob_size_limits_are_applied_before_content_is_returned() {
    let fixture = Fixture::new();
    let initial_limit = vec![b'x'; 2 * 1024 * 1024 + 1];
    let expanded_limit = vec![b'y'; 32 * 1024 * 1024 + 1];
    let commit = fixture.commit_files(
        "refs/heads/main",
        "bounded blobs",
        &[],
        1_000,
        &[
            ("initial.txt", &initial_limit),
            ("expanded.txt", &expanded_limit),
        ],
    );
    let active = open(&fixture);

    let withheld =
        get_file_content(&active, &request(&commit.to_string(), "initial.txt", false)).unwrap();
    assert_eq!(withheld.bytes, initial_limit.len().to_string());
    assert_eq!(withheld.omitted, Some(DiffOmission::TooLarge));
    assert!(withheld.text.is_none());

    let error =
        get_file_content(&active, &request(&commit.to_string(), "expanded.txt", true)).unwrap_err();
    assert!(matches!(error, AppError::ResourceLimitExceeded(_)));
    assert!(error.to_string().contains("expanded.txt"));
    assert!(error.to_string().contains("33554432"));
}

#[test]
fn invalid_utf8_is_binary_without_replacement_text_even_when_expanded() {
    let fixture = Fixture::new();
    let inputs: &[(&str, &[u8])] = &[
        ("continuation", b"valid\n\xffstill readable\n"),
        ("truncated", b"valid\n\xe2\x82"),
        ("overlong", b"valid\n\xc0\xaf"),
    ];
    let commit = fixture.commit_files("refs/heads/main", "first", &[], 1_000, inputs);

    for (path, raw) in inputs {
        for expand in [false, true] {
            let content =
                get_file_content(&open(&fixture), &request(&commit.to_string(), path, expand))
                    .unwrap();
            assert_eq!(content.omitted, Some(DiffOmission::Binary));
            assert!(content.text.is_none());
            assert_eq!(content.bytes, raw.len().to_string());
        }
    }
}

#[test]
fn invalid_utf8_does_not_expand_into_replacement_text_or_bypass_byte_limits() {
    let fixture = Fixture::new();
    let initial = vec![0xff; 1024 * 1024];
    let hard = vec![0xff; 32 * 1024 * 1024 + 1];
    let commit = fixture.commit_files(
        "refs/heads/main",
        "invalid text",
        &[],
        1000,
        &[("initial", &initial), ("hard", &hard)],
    );
    let active = open(&fixture);
    let omitted =
        get_file_content(&active, &request(&commit.to_string(), "initial", false)).unwrap();
    assert_eq!(omitted.omitted, Some(DiffOmission::Binary));
    assert!(omitted.text.is_none());
    let expanded =
        get_file_content(&active, &request(&commit.to_string(), "initial", true)).unwrap();
    assert_eq!(expanded.omitted, Some(DiffOmission::Binary));
    assert!(expanded.text.is_none());
    assert!(matches!(
        get_file_content(&active, &request(&commit.to_string(), "hard", true)),
        Err(AppError::ResourceLimitExceeded(_))
    ));
}

#[test]
fn a_path_the_commit_does_not_have_is_an_error() {
    let fixture = Fixture::new();
    let commit = fixture.commit_files("refs/heads/main", "first", &[], 1_000, &[("a.txt", b"a\n")]);
    let active = open(&fixture);

    assert!(get_file_content(&active, &request(&commit.to_string(), "gone.txt", false)).is_err());
    assert!(get_file_content(&active, &request("not-a-hash", "a.txt", false)).is_err());
}
