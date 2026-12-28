//! GitHub commands.
//!
//! The token is written here and never read back out: `store_token` takes one,
//! `has_token` reports whether one exists, and nothing returns it. Everything
//! that needs the secret uses it inside `gitcanvas_core`.

use gitcanvas_core::{
    error::AppError,
    github::{
        api::{GitHubAccount, GitHubClient, GitHubRepositoryList},
        cache, clone, credentials,
    },
    repository::ActiveRepo,
};
use serde::{Deserialize, Serialize};
use specta::Type;
use std::{path::PathBuf, sync::Arc};

use super::{
    open_repos::OpenRepos,
    repo_access::AllowedRepos,
    runtime::{credential_read, write},
};

/// Progress for an in-flight clone, emitted as it advances.
#[derive(Debug, Clone, Serialize, Deserialize, Type, tauri_specta::Event)]
pub struct CloneProgressEvent {
    pub full_name: String,
    pub received_objects: u32,
    pub total_objects: u32,
    pub received_bytes: String,
}

/// Where cached clones live: inside the application's own data directory, never
/// in a folder the user manages. Resolved once at startup and injected, so the
/// commands stay free of `AppHandle` and therefore of the runtime type.
pub struct CacheRoot(pub PathBuf);

/// Publishes clone progress to the interface.
///
/// A boxed callback rather than an `AppHandle`, so this layer does not need to
/// know how events are delivered — and so every command here stays generic-free
/// and can be collected by the typed builder.
#[derive(Clone)]
pub struct ProgressEmitter(pub Arc<dyn Fn(CloneProgressEvent) + Send + Sync>);

/// Per-application backend for the three existing credential commands. Private
/// Rust state, never part of an IPC payload.
pub struct CredentialService(pub Arc<dyn CredentialOperations>);

/// What the credential commands need. Deliberately offers no way to read a token.
pub trait CredentialOperations: Send + Sync {
    /// Verifies and stores an already normalized token.
    fn store(&self, token: &str) -> Result<GitHubAccount, AppError>;
    /// Reports whether a token is stored.
    fn has(&self) -> Result<bool, AppError>;
    /// Removes the stored token.
    fn forget(&self) -> Result<(), AppError>;
}

struct KeyringCredentialOperations;

impl CredentialOperations for KeyringCredentialOperations {
    fn store(&self, token: &str) -> Result<GitHubAccount, AppError> {
        // Verified before it is stored, so a token that cannot work never
        // becomes the reason a later clone fails for no visible reason.
        let account = GitHubClient::new(token.to_owned()).verify()?;
        credentials::store_token(token)?;
        Ok(account)
    }
    fn has(&self) -> Result<bool, AppError> {
        credentials::has_token()
    }
    fn forget(&self) -> Result<(), AppError> {
        credentials::delete_token()
    }
}

impl Default for CredentialService {
    fn default() -> Self {
        Self(Arc::new(KeyringCredentialOperations))
    }
}

/// Stores a personal access token in the OS keychain.
#[tauri::command]
#[specta::specta]
pub async fn store_github_token(
    token: String,
    service: tauri::State<'_, crate::commands::github::CredentialService>,
) -> Result<GitHubAccount, AppError> {
    let service = Arc::clone(&service.0);
    write("store_github_token", move || {
        let token = credentials::normalize_token(&token)?.to_owned();
        service.store(&token)
    })
    .await
}

/// Reports whether a token is stored, without revealing it.
#[tauri::command]
#[specta::specta]
pub async fn has_github_token(
    service: tauri::State<'_, crate::commands::github::CredentialService>,
) -> Result<bool, AppError> {
    let service = Arc::clone(&service.0);
    credential_read("has_github_token", move || service.has()).await
}

/// Removes the stored token.
#[tauri::command]
#[specta::specta]
pub async fn forget_github_token(
    service: tauri::State<'_, crate::commands::github::CredentialService>,
) -> Result<(), AppError> {
    let service = Arc::clone(&service.0);
    write("forget_github_token", move || service.forget()).await
}

/// Lists the repositories the stored token can reach.
#[tauri::command]
#[specta::specta]
pub async fn list_github_repositories() -> Result<GitHubRepositoryList, AppError> {
    credential_read("list_github_repositories", || {
        GitHubClient::from_stored_token()?.list_repositories()
    })
    .await
}

/// Clones a repository into the application cache, emitting progress as it goes.
///
/// Afterwards the cache is trimmed to its budget, never evicting the new clone
/// or any clone an open tab is using.
#[tauri::command]
#[specta::specta]
pub async fn clone_github_repository(
    full_name: String,
    allowed: tauri::State<'_, AllowedRepos>,
    open: tauri::State<'_, OpenRepos>,
    root: tauri::State<'_, CacheRoot>,
    emitter: tauri::State<'_, ProgressEmitter>,
) -> Result<clone::ClonedRepository, AppError> {
    let destination = root.0.clone();
    let publish = Arc::clone(&emitter.0);
    let allowed = allowed.inner().clone();
    let open = open.inner().clone();
    // Validated before any work starts, so a malformed name fails here rather
    // than after the transfer.
    let entry = clone::cache_entry_name(&full_name)?;

    let cloning_open = open.clone();
    let cloned = write("clone_github_repository", move || {
        let cloned = clone::clone_repository(
            &full_name,
            &destination,
            |progress| {
                publish(CloneProgressEvent {
                    full_name: full_name.clone(),
                    received_objects: progress.received_objects,
                    total_objects: progress.total_objects,
                    received_bytes: progress.received_bytes.to_string(),
                });
            },
            // An entry is replaced only if no open tab uses it, and decided and
            // deleted as one step, so a tab cannot open it in between.
            &|entry, removal| cloning_open.remove_unless_open(&destination, entry, removal),
        )?;
        allowed.allow(&ActiveRepo::validate(&cloned.path)?)?;
        Ok(cloned)
    })
    .await?;

    // Keep the new clone, and delete no other that an open tab uses. Each
    // deletion asks the open set at the moment it happens, so a tab opened while
    // the transfer was in flight is protected too. A retention failure must not
    // turn a completed clone into an apparent clone failure.
    let destination = root.0.clone();
    write("enforce_cache_retention", move || {
        cache::enforce_retention(&destination, &[entry], &|name, removal| {
            open.remove_unless_open(&destination, name, removal)
        })
    })
    .await
    .unwrap_or_else(|error| {
        tracing::warn!(%error, "could not enforce clone cache retention");
        Vec::new()
    });

    Ok(cloned)
}
