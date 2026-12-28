//! Provider-specific personal access token commands.
//!
//! Tokens are accepted and stored inside the core credential boundary. IPC only
//! reports whether one exists and never returns a secret.

use gitcanvas_core::{error::AppError, provider::credentials};

use super::runtime::{credential_read, write};

/// Stores a GitLab token in the GitLab keychain entry.
#[tauri::command]
#[specta::specta]
pub async fn store_gitlab_token(token: String) -> Result<(), AppError> {
    write("store_gitlab_token", move || {
        credentials::store_gitlab_token(&token)
    })
    .await
}

/// Reports whether a GitLab token exists without revealing it.
#[tauri::command]
#[specta::specta]
pub async fn has_gitlab_token() -> Result<bool, AppError> {
    credential_read("has_gitlab_token", credentials::has_gitlab_token).await
}

/// Removes the GitLab token without affecting the GitHub keychain entry.
#[tauri::command]
#[specta::specta]
pub async fn forget_gitlab_token() -> Result<(), AppError> {
    write("forget_gitlab_token", credentials::delete_gitlab_token).await
}
