//! Authorized local stash writes.
//!
//! Every command goes through the write gate and the repository write lock, so
//! two writes on one repository never overlap. The guards live in the domain
//! crate; this layer carries the request across. The recovery records live
//! under the application data directory, resolved once at startup.

use gitcanvas_core::{
    error::AppError,
    recovery::RecoveryStore,
    stash_write::{
        self, ApplyStashOutcome, ApplyStashRequest, BranchFromStashOutcome, BranchFromStashRequest,
        DropStashOutcome, DropStashRequest, PopStashOutcome, SaveAndSwitchOutcome,
        SaveAndSwitchRequest, SaveStashOutcome, SaveStashRequest, UndoDropOutcome,
    },
    write_lock::with_repository_write_lock,
};

use super::{
    releases::ReleaseDataRoot,
    repo_access::{with_repo, AllowedRepos},
    runtime::write,
};

fn store(root: &ReleaseDataRoot) -> RecoveryStore {
    RecoveryStore::new(crate::data_dir::recovery_dir(&root.0))
}

/// Saves the local changes as a stash.
#[tauri::command]
#[specta::specta]
pub async fn save_stash(
    path: String,
    request: SaveStashRequest,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<SaveStashOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("save_stash", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || stash_write::save_stash(active, &request))
        })
    })
    .await
}

/// Applies a stash after simulating the merge, keeping it in the list.
#[tauri::command]
#[specta::specta]
pub async fn apply_stash(
    path: String,
    request: ApplyStashRequest,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<ApplyStashOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("apply_stash", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || stash_write::apply_stash(active, &request))
        })
    })
    .await
}

/// Applies a stash and removes it once the apply is verified.
#[tauri::command]
#[specta::specta]
pub async fn pop_stash(
    path: String,
    request: ApplyStashRequest,
    allowed: tauri::State<'_, AllowedRepos>,
    data_root: tauri::State<'_, ReleaseDataRoot>,
) -> Result<PopStashOutcome, AppError> {
    let allowed = allowed.inner().clone();
    let store = store(&data_root);
    write("pop_stash", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || stash_write::pop_stash(active, &store, &request))
        })
    })
    .await
}

/// Drops a stash after recording it for recovery.
#[tauri::command]
#[specta::specta]
pub async fn drop_stash(
    path: String,
    request: DropStashRequest,
    allowed: tauri::State<'_, AllowedRepos>,
    data_root: tauri::State<'_, ReleaseDataRoot>,
) -> Result<DropStashOutcome, AppError> {
    let allowed = allowed.inner().clone();
    let store = store(&data_root);
    write("drop_stash", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || stash_write::drop_stash(active, &store, &request))
        })
    })
    .await
}

/// Puts a dropped stash back as the newest entry of the list.
#[tauri::command]
#[specta::specta]
pub async fn undo_drop_stash(
    path: String,
    recovery_id: String,
    allowed: tauri::State<'_, AllowedRepos>,
    data_root: tauri::State<'_, ReleaseDataRoot>,
) -> Result<UndoDropOutcome, AppError> {
    let allowed = allowed.inner().clone();
    let store = store(&data_root);
    write("undo_drop_stash", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || {
                stash_write::undo_drop_stash(active, &store, &recovery_id)
            })
        })
    })
    .await
}

/// Creates a branch at the stash's base commit and applies the stash there.
#[tauri::command]
#[specta::specta]
pub async fn branch_from_stash(
    path: String,
    request: BranchFromStashRequest,
    allowed: tauri::State<'_, AllowedRepos>,
    data_root: tauri::State<'_, ReleaseDataRoot>,
) -> Result<BranchFromStashOutcome, AppError> {
    let allowed = allowed.inner().clone();
    let store = store(&data_root);
    write("branch_from_stash", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || {
                stash_write::branch_from_stash(active, &store, &request)
            })
        })
    })
    .await
}

/// Saves the local changes as a stash and switches branch, never reapplying.
#[tauri::command]
#[specta::specta]
pub async fn save_and_switch(
    path: String,
    request: SaveAndSwitchRequest,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<SaveAndSwitchOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("save_and_switch", move || {
        with_repo(&allowed, &path, |active| {
            with_repository_write_lock(active, || stash_write::save_and_switch(active, &request))
        })
    })
    .await
}
