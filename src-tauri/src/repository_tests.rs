//! Real IPC dispatch tests use the same registry and ACL as the application.

use serde_json::{json, Value};
use tauri::test::{get_ipc_response, mock_builder, MockRuntime, INVOKE_KEY};

pub(super) fn test_webview() -> tauri::WebviewWindow<MockRuntime> {
    test_webview_with_external_opener(crate::commands::external_links::ExternalUrlOpener::new(
        |_| Ok(()),
    ))
}

fn test_webview_with_external_opener(
    external_opener: crate::commands::external_links::ExternalUrlOpener,
) -> tauri::WebviewWindow<MockRuntime> {
    struct InertCredentials;
    impl crate::commands::github::CredentialOperations for InertCredentials {
        fn store(
            &self,
            _token: &str,
        ) -> Result<gitcanvas_core::github::api::GitHubAccount, gitcanvas_core::error::AppError>
        {
            Ok(gitcanvas_core::github::api::GitHubAccount {
                login: "test-account".into(),
                name: None,
            })
        }
        fn has(&self) -> Result<bool, gitcanvas_core::error::AppError> {
            Ok(false)
        }
        fn forget(&self) -> Result<(), gitcanvas_core::error::AppError> {
            Ok(())
        }
    }
    test_webview_with_services(
        external_opener,
        crate::commands::github::CredentialService(std::sync::Arc::new(InertCredentials)),
    )
}

fn test_webview_with_services(
    external_opener: crate::commands::external_links::ExternalUrlOpener,
    credentials: crate::commands::github::CredentialService,
) -> tauri::WebviewWindow<MockRuntime> {
    let builder = super::specta_builder();
    let app = mock_builder()
        .manage(external_opener)
        .manage(crate::commands::github::CacheRoot(
            std::env::temp_dir().join("gitcanvas-test-cache"),
        ))
        .manage(credentials)
        .manage(crate::commands::releases::ReleaseDataRoot(
            std::env::temp_dir().join("gitcanvas-test-data"),
        ))
        .manage(crate::commands::releases::ReleaseApiBaseUrl(None))
        .manage(crate::commands::releases::ActiveTransfers::default())
        .manage(crate::commands::releases::SaveDialog(std::sync::Arc::new(
            |_| Ok(None),
        )))
        .manage(crate::commands::releases::DownloadProgressEmitter(
            std::sync::Arc::new(|_| {}),
        ))
        .manage(std::sync::Arc::new(
            gitcanvas_core::history::HistoryReader::default(),
        ))
        .manage(crate::commands::repository::FileHistoryCache(
            std::sync::Arc::new(gitcanvas_core::history::HistoryReader::with_budget(
                gitcanvas_core::file_history::FILE_HISTORY_CACHED_COMMITS,
            )),
        ))
        .manage(crate::commands::repo_access::AllowedRepos::default())
        .manage(crate::commands::open_repos::OpenRepos::default())
        .manage(std::sync::Arc::new(
            crate::lifecycle::ShutdownGate::default(),
        ))
        .manage(std::sync::Arc::new(
            gitcanvas_core::workspace::store::WorkspaceStore::new(
                std::env::temp_dir()
                    .join(format!("gitcanvas-test-workspace-{}", std::process::id())),
            ),
        ))
        .manage(crate::commands::menu::MenuApplier(std::sync::Arc::new(
            |_| Ok(()),
        )))
        .manage(crate::commands::lifecycle::RestartApplication(
            std::sync::Arc::new(|| Ok(())),
        ))
        .manage(crate::commands::watch::ActiveWatch::default())
        .manage(crate::commands::watch::ChangeNotifier(std::sync::Arc::new(
            |_| {},
        )))
        .manage(crate::commands::github::ProgressEmitter(
            std::sync::Arc::new(|_| {}),
        ))
        .invoke_handler(builder.invoke_handler())
        .build(super::app_context())
        .unwrap();
    tauri::WebviewWindowBuilder::new(&app, "main", tauri::WebviewUrl::default())
        .build()
        .unwrap()
}

pub(super) fn invoke(
    webview: &tauri::WebviewWindow<MockRuntime>,
    cmd: &str,
    body: Value,
) -> Result<Value, Value> {
    get_ipc_response(
        webview,
        tauri::webview::InvokeRequest {
            cmd: cmd.into(),
            callback: tauri::ipc::CallbackFn(0),
            error: tauri::ipc::CallbackFn(1),
            // Must match the scheme the mock webview's ACL resolves against,
            // which is `tauri://localhost` everywhere except Windows, where
            // it is `http://tauri.localhost` — see the `ping` roundtrip test
            // in `lib.rs`.
            url: if cfg!(target_os = "windows") {
                "http://tauri.localhost"
            } else {
                "tauri://localhost"
            }
            .parse()
            .unwrap(),
            body: tauri::ipc::InvokeBody::Json(body),
            headers: tauri::http::HeaderMap::new(),
            invoke_key: INVOKE_KEY.into(),
        },
    )
    .map(|response| response.deserialize().unwrap())
}

#[test]
fn github_credential_commands_dispatch_to_isolated_service_without_serializing_tokens() {
    use std::sync::{Arc, Mutex};

    #[derive(Default)]
    struct Fake {
        calls: Mutex<Vec<String>>,
        stored: Mutex<bool>,
    }
    impl crate::commands::github::CredentialOperations for Fake {
        fn store(
            &self,
            token: &str,
        ) -> Result<gitcanvas_core::github::api::GitHubAccount, gitcanvas_core::error::AppError>
        {
            self.calls.lock().unwrap().push(format!("store:{token}"));
            *self.stored.lock().unwrap() = true;
            Ok(gitcanvas_core::github::api::GitHubAccount {
                login: "synthetic-account".into(),
                name: Some("Synthetic".into()),
            })
        }
        fn has(&self) -> Result<bool, gitcanvas_core::error::AppError> {
            self.calls.lock().unwrap().push("has".into());
            Ok(*self.stored.lock().unwrap())
        }
        fn forget(&self) -> Result<(), gitcanvas_core::error::AppError> {
            self.calls.lock().unwrap().push("forget".into());
            *self.stored.lock().unwrap() = false;
            Ok(())
        }
    }
    let fake = Arc::new(Fake::default());
    let webview = test_webview_with_services(
        crate::commands::external_links::ExternalUrlOpener::new(|_| Ok(())),
        crate::commands::github::CredentialService(fake.clone()),
    );

    let responses = [
        invoke(
            &webview,
            "store_github_token",
            json!({"token":"  synthetic-github-secret  "}),
        )
        .unwrap(),
        invoke(&webview, "has_github_token", json!({})).unwrap(),
        invoke(&webview, "forget_github_token", json!({})).unwrap(),
        invoke(&webview, "has_github_token", json!({})).unwrap(),
    ];

    assert_eq!(
        responses,
        [
            json!({"login":"synthetic-account","name":"Synthetic"}),
            json!(true),
            json!(null),
            json!(false),
        ]
    );
    assert_eq!(
        *fake.calls.lock().unwrap(),
        ["store:synthetic-github-secret", "has", "forget", "has"]
    );
    let serialized = serde_json::to_string(&responses).unwrap();
    for secret in [
        "synthetic-github-secret",
        "synthetic-gitlab-secret",
        "token",
        "masked",
    ] {
        assert!(!serialized.contains(secret));
    }
}

#[test]
fn github_credential_command_errors_do_not_echo_secrets() {
    use std::sync::Arc;

    fn failure<T>() -> Result<T, gitcanvas_core::error::AppError> {
        Err(gitcanvas_core::error::AppError::Internal(
            "synthetic backend failure".into(),
        ))
    }
    struct Failing;
    impl crate::commands::github::CredentialOperations for Failing {
        fn store(
            &self,
            _: &str,
        ) -> Result<gitcanvas_core::github::api::GitHubAccount, gitcanvas_core::error::AppError>
        {
            failure()
        }
        fn has(&self) -> Result<bool, gitcanvas_core::error::AppError> {
            failure()
        }
        fn forget(&self) -> Result<(), gitcanvas_core::error::AppError> {
            failure()
        }
    }
    let webview = test_webview_with_services(
        crate::commands::external_links::ExternalUrlOpener::new(|_| Ok(())),
        crate::commands::github::CredentialService(Arc::new(Failing)),
    );

    for (command, payload) in [
        (
            "store_github_token",
            json!({"token":"synthetic-github-secret"}),
        ),
        ("has_github_token", json!({})),
        ("forget_github_token", json!({})),
    ] {
        let error = invoke(&webview, command, payload).unwrap_err();
        assert_eq!(
            error,
            json!({"kind":"Internal","message":"synthetic backend failure"}),
            "{command}"
        );
        assert!(!error.to_string().contains("synthetic-github-secret"));
    }
}

#[test]
fn release_commands_reject_an_unopened_repository_before_provider_or_dialog_work() {
    use git2::Repository;

    let directory = tempfile::tempdir().unwrap();
    Repository::init(directory.path()).unwrap();
    let path = directory.path().to_str().unwrap();
    let webview = test_webview();

    for (command, body) in [
        ("get_releases", json!({"path": path})),
        ("get_cached_releases", json!({"path": path})),
        ("fetch_tag", json!({"path": path, "tagName": "v1.0.0"})),
        (
            "get_release_assets",
            json!({"path": path, "releaseId": "18"}),
        ),
        (
            "download_release_asset",
            json!({
                "path": path,
                "releaseId": "18",
                "assetId": "19",
                "transferId": "test-transfer"
            }),
        ),
        (
            "cancel_transfer",
            json!({"path": path, "transferId": "test-transfer"}),
        ),
    ] {
        let error = invoke(&webview, command, body).unwrap_err();
        assert_eq!(error["kind"], "InvalidRepository", "{command}: {error}");
    }
}

#[test]
fn worktree_content_command_accepts_previous_and_defaults_to_saved() {
    use git2::{Repository, Signature};
    use std::fs;

    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    let blob_id = repository.blob(b"HEAD version\n").unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("old.md", blob_id, 0o100_644).unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    let commit = repository
        .commit(
            Some("refs/heads/main"),
            &signature,
            &signature,
            "initial",
            &tree,
            &[],
        )
        .unwrap();
    repository.set_head("refs/heads/main").unwrap();
    fs::write(directory.path().join("old.md"), "INDEX version\n").unwrap();
    fs::write(directory.path().join("new.md"), "INDEX version\n").unwrap();
    let mut index = repository.index().unwrap();
    index.remove_path(std::path::Path::new("old.md")).unwrap();
    index.add_path(std::path::Path::new("new.md")).unwrap();
    index.write().unwrap();
    fs::write(directory.path().join("new.md"), "DISK version\n").unwrap();
    drop(tree);
    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();

    let previous = invoke(
        &webview,
        "get_worktree_file_content",
        json!({"path": path, "request": {"side": "staged", "path": "new.md", "version": "previous", "previous_path": "old.md", "expected_revision": null, "expand": false}}),
    ).unwrap();
    assert_eq!(previous["text"], "HEAD version\n");

    let saved = invoke(
        &webview,
        "get_worktree_file_content",
        json!({"path": path, "request": {"side": "staged", "path": "new.md", "expected_revision": null, "expand": false}}),
    ).unwrap();
    assert_eq!(saved["text"], "INDEX version\n");
    assert_eq!(repository.head().unwrap().target(), Some(commit));
}

#[test]
fn worktree_content_ipc_rejects_stale_revision_then_reads_updated_content() {
    use git2::{Repository, Signature};
    use std::fs;

    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    let blob_id = repository.blob(b"original\n").unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("file.md", blob_id, 0o100_644).unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(
            Some("refs/heads/main"),
            &signature,
            &signature,
            "initial",
            &tree,
            &[],
        )
        .unwrap();
    repository.set_head("refs/heads/main").unwrap();
    fs::write(directory.path().join("file.md"), "original\n").unwrap();
    drop(tree);
    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let snapshot = invoke(&webview, "get_worktree_snapshot", json!({"path": path, "request": {"staged_cursor": null, "unstaged_cursor": null, "limit": null, "expected_revision": null}})).unwrap();
    fs::write(directory.path().join("file.md"), "updated\n").unwrap();
    let stale = invoke(&webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "unstaged", "path": "file.md", "version": "saved", "expected_revision": snapshot["revision"], "expand": false}})).unwrap_err();
    assert_eq!(stale["kind"], "WorktreeChanged");
    let updated_snapshot = invoke(&webview, "get_worktree_snapshot", json!({"path": path, "request": {"staged_cursor": null, "unstaged_cursor": null, "limit": null, "expected_revision": null}})).unwrap();
    let content = invoke(&webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "unstaged", "path": "file.md", "version": "saved", "expected_revision": updated_snapshot["revision"], "expand": false}})).unwrap();
    assert_eq!(content["text"], "updated\n");
}

#[test]
fn worktree_content_ipc_returns_previous_conflict_and_too_large_statuses() {
    use git2::{IndexEntry, IndexTime, Repository, Signature};
    use std::fs;

    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    let blob_id = repository.blob(b"HEAD\n").unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("conflict.md", blob_id, 0o100_644).unwrap();
    builder
        .insert(
            "large.md",
            repository.blob(&vec![b'x'; 3 * 1024 * 1024]).unwrap(),
            0o100_644,
        )
        .unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(
            Some("refs/heads/main"),
            &signature,
            &signature,
            "initial",
            &tree,
            &[],
        )
        .unwrap();
    repository.set_head("refs/heads/main").unwrap();
    fs::write(
        directory.path().join("large.md"),
        vec![b'x'; 3 * 1024 * 1024],
    )
    .unwrap();
    let mut index = repository.index().unwrap();
    index.clear().unwrap();
    let ids = [
        repository.blob(b"base\n").unwrap(),
        repository.blob(b"ours\n").unwrap(),
        repository.blob(b"theirs\n").unwrap(),
    ];
    for (stage, id) in (1_u16..=3).zip(ids) {
        index
            .add(&IndexEntry {
                ctime: IndexTime::new(0, 0),
                mtime: IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: 0,
                id,
                flags: stage << 12,
                flags_extended: 0,
                path: b"conflict.md".to_vec(),
            })
            .unwrap();
    }
    index.add_path(std::path::Path::new("large.md")).unwrap();
    index.write().unwrap();
    fs::write(directory.path().join("conflict.md"), "worktree\n").unwrap();
    fs::write(
        directory.path().join("large.md"),
        vec![b'y'; 3 * 1024 * 1024],
    )
    .unwrap();
    drop(tree);
    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    for (file, expected) in [("conflict.md", "conflict"), ("large.md", "tooLarge")] {
        let result = invoke(&webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "staged", "path": file, "version": "previous", "previous_path": file, "expected_revision": null, "expand": false}})).unwrap();
        assert_eq!(result["status"], expected, "{file}: {result}");
        assert!(result["text"].is_null(), "{file}: {result}");
    }
}

#[test]
fn worktree_content_ipc_reads_unstaged_previous_from_index() {
    use git2::{Repository, Signature};
    use std::fs;

    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    let blob_id = repository.blob(b"HEAD\n").unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("file.md", blob_id, 0o100_644).unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(
            Some("refs/heads/main"),
            &signature,
            &signature,
            "initial",
            &tree,
            &[],
        )
        .unwrap();
    repository.set_head("refs/heads/main").unwrap();
    fs::write(directory.path().join("file.md"), "INDEX\n").unwrap();
    let mut index = repository.index().unwrap();
    index.add_path(std::path::Path::new("file.md")).unwrap();
    index.write().unwrap();
    fs::write(directory.path().join("file.md"), "DISK\n").unwrap();
    drop(tree);

    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let previous = invoke(
        &webview,
        "get_worktree_file_content",
        json!({"path": path, "request": {"side": "unstaged", "path": "file.md", "version": "previous", "expected_revision": null, "expand": false}}),
    )
    .unwrap();
    assert_eq!(previous["text"], "INDEX\n");
    let saved = invoke(
        &webview,
        "get_worktree_file_content",
        json!({"path": path, "request": {"side": "unstaged", "path": "file.md", "version": "saved", "expected_revision": null, "expand": false}}),
    )
    .unwrap();
    assert_eq!(saved["text"], "DISK\n");
}

#[test]
fn worktree_content_ipc_returns_previous_intent_to_add_and_binary_statuses() {
    use git2::{IndexEntry, IndexTime, Repository, Signature};
    use std::fs;

    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    let binary_id = repository.blob(b"\0binary").unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("binary.bin", binary_id, 0o100_644).unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(
            Some("refs/heads/main"),
            &signature,
            &signature,
            "initial",
            &tree,
            &[],
        )
        .unwrap();
    repository.set_head("refs/heads/main").unwrap();
    fs::write(directory.path().join("intent.txt"), "working content\n").unwrap();
    fs::write(directory.path().join("binary.bin"), b"\0binary").unwrap();

    let mut index = repository.index().unwrap();
    index.add_path(std::path::Path::new("intent.txt")).unwrap();
    let mut intent = index
        .get_path(std::path::Path::new("intent.txt"), 0)
        .unwrap();
    intent.flags_extended = git2::IndexEntryExtendedFlag::INTENT_TO_ADD.bits();
    index.add(&intent).unwrap();
    index
        .add(&IndexEntry {
            ctime: IndexTime::new(0, 0),
            mtime: IndexTime::new(0, 0),
            dev: 0,
            ino: 0,
            mode: 0o100_644,
            uid: 0,
            gid: 0,
            file_size: 7,
            id: binary_id,
            flags: 0,
            flags_extended: 0,
            path: b"binary.bin".to_vec(),
        })
        .unwrap();
    index.write().unwrap();
    drop(tree);

    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    for (file, expected) in [("intent.txt", "noPrevious"), ("binary.bin", "binary")] {
        let result = invoke(
            &webview,
            "get_worktree_file_content",
            json!({"path": path, "request": {"side": "staged", "path": file, "version": "previous", "expected_revision": null, "expand": false}}),
        )
        .unwrap();
        assert_eq!(result["status"], expected, "{file}: {result}");
        assert!(result["text"].is_null(), "{file}: {result}");
    }
}

#[test]
fn invoke_repite_t2_t3_serializado() {
    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    commit_base_with_invalid_entries(&repository, &signature);
    stage_conflicting_index(&repository);
    let stash_id = create_stash(&repository, &signature);
    write_worktree_files(directory.path());
    assert_index_conflict_stages(directory.path());

    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let snapshot = invoke(&webview, "get_worktree_snapshot", json!({"path": path, "request": {"staged_cursor": null, "unstaged_cursor": null, "limit": null, "expected_revision": null}})).unwrap();
    assert_invalid_and_conflict_surfaces(&webview, path, &snapshot["revision"]);
    let previous = invoke(&webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "unstaged", "path": "disk.md", "version": "previous", "expected_revision": snapshot["revision"], "expand": false}})).unwrap();
    assert_eq!(previous["text"], "index disk side\n", "{previous}");
    let saved = invoke(&webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "unstaged", "path": "disk.md", "version": "saved", "expected_revision": snapshot["revision"], "expand": false}})).unwrap();
    assert_eq!(saved["status"], "binary", "{saved}");
    assert_eq!(saved["omitted"], "Binary", "{saved}");
    assert!(saved["text"].is_null(), "{saved}");

    for mode in ["all", "staged", "unstaged"] {
        let stash_page = invoke(
            &webview,
            "get_stash_files",
            json!({"path": path, "request": {"stash_id": stash_id.to_string(), "mode": mode, "limit": null, "cursor": null}}),
        )
        .unwrap();
        let stash_file = stash_page["files"]
            .as_array()
            .unwrap()
            .iter()
            .find(|file| file["file"]["path"] == "stash.md")
            .unwrap();
        let stash_selection =
            json!({"stash_id": stash_id.to_string(), "mode": mode, "file_key": stash_file["key"]});
        for side in ["previous", "saved"] {
            let content = invoke(
                &webview,
                "get_stash_file_content",
                json!({"path": path, "request": {"file": stash_selection, "side": side, "expand": false}}),
            )
            .unwrap();
            assert_eq!(
                content["outcome"]["kind"], "available",
                "{mode}/{side}: {content}"
            );
            assert_eq!(
                content["outcome"]["content"]["omitted"], "Binary",
                "{mode}/{side}: {content}"
            );
            assert!(
                content["outcome"]["content"]["text"].is_null(),
                "{mode}/{side}: {content}"
            );
        }
    }
}

use git2::{IndexEntry, IndexTime, Repository, Signature};
use std::fs;

// Preparación del repositorio de la prueba IPC: base con entradas inválidas, índice en conflicto y stash.
fn commit_base_with_invalid_entries(repository: &Repository, signature: &Signature) {
    let head_blob = repository.blob(b"HEAD \xff invalid\n").unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("invalid.md", head_blob, 0o100_644).unwrap();
    builder.insert("conflict.md", head_blob, 0o100_644).unwrap();
    let disk_blob = repository.blob(b"HEAD disk side\n").unwrap();
    builder.insert("disk.md", disk_blob, 0o100_644).unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), signature, signature, "base", &tree, &[])
        .unwrap();
    repository.set_head("refs/heads/master").unwrap();
}

fn stage_conflicting_index(repository: &Repository) {
    let invalid = repository.blob(b"index \xff invalid\n").unwrap();
    let mut index = repository.index().unwrap();
    index
        .add(&IndexEntry {
            ctime: IndexTime::new(0, 0),
            mtime: IndexTime::new(0, 0),
            dev: 0,
            ino: 0,
            mode: 0o100_644,
            uid: 0,
            gid: 0,
            file_size: 0,
            id: invalid,
            flags: 0,
            flags_extended: 0,
            path: b"invalid.md".to_vec(),
        })
        .unwrap();
    for stage in 1_u16..=3 {
        index
            .add(&IndexEntry {
                ctime: IndexTime::new(0, 0),
                mtime: IndexTime::new(0, 0),
                dev: 0,
                ino: 0,
                mode: 0o100_644,
                uid: 0,
                gid: 0,
                file_size: 0,
                id: repository
                    .blob(format!("conflict {stage}\n").as_bytes())
                    .unwrap(),
                flags: stage << 12,
                flags_extended: 0,
                path: b"conflict.md".to_vec(),
            })
            .unwrap();
    }
    let disk_index_blob = repository.blob(b"index disk side\n").unwrap();
    index
        .add(&IndexEntry {
            ctime: IndexTime::new(0, 0),
            mtime: IndexTime::new(0, 0),
            dev: 0,
            ino: 0,
            mode: 0o100_644,
            uid: 0,
            gid: 0,
            file_size: 0,
            id: disk_index_blob,
            flags: 0,
            flags_extended: 0,
            path: b"disk.md".to_vec(),
        })
        .unwrap();
    index.write().unwrap();
}

fn create_stash(repository: &Repository, signature: &Signature) -> git2::Oid {
    let base_commit = repository.head().unwrap().peel_to_commit().unwrap();
    let base_tree = base_commit.tree().unwrap();
    let mut stash_base_builder = repository.treebuilder(Some(&base_tree)).unwrap();
    stash_base_builder
        .insert(
            "stash.md",
            repository.blob(b"previous \xff\n").unwrap(),
            0o100_644,
        )
        .unwrap();
    let stash_base_tree = repository
        .find_tree(stash_base_builder.write().unwrap())
        .unwrap();
    let stash_base = repository
        .commit(
            Some("HEAD"),
            signature,
            signature,
            "stash base",
            &stash_base_tree,
            &[&base_commit],
        )
        .unwrap();
    let stash_base_commit = repository.find_commit(stash_base).unwrap();
    let mut stash_index_builder = repository.treebuilder(Some(&stash_base_tree)).unwrap();
    stash_index_builder
        .insert(
            "stash.md",
            repository.blob(b"index \xff\n").unwrap(),
            0o100_644,
        )
        .unwrap();
    let stash_index_tree = repository
        .find_tree(stash_index_builder.write().unwrap())
        .unwrap();
    let stash_index = repository
        .commit(
            Some("refs/heads/stash-index"),
            signature,
            signature,
            "stash index",
            &stash_index_tree,
            &[&stash_base_commit],
        )
        .unwrap();
    let stash_index_commit = repository.find_commit(stash_index).unwrap();
    let mut stash_worktree_builder = repository.treebuilder(Some(&stash_index_tree)).unwrap();
    stash_worktree_builder
        .insert(
            "stash.md",
            repository.blob(b"saved \xff\n").unwrap(),
            0o100_644,
        )
        .unwrap();
    let stash_worktree_tree = repository
        .find_tree(stash_worktree_builder.write().unwrap())
        .unwrap();
    let stash_id = repository
        .commit(
            Some("refs/heads/stash-wip"),
            signature,
            signature,
            "stash worktree",
            &stash_worktree_tree,
            &[&stash_base_commit, &stash_index_commit],
        )
        .unwrap();
    repository.reference_ensure_log("refs/stash").unwrap();
    repository
        .reference("refs/stash", stash_id, true, "On main: invalid markdown")
        .unwrap();
    stash_id
}

fn write_worktree_files(directory: &std::path::Path) {
    fs::write(directory.join("invalid.md"), "disk legible\n").unwrap();
    fs::write(directory.join("conflict.md"), "worktree legible\n").unwrap();
    fs::write(directory.join("disk.md"), b"disk \xff invalid\n").unwrap();
}

fn assert_index_conflict_stages(directory: &std::path::Path) {
    let reopened = Repository::open(directory).unwrap();
    let reopened_index = reopened.index().unwrap();
    let conflict_stages = reopened_index
        .iter()
        .filter(|entry| entry.path == b"conflict.md")
        .map(|entry| entry.flags >> 12)
        .collect::<Vec<_>>();
    assert_eq!(conflict_stages, vec![1, 2, 3]);
}

fn assert_invalid_and_conflict_surfaces(
    webview: &tauri::WebviewWindow<MockRuntime>,
    path: &str,
    revision: &Value,
) {
    for (file, expected_status, expected_omission) in [("invalid.md", "binary", "Binary")] {
        for version in ["previous", "saved"] {
            let response = invoke(webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "staged", "path": file, "version": version, "expected_revision": revision, "expand": false}})).unwrap();
            assert_eq!(
                response["status"], expected_status,
                "{file}/{version}: {response}"
            );
            assert_eq!(
                response["omitted"], expected_omission,
                "{file}/{version}: {response}"
            );
            assert!(response["text"].is_null(), "{file}/{version}: {response}");
            assert!(!response.to_string().contains("\u{fffd}"));
        }
    }
    for side in ["staged", "unstaged"] {
        for version in ["previous", "saved"] {
            let response = invoke(webview, "get_worktree_file_content", json!({"path": path, "request": {"side": side, "path": "conflict.md", "version": version, "expected_revision": revision, "expand": false}})).unwrap();
            assert_eq!(
                response["status"], "conflict",
                "{side}/{version}: {response}"
            );
            assert_eq!(
                response["omitted"], "Conflict",
                "{side}/{version}: {response}"
            );
            assert!(response["text"].is_null(), "{side}/{version}: {response}");
            assert!(!response.to_string().contains("\u{fffd}"));
        }
    }
}

#[test]
fn preview_docs_solo_describe_lo_comprobado() {
    let context = include_str!("../../CONTEXT.md");
    let changelog = include_str!("../../CHANGELOG.md");
    assert!(context.contains("Markdown file previews"));
    assert!(context.contains("2 MiB"));
    assert!(context.contains("32 MiB"));
    assert!(context.contains("stash"));
    assert!(changelog.contains("Local file comparisons"));
    assert!(changelog.contains("Unreleased"));
    assert!(!context.contains("stash uses SafeMarkdown"));
}

#[test]
fn expand_sobre_32_mib_devuelve_resource_limit() {
    use git2::{Repository, Signature};
    use std::fs;

    let directory = tempfile::tempdir().unwrap();
    let repository = Repository::init(directory.path()).unwrap();
    let signature = Signature::now("Test", "test@example.test").unwrap();
    let content = vec![b'x'; 32 * 1024 * 1024 + 1];
    let blob = repository.blob(&content).unwrap();
    let mut builder = repository.treebuilder(None).unwrap();
    builder.insert("large.md", blob, 0o100_644).unwrap();
    let tree_id = builder.write().unwrap();
    let tree = repository.find_tree(tree_id).unwrap();
    repository
        .commit(Some("HEAD"), &signature, &signature, "large", &tree, &[])
        .unwrap();
    repository.set_head("refs/heads/master").unwrap();
    fs::write(directory.path().join("large.md"), &content).unwrap();
    drop(tree);

    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let error = invoke(&webview, "get_worktree_file_content", json!({"path": path, "request": {"side": "unstaged", "path": "large.md", "version": "saved", "expected_revision": null, "expand": true}})).unwrap_err();
    assert_eq!(error["kind"], "ResourceLimitExceeded", "{error}");
}

#[test]
fn external_link_command_validates_and_forwards_only_https_destinations() {
    use std::sync::{Arc, Mutex};

    let opened = Arc::new(Mutex::new(Vec::<String>::new()));
    let captured = Arc::clone(&opened);
    let webview = test_webview_with_external_opener(
        crate::commands::external_links::ExternalUrlOpener::new(move |url| {
            captured.lock().unwrap().push(url.to_owned());
            Ok(())
        }),
    );

    let result = invoke(
        &webview,
        "open_external_url",
        json!({"url": "https://docs.example.test/path"}),
    )
    .unwrap();
    assert_eq!(result, Value::Null);
    assert_eq!(
        *opened.lock().unwrap(),
        vec!["https://docs.example.test/path"]
    );

    for url in [
        "http://example.test",
        "javascript:alert(1)",
        "file:///etc/passwd",
        "https://user:secret@example.test",
    ] {
        let error = invoke(&webview, "open_external_url", json!({"url": url})).unwrap_err();
        assert_eq!(error["kind"], "InvalidInput", "{url}: {error}");
    }
    assert_eq!(opened.lock().unwrap().len(), 1);
}

#[test]
fn a_blocked_credential_query_does_not_block_git_reads() {
    use std::{
        sync::{mpsc, Arc, Condvar, Mutex},
        time::Duration,
    };

    type Latch = Arc<(Mutex<bool>, Condvar)>;

    /// Opens the latch on drop, so blocked queries are released even when the
    /// test fails before reaching its own release.
    struct Release(Latch);
    impl Drop for Release {
        fn drop(&mut self) {
            *self.0 .0.lock().unwrap() = true;
            self.0 .1.notify_all();
        }
    }

    struct Blocking {
        latch: Latch,
        started: Mutex<mpsc::Sender<()>>,
    }
    impl crate::commands::github::CredentialOperations for Blocking {
        fn store(
            &self,
            _token: &str,
        ) -> Result<gitcanvas_core::github::api::GitHubAccount, gitcanvas_core::error::AppError>
        {
            unreachable!("this test never stores a token")
        }
        fn has(&self) -> Result<bool, gitcanvas_core::error::AppError> {
            self.started.lock().unwrap().send(()).unwrap();
            let (open, changed) = &*self.latch;
            let (_open, _) = changed
                .wait_timeout_while(open.lock().unwrap(), Duration::from_secs(30), |open| !*open)
                .unwrap();
            Ok(false)
        }
        fn forget(&self) -> Result<(), gitcanvas_core::error::AppError> {
            unreachable!("this test never forgets a token")
        }
    }

    let latch: Latch = Arc::new((Mutex::new(false), Condvar::new()));
    let release = Release(Arc::clone(&latch));
    let (started_tx, started_rx) = mpsc::channel();
    let webview = test_webview_with_services(
        crate::commands::external_links::ExternalUrlOpener::new(|_| Ok(())),
        crate::commands::github::CredentialService(Arc::new(Blocking {
            latch,
            started: Mutex::new(started_tx),
        })),
    );

    let queries: Vec<_> = (0..2)
        .map(|_| {
            let webview = webview.clone();
            std::thread::spawn(move || invoke(&webview, "has_github_token", json!({})))
        })
        .collect();
    for _ in 0..2 {
        started_rx
            .recv_timeout(Duration::from_secs(5))
            .expect("both credential queries must be blocked inside the service");
    }

    // On its own thread, so a read that wrongly waits for the credential
    // queries fails by timeout instead of hanging the suite.
    let (done_tx, done_rx) = mpsc::channel();
    std::thread::spawn(move || {
        let value = tauri::async_runtime::block_on(crate::commands::runtime::read(
            "credential_isolation_probe",
            || Ok(7),
        ));
        let _ = done_tx.send(value);
    });
    let value = done_rx
        .recv_timeout(Duration::from_secs(5))
        .expect("a Git read must not wait behind blocked credential queries");
    assert_eq!(value.unwrap(), 7);

    drop(release);
    for query in queries {
        assert_eq!(query.join().unwrap().unwrap(), json!(false));
    }
}

#[test]
fn cancel_transfer_returns_while_both_transfer_permits_are_occupied() {
    use std::{
        sync::mpsc,
        time::{Duration, Instant},
    };

    use git2::Repository;
    use gitcanvas_core::repository::ActiveRepo;
    use tauri::Manager;

    let directory = tempfile::tempdir().unwrap();
    Repository::init(directory.path()).unwrap();
    let active = ActiveRepo::validate(directory.path()).unwrap();
    let path = active.path().to_str().unwrap().to_owned();
    let webview = test_webview();
    let app = webview.app_handle();
    app.state::<crate::commands::repo_access::AllowedRepos>()
        .allow(&active)
        .unwrap();
    let transfers = app.state::<crate::commands::releases::ActiveTransfers>();
    let cancelled = transfers
        .register(active.path(), "cancel-me".to_owned())
        .unwrap();
    let _other = transfers
        .register(active.path(), "also-active".to_owned())
        .unwrap();

    let (first_started_tx, first_started_rx) = mpsc::channel();
    let (first_release_tx, first_release_rx) = mpsc::channel();
    let first = tauri::async_runtime::spawn(async move {
        crate::commands::runtime::transfer("case43-first", move || {
            first_started_tx.send(()).unwrap();
            first_release_rx.recv().unwrap();
            Ok(())
        })
        .await
        .unwrap();
    });
    let (second_started_tx, second_started_rx) = mpsc::channel();
    let (second_release_tx, second_release_rx) = mpsc::channel();
    let second = tauri::async_runtime::spawn(async move {
        crate::commands::runtime::transfer("case43-second", move || {
            second_started_tx.send(()).unwrap();
            second_release_rx.recv().unwrap();
            Ok(())
        })
        .await
        .unwrap();
    });
    first_started_rx
        .recv_timeout(Duration::from_secs(5))
        .unwrap();
    second_started_rx
        .recv_timeout(Duration::from_secs(5))
        .unwrap();

    let start = Instant::now();
    let result = tauri::async_runtime::block_on(crate::commands::releases::cancel_transfer(
        path,
        "cancel-me".to_owned(),
        app.state::<crate::commands::repo_access::AllowedRepos>(),
        transfers,
    ))
    .unwrap();
    assert!(result);
    assert!(cancelled.load(std::sync::atomic::Ordering::Acquire));
    assert!(start.elapsed() < Duration::from_secs(1));

    first_release_tx.send(()).unwrap();
    second_release_tx.send(()).unwrap();
    tauri::async_runtime::block_on(async {
        first.await.unwrap();
        second.await.unwrap();
    });
}

#[test]
fn git_action_commands_return_repository_busy_without_side_effects() {
    use git2::{Repository, Signature};
    use gitcanvas_core::repository::ActiveRepo;

    let local_dir = tempfile::tempdir().unwrap();
    let remote_dir = tempfile::tempdir().unwrap();
    let local = Repository::init(local_dir.path()).unwrap();
    let remote = Repository::init_bare(remote_dir.path()).unwrap();
    remote.set_head("refs/heads/main").unwrap();
    let signature = Signature::now("Test", "test@example.com").unwrap();
    let tree_id = local.treebuilder(None).unwrap().write().unwrap();
    let tree = local.find_tree(tree_id).unwrap();
    let main_id = local
        .commit(
            Some("refs/heads/main"),
            &signature,
            &signature,
            "initial",
            &tree,
            &[],
        )
        .unwrap();
    local.set_head("refs/heads/main").unwrap();
    local
        .branch("topic", &local.find_commit(main_id).unwrap(), false)
        .unwrap();
    local
        .remote("origin", remote_dir.path().to_str().unwrap())
        .unwrap();
    let active = ActiveRepo::validate(local_dir.path()).unwrap();
    gitcanvas_core::actions::push_current_branch(&active).unwrap();
    local
        .find_remote("origin")
        .unwrap()
        .fetch(&["main"], None, None)
        .unwrap();
    local
        .find_branch("main", git2::BranchType::Local)
        .unwrap()
        .set_upstream(Some("origin/main"))
        .unwrap();
    let plan = match gitcanvas_core::repo_setup::get_remote_setup(&active)
        .unwrap()
        .offer
    {
        gitcanvas_core::repo_setup::RemoteOffer::Ready { plan } => plan,
        offer @ gitcanvas_core::repo_setup::RemoteOffer::Blocked { .. } => {
            panic!("expected a push plan, got {offer:?}")
        }
    };

    let webview = test_webview();
    let path = local_dir.path().to_str().unwrap();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    assert!(invoke(&webview, "push_current_branch", json!({"path": path})).is_err());
    assert_busy_git_actions(
        &webview,
        &active,
        path,
        &plan,
        &local,
        remote_dir.path(),
        main_id,
    );
    assert_stale_push_plans_are_rejected(&webview, path, &plan, remote_dir.path(), main_id);

    assert_eq!(
        invoke(&webview, "pull_fast_forward", json!({"path": path})).unwrap()["kind"],
        "UpToDate"
    );
    assert!(invoke(
        &webview,
        "push_current_branch",
        json!({"path": path, "plan": plan}),
    )
    .unwrap()
    .get("Pushed")
    .is_some());
    assert_eq!(
        invoke(
            &webview,
            "checkout_branch",
            json!({"path": path, "branch": "topic", "force": false}),
        )
        .unwrap()["kind"],
        "Switched"
    );
    assert_eq!(local.head().unwrap().shorthand().unwrap(), "topic");
}

fn assert_busy_git_actions(
    webview: &tauri::WebviewWindow<MockRuntime>,
    active: &gitcanvas_core::repository::ActiveRepo,
    path: &str,
    plan: &gitcanvas_core::repo_setup::PushPlan,
    local: &git2::Repository,
    remote_path: &std::path::Path,
    main_id: git2::Oid,
) {
    use gitcanvas_core::write_lock::with_repository_write_lock;

    with_repository_write_lock(active, || {
        let checkout = invoke(
            webview,
            "checkout_branch",
            json!({"path": path, "branch": "topic", "force": false}),
        )
        .unwrap_err();
        let pull = invoke(webview, "pull_fast_forward", json!({"path": path})).unwrap_err();
        let push = invoke(
            webview,
            "push_current_branch",
            json!({"path": path, "plan": plan}),
        )
        .unwrap_err();
        let mut first_plan = plan.clone();
        first_plan.mode = gitcanvas_core::repo_setup::PushMode::First;
        let first_push = invoke(
            webview,
            "push_first",
            json!({"path": path, "plan": first_plan}),
        )
        .unwrap_err();

        for error in [&checkout, &pull, &push, &first_push] {
            assert_eq!(error["kind"], "RepositoryBusy");
        }
        assert_eq!(local.head().unwrap().shorthand().unwrap(), "main");
        assert_eq!(
            git2::Repository::open_bare(remote_path)
                .unwrap()
                .refname_to_id("refs/heads/main")
                .unwrap(),
            main_id
        );
        Ok(())
    })
    .unwrap();
}

fn assert_stale_push_plans_are_rejected(
    webview: &tauri::WebviewWindow<MockRuntime>,
    path: &str,
    plan: &gitcanvas_core::repo_setup::PushPlan,
    remote_path: &std::path::Path,
    main_id: git2::Oid,
) {
    use gitcanvas_core::repo_setup::PushMode;

    for stale in [
        {
            let mut value = plan.clone();
            value.root.push_str("-other");
            value
        },
        {
            let mut value = plan.clone();
            value.branch = "other".to_owned();
            value
        },
        {
            let mut value = plan.clone();
            value.tip = "0".repeat(40);
            value
        },
        {
            let mut value = plan.clone();
            value.mode = PushMode::First;
            value
        },
        {
            let mut value = plan.clone();
            value.remote = "other".to_owned();
            value
        },
        {
            let mut value = plan.clone();
            value.target_ref = "refs/heads/other".to_owned();
            value
        },
        {
            let mut value = plan.clone();
            value.push_url = "https://example.com/other.git".to_owned();
            value
        },
    ] {
        let rejected = invoke(
            webview,
            "push_current_branch",
            json!({"path": path, "plan": stale}),
        );
        assert!(rejected.is_err(), "stale plan was accepted");
        assert_eq!(
            git2::Repository::open_bare(remote_path)
                .unwrap()
                .refname_to_id("refs/heads/main")
                .unwrap(),
            main_id
        );
    }
    let mut wrong_mode = plan.clone();
    wrong_mode.mode = PushMode::First;
    assert!(invoke(
        webview,
        "push_first",
        json!({"path": path, "plan": wrong_mode}),
    )
    .is_err());
}

#[test]
fn repository_history_and_refs_round_trip_with_real_payloads() {
    let dir = tempfile::tempdir().unwrap();
    let repo = git2::Repository::init(dir.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let tree_id = repo.treebuilder(None).unwrap().write().unwrap();
    let tree = repo.find_tree(tree_id).unwrap();
    let id = repo
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    repo.tag_lightweight("v1", &repo.find_object(id, None).unwrap(), false)
        .unwrap();
    let webview = test_webview();
    let path = dir.path().to_str().unwrap();
    let response = invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    assert_eq!(
        response["path"],
        dir.path().canonicalize().unwrap().to_str().unwrap()
    );
    let page = invoke(
        &webview,
        "get_commits",
        json!({"path": path, "request": {"limit": 500, "cursor": null, "roots": null}}),
    )
    .unwrap();
    assert_eq!(page["commits"][0]["id"], id.to_string());
    assert!(page["next_cursor"].is_null());
    assert!(page["commits"][0]["author_time"].is_string());
    let branches = invoke(&webview, "get_repository_refs", json!({"path": path})).unwrap();
    assert_eq!(branches["branches"][0]["target"], id.to_string());
    assert_eq!(branches["branches"][0]["is_head"], true);
    let tags = invoke(&webview, "get_repository_refs", json!({"path": path})).unwrap();
    assert_eq!(tags["tags"][0]["name"], "v1");
    assert_eq!(tags["tags"][0]["commit_id"], id.to_string());
}

#[test]
fn author_commands_are_authorized_and_isolated_by_repository() {
    let first_dir = tempfile::tempdir().unwrap();
    let second_dir = tempfile::tempdir().unwrap();
    let first_repo = git2::Repository::init(first_dir.path()).unwrap();
    let second_repo = git2::Repository::init(second_dir.path()).unwrap();
    let identity = git2::Signature::now("Shared Author", "shared@example.test").unwrap();
    let first_tree = first_repo
        .find_tree(first_repo.treebuilder(None).unwrap().write().unwrap())
        .unwrap();
    let second_tree = second_repo
        .find_tree(second_repo.treebuilder(None).unwrap().write().unwrap())
        .unwrap();
    let first_id = first_repo
        .commit(
            Some("HEAD"),
            &identity,
            &identity,
            "first repository",
            &first_tree,
            &[],
        )
        .unwrap();
    let second_root_id = second_repo
        .commit(
            Some("HEAD"),
            &identity,
            &identity,
            "second repository root",
            &second_tree,
            &[],
        )
        .unwrap();
    let second_root = second_repo.find_commit(second_root_id).unwrap();
    let second_id = second_repo
        .commit(
            Some("HEAD"),
            &identity,
            &identity,
            "second repository tip",
            &second_tree,
            &[&second_root],
        )
        .unwrap();
    let webview = test_webview();
    let first_path = first_dir.path().to_str().unwrap();
    let second_path = second_dir.path().to_str().unwrap();
    let identity_payload = json!({"name": "Shared Author", "email": "shared@example.test"});

    assert_author_commands_reject_unopened_repository(&webview, first_path);

    invoke(&webview, "open_repository", json!({"path": first_path})).unwrap();
    invoke(&webview, "open_repository", json!({"path": second_path})).unwrap();

    let first_catalog = invoke(
        &webview,
        "get_author_catalog_chunk",
        json!({"path": first_path, "request": {"cursor": null, "cancelled": false}}),
    )
    .unwrap();
    let second_catalog = invoke(
        &webview,
        "get_author_catalog_chunk",
        json!({"path": second_path, "request": {"cursor": null, "cancelled": false}}),
    )
    .unwrap();
    assert_eq!(first_catalog["authors"][0]["commits"], 1);
    assert_eq!(second_catalog["authors"][0]["commits"], 2);
    assert_eq!(
        first_catalog["authors"][0]["author"]["name"],
        "Shared Author"
    );
    assert_eq!(
        second_catalog["authors"][0]["author"]["name"],
        "Shared Author"
    );

    let first_page = invoke(
        &webview,
        "get_author_commit_ids",
        json!({"path": first_path, "request": {"author": identity_payload.clone(), "cursor": null}}),
    )
    .unwrap();
    let second_page = invoke(
        &webview,
        "get_author_commit_ids",
        json!({"path": second_path, "request": {"author": identity_payload, "cursor": null}}),
    )
    .unwrap();
    assert_eq!(first_page["commit_ids"][0], first_id.to_string());
    assert_eq!(second_page["commit_ids"].as_array().unwrap().len(), 2);
    assert_ne!(first_id, second_id);

    assert_author_cache_reads_are_isolated_after_return(
        &webview,
        first_path,
        second_path,
        first_id,
        second_id,
    );
}

fn assert_author_commands_reject_unopened_repository(
    webview: &tauri::WebviewWindow<MockRuntime>,
    path: &str,
) {
    let catalog_error = invoke(
        webview,
        "get_author_catalog_chunk",
        json!({"path": path, "request": {"cursor": null, "cancelled": false}}),
    )
    .unwrap_err();
    let commits_error = invoke(
        webview,
        "get_author_commit_ids",
        json!({
            "path": path,
            "request": {"author": {"name": "Shared Author", "email": "shared@example.test"}, "cursor": null}
        }),
    )
    .unwrap_err();
    assert_eq!(catalog_error["kind"], "InvalidRepository");
    assert_eq!(commits_error["kind"], "InvalidRepository");
}

fn assert_author_cache_reads_are_isolated_after_return(
    webview: &tauri::WebviewWindow<MockRuntime>,
    first_path: &str,
    second_path: &str,
    first_commit_id: git2::Oid,
    second_commit_id: git2::Oid,
) {
    // Re-read B after its caches are populated, then return to A with the same author query.
    let second_catalog = invoke(
        webview,
        "get_author_catalog_chunk",
        json!({"path": second_path, "request": {"cursor": null, "cancelled": false}}),
    )
    .unwrap();
    let second_page = invoke(
        webview,
        "get_author_commit_ids",
        json!({
            "path": second_path,
            "request": {"author": {"name": "Shared Author", "email": "shared@example.test"}, "cursor": null}
        }),
    )
    .unwrap();
    assert_eq!(second_catalog["authors"][0]["commits"], 2);
    assert_eq!(second_page["commit_ids"].as_array().unwrap().len(), 2);
    assert!(second_page["commit_ids"]
        .as_array()
        .unwrap()
        .contains(&json!(second_commit_id.to_string())));

    let first_catalog = invoke(
        webview,
        "get_author_catalog_chunk",
        json!({"path": first_path, "request": {"cursor": null, "cancelled": false}}),
    )
    .unwrap();
    let first_page = invoke(
        webview,
        "get_author_commit_ids",
        json!({
            "path": first_path,
            "request": {"author": {"name": "Shared Author", "email": "shared@example.test"}, "cursor": null}
        }),
    )
    .unwrap();
    assert_eq!(first_catalog["authors"][0]["commits"], 1);
    assert_ne!(
        first_catalog["authors"][0]["commits"],
        second_catalog["authors"][0]["commits"]
    );
    assert_eq!(first_page["commit_ids"].as_array().unwrap().len(), 1);
    assert_eq!(first_page["commit_ids"][0], first_commit_id.to_string());
    assert_ne!(first_commit_id, second_commit_id);
}

#[test]
fn author_commit_cursor_is_stale_across_repositories_with_different_roots() {
    let first_dir = tempfile::tempdir().unwrap();
    let second_dir = tempfile::tempdir().unwrap();
    let first_repo = git2::Repository::init(first_dir.path()).unwrap();
    let second_repo = git2::Repository::init(second_dir.path()).unwrap();
    let identity = git2::Signature::now("Paged Author", "paged@example.test").unwrap();
    let tree_id = first_repo.treebuilder(None).unwrap().write().unwrap();
    let tree = first_repo.find_tree(tree_id).unwrap();
    let mut parent = None;
    for number in 0..501 {
        let parents = parent
            .as_ref()
            .map(|id| vec![first_repo.find_commit(*id).unwrap()])
            .unwrap_or_default();
        let parent_refs = parents.iter().collect::<Vec<_>>();
        parent = Some(
            first_repo
                .commit(
                    Some("HEAD"),
                    &identity,
                    &identity,
                    &format!("commit {number}"),
                    &tree,
                    &parent_refs,
                )
                .unwrap(),
        );
    }
    let other_tree_id = second_repo.treebuilder(None).unwrap().write().unwrap();
    let other_tree = second_repo.find_tree(other_tree_id).unwrap();
    second_repo
        .commit(
            Some("HEAD"),
            &identity,
            &identity,
            "different history root",
            &other_tree,
            &[],
        )
        .unwrap();

    let webview = test_webview();
    let first_path = first_dir.path().to_str().unwrap();
    let second_path = second_dir.path().to_str().unwrap();
    invoke(&webview, "open_repository", json!({"path": first_path})).unwrap();
    invoke(&webview, "open_repository", json!({"path": second_path})).unwrap();
    let author = json!({"name": "Paged Author", "email": "paged@example.test"});
    let second_page_without_cursor = invoke(
        &webview,
        "get_author_commit_ids",
        json!({"path": second_path, "request": {"author": author.clone(), "cursor": null}}),
    )
    .unwrap();
    assert_eq!(
        second_page_without_cursor["commit_ids"]
            .as_array()
            .unwrap()
            .len(),
        1
    );
    assert!(second_page_without_cursor["next_cursor"].is_null());

    let first_page = invoke(
        &webview,
        "get_author_commit_ids",
        json!({"path": first_path, "request": {"author": author.clone(), "cursor": null}}),
    )
    .unwrap();
    assert_eq!(first_page["commit_ids"].as_array().unwrap().len(), 500);
    let cursor = first_page["next_cursor"].as_str().unwrap();
    let continuation = invoke(
        &webview,
        "get_author_commit_ids",
        json!({"path": first_path, "request": {"author": author.clone(), "cursor": cursor}}),
    )
    .unwrap();
    assert_eq!(continuation["commit_ids"].as_array().unwrap().len(), 1);
    assert!(continuation["next_cursor"].is_null());

    let stale = invoke(
        &webview,
        "get_author_commit_ids",
        json!({"path": second_path, "request": {"author": author, "cursor": cursor}}),
    )
    .unwrap_err();
    assert_eq!(stale["kind"], "StaleCursor");
}

#[test]
fn file_history_is_authorized_before_it_reads_anything() {
    let dir = tempfile::tempdir().unwrap();
    let repo = git2::Repository::init(dir.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    std::fs::write(dir.path().join("f.txt"), "hello\n").unwrap();
    let mut index = repo.index().unwrap();
    index.add_path(std::path::Path::new("f.txt")).unwrap();
    let tree = repo.find_tree(index.write_tree().unwrap()).unwrap();
    let id = repo
        .commit(Some("HEAD"), &signature, &signature, "initial", &tree, &[])
        .unwrap();
    let webview = test_webview();
    let path = dir.path().to_str().unwrap();
    let request = json!({
        "path": path,
        "request": {
            "path": "f.txt",
            "start": id.to_string(),
            "limit": 10,
            "cursor": null,
            "focus_commit": null
        }
    });
    let denied = invoke(&webview, "get_file_history", request.clone()).unwrap_err();
    assert_eq!(denied["kind"], "InvalidRepository");
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let page = invoke(&webview, "get_file_history", request).unwrap();
    assert_eq!(page["rows"][0]["commit"]["id"], id.to_string());
    assert_eq!(page["rows"][0]["path_at_commit"], "f.txt");
    assert_eq!(page["limits"]["max_renames"], 32);
}

#[test]
fn image_commands_require_authorization_and_commit_reads_return_bounded_metadata() {
    let dir = tempfile::tempdir().unwrap();
    let repo = git2::Repository::init(dir.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let mut image = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR".to_vec();
    image.extend_from_slice(&3_u32.to_be_bytes());
    image.extend_from_slice(&4_u32.to_be_bytes());
    let blob = repo.blob(&image).unwrap();
    let mut builder = repo.treebuilder(None).unwrap();
    builder.insert("logo.png", blob, 0o100_644).unwrap();
    let tree = repo.find_tree(builder.write().unwrap()).unwrap();
    let commit = repo
        .commit(Some("HEAD"), &signature, &signature, "image", &tree, &[])
        .unwrap();
    let path = dir.path().to_str().unwrap();
    let webview = test_webview();
    let request = json!({
        "path": path,
        "request": {
            "commit_id": commit.to_string(),
            "path": "logo.png",
            "previous_path": null,
            "version": "saved",
            "expand": false
        }
    });
    let denied = invoke(&webview, "get_commit_image", request.clone()).unwrap_err();
    assert_eq!(denied["kind"], "InvalidRepository");
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let result = invoke(&webview, "get_commit_image", request).unwrap();
    assert_eq!(result["kind"], "image");
    assert_eq!(result["image"]["format"], "png");
    assert_eq!(result["image"]["width"], 3);
    assert_eq!(result["image"]["height"], 4);
}

#[test]
#[allow(clippy::print_stdout)] // The measurement is retained in the test log for v0.8 verification.
fn expanded_commit_image_round_trips_the_32_mib_payload_over_ipc() {
    use std::time::Instant;

    const IMAGE_BYTES: usize = 32 * 1024 * 1024;
    let dir = tempfile::tempdir().unwrap();
    let repo = git2::Repository::init(dir.path()).unwrap();
    let signature = git2::Signature::now("Test", "test@example.com").unwrap();
    let mut image = vec![0_u8; IMAGE_BYTES];
    image[..8].copy_from_slice(b"\x89PNG\r\n\x1a\n");
    image[12..16].copy_from_slice(b"IHDR");
    image[16..20].copy_from_slice(&1_u32.to_be_bytes());
    image[20..24].copy_from_slice(&1_u32.to_be_bytes());
    let blob = repo.blob(&image).unwrap();
    let mut builder = repo.treebuilder(None).unwrap();
    builder.insert("large.png", blob, 0o100_644).unwrap();
    let tree = repo.find_tree(builder.write().unwrap()).unwrap();
    let commit = repo
        .commit(
            Some("HEAD"),
            &signature,
            &signature,
            "large image",
            &tree,
            &[],
        )
        .unwrap();
    let webview = test_webview();
    let path = dir.path().to_str().unwrap();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let request = json!({
        "path": path,
        "request": {
            "commit_id": commit.to_string(),
            "path": "large.png",
            "previous_path": null,
            "version": "saved",
            "expand": true
        }
    });

    let started = Instant::now();
    let result = invoke(&webview, "get_commit_image", request).unwrap();
    let serialized = serde_json::to_vec(&result).unwrap();
    let elapsed = started.elapsed();
    let data = result["image"]["data"].as_str().unwrap();
    let expected_base64_bytes = IMAGE_BYTES.div_ceil(3) * 4;
    assert_eq!(result["kind"], "image");
    assert_eq!(data.len(), expected_base64_bytes);
    println!(
        "32 MiB image IPC: {} base64 bytes, {} JSON bytes, {elapsed:?}",
        data.len(),
        serialized.len(),
    );
}

#[test]
fn command_failures_are_structured_and_invalid_limits_are_rejected() {
    let dir = tempfile::tempdir().unwrap();
    let webview = test_webview();
    let path = dir.path().to_str().unwrap();
    for command in [
        "open_repository",
        "get_repository_refs",
        "get_repository_refs",
    ] {
        let response = invoke(&webview, command, json!({"path": path})).unwrap_err();
        assert_eq!(response["kind"], "InvalidRepository");
        assert!(response["message"].is_string());
    }
    git2::Repository::init(dir.path()).unwrap();
    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    let response = invoke(
        &webview,
        "get_commits",
        json!({"path": path, "request": {"limit": 501, "cursor": null, "roots": null}}),
    )
    .unwrap_err();
    assert_eq!(response["kind"], "InvalidInput");
}

#[test]
fn git_commands_require_a_repository_to_be_opened_first() {
    let dir = tempfile::tempdir().unwrap();
    git2::Repository::init(dir.path()).unwrap();
    let webview = test_webview();
    let path = dir.path().to_str().unwrap();

    let denied = invoke(&webview, "get_repository_refs", json!({"path": path})).unwrap_err();
    assert_eq!(denied["kind"], "InvalidRepository");
    assert!(denied["message"]
        .as_str()
        .unwrap()
        .contains("has not been opened"));

    let denied_commit = invoke(
        &webview,
        "get_commit",
        json!({"path": path, "commitId": "a".repeat(40)}),
    )
    .unwrap_err();
    assert_eq!(denied_commit["kind"], "InvalidRepository");

    invoke(&webview, "open_repository", json!({"path": path})).unwrap();
    assert_eq!(
        invoke(&webview, "get_repository_refs", json!({"path": path})).unwrap()["branches"],
        json!([])
    );
}

#[test]
fn independent_requests_do_not_change_each_others_repository() {
    let first = tempfile::tempdir().unwrap();
    let second = tempfile::tempdir().unwrap();
    git2::Repository::init(first.path()).unwrap();
    git2::Repository::init(second.path()).unwrap();
    let webview = test_webview();
    invoke(
        &webview,
        "open_repository",
        json!({"path": first.path().to_str().unwrap()}),
    )
    .unwrap();
    invoke(
        &webview,
        "open_repository",
        json!({"path": second.path().to_str().unwrap()}),
    )
    .unwrap();
    std::fs::remove_dir_all(first.path().join(".git")).unwrap();
    assert!(invoke(
        &webview,
        "get_repository_refs",
        json!({"path": first.path().to_str().unwrap()})
    )
    .is_err());
    assert_eq!(
        invoke(
            &webview,
            "get_repository_refs",
            json!({"path": second.path().to_str().unwrap()})
        )
        .unwrap()["branches"],
        json!([])
    );
}

#[test]
fn stash_reads_are_authorized_and_round_trip_saved_content_through_real_ipc() {
    let directory = tempfile::tempdir().unwrap();
    let repo = git2::Repository::init(directory.path()).unwrap();
    repo.config()
        .unwrap()
        .set_str("user.name", "Fixture")
        .unwrap();
    repo.config()
        .unwrap()
        .set_str("user.email", "fixture@example.invalid")
        .unwrap();
    let signature = git2::Signature::now("Fixture", "fixture@example.invalid").unwrap();
    let commit = |reference: &str, body: &[u8], parents: &[git2::Oid]| {
        let blob = repo.blob(body).unwrap();
        let mut builder = repo.treebuilder(None).unwrap();
        builder.insert("file.txt", blob, 0o100_644).unwrap();
        let tree = repo.find_tree(builder.write().unwrap()).unwrap();
        let parents = parents
            .iter()
            .map(|id| repo.find_commit(*id).unwrap())
            .collect::<Vec<_>>();
        repo.commit(
            Some(reference),
            &signature,
            &signature,
            "fixture",
            &tree,
            &parents.iter().collect::<Vec<_>>(),
        )
        .unwrap()
    };
    let base = commit("HEAD", b"base", &[]);
    let index = commit("refs/heads/index", b"prepared", &[base]);
    let stash = commit("refs/heads/saved", b"saved", &[base, index]);
    repo.reference_ensure_log("refs/stash").unwrap();
    repo.reference("refs/stash", stash, true, "On main: fixture")
        .unwrap();
    let path = directory.path().to_str().unwrap();
    let webview = test_webview();
    let selection =
        json!({"stash_id": stash.to_string(), "mode": "all", "file_key": "placeholder"});
    let requests = [
        (
            "get_stashes",
            json!({"path":path,"request":{"limit":null,"cursor":null,"search":null,"selected_stash_id":stash.to_string()}}),
        ),
        (
            "get_stash_files",
            json!({"path":path,"request":{"stash_id":stash.to_string(),"mode":"all","limit":null,"cursor":null}}),
        ),
        (
            "get_stash_file_diff",
            json!({"path":path,"request":{"file":selection,"expand":false}}),
        ),
        (
            "get_stash_file_content",
            json!({"path":path,"request":{"file":selection,"side":"saved","expand":false}}),
        ),
        ("get_stash_fingerprint", json!({"path":path})),
    ];
    for (command, request) in &requests {
        assert_eq!(
            invoke(&webview, command, request.clone()).unwrap_err()["kind"],
            "InvalidRepository"
        );
    }
    invoke(&webview, "open_repository", json!({"path":path})).unwrap();
    let listed = invoke(&webview, "get_stashes", requests[0].1.clone()).unwrap();
    assert_eq!(listed["selected_entry"]["stash_id"], stash.to_string());
    let files = invoke(&webview, "get_stash_files", requests[1].1.clone()).unwrap();
    assert_eq!(files["files"][0]["file"]["path"], "file.txt");
    let file =
        json!({"stash_id":stash.to_string(),"mode":"all","file_key":files["files"][0]["key"]});
    let saved_diff = invoke(
        &webview,
        "get_stash_file_diff",
        json!({"path":path,"request":{"file":file,"expand":false}}),
    )
    .unwrap();
    assert!(saved_diff["patch"].as_str().unwrap().contains("+saved"));
    let content = invoke(
        &webview,
        "get_stash_file_content",
        json!({"path":path,"request":{"file":file,"side":"saved","expand":false}}),
    )
    .unwrap();
    assert_eq!(content["outcome"]["kind"], "available");
    assert_eq!(content["outcome"]["content"]["text"], "saved");
    assert!(
        invoke(&webview, "get_stash_fingerprint", requests[4].1.clone()).unwrap()["revision"]
            .is_string()
    );
}
