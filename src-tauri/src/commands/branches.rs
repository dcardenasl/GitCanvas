//! Authorized local branch writes: create, rename, delete and undo a delete.
//!
//! Every command goes through the write gate and the repository write lock.
//! The protections live in the domain crate; this layer carries the request
//! across.

use gitcanvas_core::{
    branches::{
        self, BranchDeletionPreview, CreateBranchOutcome, CreateBranchRequest, DeleteBranchOutcome,
        DeleteBranchRequest, UndoDeleteBranchOutcome,
    },
    error::AppError,
    recovery::RecoveryStore,
    write_lock::with_repository_write_lock,
};

use super::{
    releases::ReleaseDataRoot,
    repo_access::{with_repo, AllowedRepos},
    runtime::{read, write},
};

fn store(root: &ReleaseDataRoot) -> RecoveryStore {
    RecoveryStore::new(crate::data_dir::recovery_dir(&root.0))
}

/// Creates a local branch at HEAD or at a selected commit.
#[tauri::command]
#[specta::specta]
pub async fn create_branch(
    path: String,
    request: CreateBranchRequest,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<CreateBranchOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("create_branch", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || branches::create_branch(active, &request))
        })
    })
    .await
}

/// Renames a local branch, keeping its upstream configuration.
#[tauri::command]
#[specta::specta]
pub async fn rename_branch(
    path: String,
    from: String,
    to: String,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<String, AppError> {
    let allowed = allowed.inner().clone();
    write("rename_branch", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || branches::rename_branch(active, &from, &to))
        })
    })
    .await
}

/// Reports what deleting a branch would lose, without writing anything.
#[tauri::command]
#[specta::specta]
pub async fn preview_branch_deletion(
    path: String,
    name: String,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<BranchDeletionPreview, AppError> {
    let allowed = allowed.inner().clone();
    read("preview_branch_deletion", move || {
        with_repo(&allowed, &path, |active| {
            branches::preview_branch_deletion(active, &name)
        })
    })
    .await
}

/// Deletes a local branch after recording its tip for recovery.
#[tauri::command]
#[specta::specta]
pub async fn delete_branch(
    path: String,
    request: DeleteBranchRequest,
    allowed: tauri::State<'_, AllowedRepos>,
    data_root: tauri::State<'_, ReleaseDataRoot>,
) -> Result<DeleteBranchOutcome, AppError> {
    let allowed = allowed.inner().clone();
    let store = store(&data_root);
    write("delete_branch", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || branches::delete_branch(active, &store, &request))
        })
    })
    .await
}

/// Recreates a deleted branch at the tip it had.
#[tauri::command]
#[specta::specta]
pub async fn undo_delete_branch(
    path: String,
    recovery_id: String,
    allowed: tauri::State<'_, AllowedRepos>,
    data_root: tauri::State<'_, ReleaseDataRoot>,
) -> Result<UndoDeleteBranchOutcome, AppError> {
    let allowed = allowed.inner().clone();
    let store = store(&data_root);
    write("undo_delete_branch", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || {
                branches::undo_delete_branch(active, &store, &recovery_id)
            })
        })
    })
    .await
}
