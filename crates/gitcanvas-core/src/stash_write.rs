//! Local stash writes: save, apply, drop, undo a drop and branch from a stash.
//!
//! Everything uses libgit2 only (EL-D2). Nothing is written when there is
//! nothing to save, when the repository has no commits, or when an apply is
//! refused: applying first simulates the merge in memory (EL-D9) and only then
//! touches the disk.

use std::{
    collections::BTreeSet,
    fs,
    path::{Path, PathBuf},
};

use git2::{
    build::CheckoutBuilder, Branch, BranchType, Delta, DiffOptions, Index, IndexEntry, IndexTime,
    MergeOptions, Oid, Repository, Signature, StashFlags, Tree,
};
use serde::{Deserialize, Serialize};
use specta::Type;

use crate::{
    actions::{checkout_branch, CheckoutOutcome},
    branches::{create_branch, CreateBranchOutcome, CreateBranchRequest},
    error::AppError,
    recovery::{RecoveryKind, RecoveryStore},
    repository::ActiveRepo,
    worktrees::get_repository_worktrees,
};

/// A request to save the working changes as a stash.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct SaveStashRequest {
    /// Message for the stash; blank means "use the current branch name".
    pub message: String,
    /// Whether untracked files are saved too. Ignored files never are.
    pub include_untracked: bool,
}

/// The outcome of saving a stash.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum SaveStashOutcome {
    /// The stash was created and the working tree is clean again.
    Saved {
        /// Full id of the new stash commit.
        id: String,
        /// Message recorded for the stash.
        message: String,
    },
    /// There was nothing to save; nothing was written.
    NothingToStash,
}

fn current_branch_name(repo: &Repository) -> Result<String, AppError> {
    let head = repo
        .head()
        .map_err(|_| AppError::InvalidInput("The repository has no commits to stash on".into()))?;
    head.peel_to_commit()
        .map_err(|_| AppError::InvalidInput("The repository has no commits to stash on".into()))?;
    Ok(if head.is_branch() {
        head.shorthand().unwrap_or("HEAD").to_owned()
    } else {
        "HEAD (detached)".to_owned()
    })
}

fn stasher(repo: &Repository) -> Result<Signature<'static>, AppError> {
    match repo.signature() {
        Ok(signature) => Ok(signature.to_owned()),
        Err(_) => Ok(Signature::now("GitCanvas", "gitcanvas@localhost")?),
    }
}

/// Saves the tracked changes, and optionally the untracked files, as a stash.
///
/// A blank message becomes the current branch name. Ignored files are never
/// included.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] when the repository has no commits, and
/// other [`AppError`]s when the repository cannot be read or written. Nothing
/// is written on rejection.
pub fn save_stash(
    active: &ActiveRepo,
    request: &SaveStashRequest,
) -> Result<SaveStashOutcome, AppError> {
    let mut repo = active.open()?;
    let branch = current_branch_name(&repo)?;
    let message = if request.message.trim().is_empty() {
        branch
    } else {
        request.message.trim().to_owned()
    };
    let signature = stasher(&repo)?;
    let flags = if request.include_untracked {
        StashFlags::INCLUDE_UNTRACKED
    } else {
        StashFlags::DEFAULT
    };
    match repo.stash_save2(&signature, Some(&message), Some(flags)) {
        Ok(id) => Ok(SaveStashOutcome::Saved {
            id: id.to_string(),
            message,
        }),
        Err(error) if error.code() == git2::ErrorCode::NotFound => {
            Ok(SaveStashOutcome::NothingToStash)
        }
        Err(error) => Err(error.into()),
    }
}

/// A request to apply the stash at one position of the stash list.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct ApplyStashRequest {
    /// Position of the stash in the list the user saw (0 is the newest).
    pub index: u32,
    /// Full id of the stash commit the user saw at that position.
    pub id: String,
}

/// Why an apply was refused. Every refusal leaves the tree and index untouched.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub enum ApplyRefusal {
    /// The stash and the current commit changed the same content differently.
    ContentConflict,
    /// Uncommitted local changes touch files the stash would overwrite.
    LocalChanges,
    /// Untracked files or folders are in the way of files the stash restores.
    UntrackedCollision,
    /// The staged part of the stash cannot be rebuilt in the current index.
    IndexNotRestorable,
}

/// The outcome of applying a stash.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum ApplyStashOutcome {
    /// The changes were applied; the stash is still in the list.
    Applied {
        /// Full id of the stash that was applied.
        id: String,
    },
    /// The stash at that position is no longer the one the user saw.
    Changed,
    /// Nothing was written; these paths are the reason.
    Refused {
        /// Why the apply was refused.
        reason: ApplyRefusal,
        /// Repository-relative paths involved, sorted.
        paths: Vec<String>,
    },
}

fn path_string(bytes: &[u8]) -> String {
    String::from_utf8_lossy(bytes).into_owned()
}

fn delta_paths(diff: &git2::Diff<'_>, into: &mut BTreeSet<String>) {
    for delta in diff.deltas() {
        for file in [delta.old_file(), delta.new_file()] {
            if let Some(path) = file.path() {
                into.insert(path.to_string_lossy().replace('\\', "/"));
            }
        }
    }
}

fn entry_at(tree: &Tree<'_>, path: &str) -> Option<(Oid, i32)> {
    tree.get_path(Path::new(path))
        .ok()
        .map(|entry| (entry.id(), entry.filemode()))
}

fn conflict_paths(index: &Index) -> Result<Vec<String>, AppError> {
    let mut paths = BTreeSet::new();
    for conflict in index.conflicts()? {
        let conflict = conflict?;
        for entry in [&conflict.our, &conflict.their, &conflict.ancestor]
            .into_iter()
            .flatten()
        {
            paths.insert(path_string(&entry.path));
        }
    }
    Ok(paths.into_iter().collect())
}

fn blocks_path(root: &Path, relative: &str) -> bool {
    let mut current = root.to_path_buf();
    let mut parts = relative.split('/').peekable();
    while let Some(part) = parts.next() {
        current.push(part);
        match fs::symlink_metadata(&current) {
            Err(_) => return false,
            Ok(meta) => {
                if parts.peek().is_none() || !meta.is_dir() {
                    return true;
                }
            }
        }
    }
    false
}

fn refused(reason: ApplyRefusal, paths: impl IntoIterator<Item = String>) -> ApplyStashOutcome {
    ApplyStashOutcome::Refused {
        reason,
        paths: paths
            .into_iter()
            .collect::<BTreeSet<_>>()
            .into_iter()
            .collect(),
    }
}

fn zero_entry(path: &str, id: Oid, mode: u32) -> IndexEntry {
    IndexEntry {
        ctime: IndexTime::new(0, 0),
        mtime: IndexTime::new(0, 0),
        dev: 0,
        ino: 0,
        mode,
        uid: 0,
        gid: 0,
        file_size: 0,
        id,
        flags: u16::try_from(path.len().min(0xFFF)).unwrap_or(0xFFF),
        flags_extended: 0,
        path: path.as_bytes().to_vec(),
    }
}

fn stash_id_at(repo: &mut Repository, position: usize) -> Result<Option<Oid>, AppError> {
    let mut found = None;
    let mut seen = 0usize;
    repo.stash_foreach(|_, _, oid| {
        if seen == position {
            found = Some(*oid);
            return false;
        }
        seen = seen.saturating_add(1);
        true
    })
    .or_else(|error| {
        // Stopping the walk early is reported as a user error by libgit2.
        if found.is_some() {
            Ok(())
        } else {
            Err(error)
        }
    })?;
    Ok(found)
}

/// Applies a stash onto the active worktree, keeping the stash in the list.
///
/// The merge is simulated in memory first (base of the stash, stash tree and
/// the tree currently on disk). Only when there are no content conflicts, no
/// local changes on the files the stash touches, no untracked collisions and
/// the staged part can be rebuilt does anything reach the disk. What was staged
/// comes back staged; the rest comes back unstaged.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for a malformed request or stash,
/// [`AppError::Conflict`] while a merge is unresolved, and other
/// [`AppError`]s when the repository cannot be read or written. Nothing is
/// written on a refusal.
pub fn apply_stash(
    active: &ActiveRepo,
    request: &ApplyStashRequest,
) -> Result<ApplyStashOutcome, AppError> {
    apply_checked(active, request, &mut None)
}

/// Fails with [`AppError::RepositoryBusy`] while another process holds
/// `index.lock`. The lock is never removed: it may belong to a live process.
fn ensure_no_foreign_index_lock(repo: &Repository) -> Result<(), AppError> {
    if repo.path().join("index.lock").exists() {
        return Err(AppError::RepositoryBusy(
            "Another Git operation is in progress".into(),
        ));
    }
    Ok(())
}

#[allow(
    clippy::too_many_lines,
    reason = "one linear check-then-write sequence; splitting would hide the order that keeps refusals write-free"
)]
fn apply_checked(
    active: &ActiveRepo,
    request: &ApplyStashRequest,
    expected_tree: &mut Option<Oid>,
) -> Result<ApplyStashOutcome, AppError> {
    let mut repo = active.open()?;
    let expected = Oid::from_str(&request.id)
        .map_err(|_| AppError::InvalidInput("Invalid stash id".into()))?;
    if stash_id_at(&mut repo, request.index as usize)? != Some(expected) {
        return Ok(ApplyStashOutcome::Changed);
    }
    ensure_no_foreign_index_lock(&repo)?;
    let workdir: PathBuf = active.path().to_path_buf();

    let stash = repo.find_commit(expected)?;
    let (Ok(base), Ok(staged)) = (stash.parent(0), stash.parent(1)) else {
        return Err(AppError::InvalidInput("The stash is malformed".into()));
    };
    let untracked_tree = stash.parent(2).ok().map(|commit| commit.tree());
    let untracked_tree = untracked_tree.transpose()?;
    let base_tree = base.tree()?;
    let stash_tree = stash.tree()?;
    let staged_tree = staged.tree()?;
    let head_tree = repo.head()?.peel_to_tree()?;

    let mut index = repo.index()?;
    if index.has_conflicts() {
        return Err(AppError::Conflict(
            "Resolve the merge in progress before applying a stash".into(),
        ));
    }
    let index_tree = repo.find_tree(index.write_tree_to(&repo)?)?;
    index.update_all(["*"], None)?;
    let disk_oid = index.write_tree_to(&repo);
    // Drop the in-memory refresh: nothing here may reach the index file.
    index.read(true)?;
    let disk_tree = repo.find_tree(disk_oid?)?;

    // Local changes on files the stash touches.
    let mut stash_paths = BTreeSet::new();
    let mut options = DiffOptions::new();
    delta_paths(
        &repo.diff_tree_to_tree(Some(&base_tree), Some(&stash_tree), Some(&mut options))?,
        &mut stash_paths,
    );
    delta_paths(
        &repo.diff_tree_to_tree(Some(&base_tree), Some(&staged_tree), None)?,
        &mut stash_paths,
    );
    let overlapping: Vec<String> = stash_paths
        .iter()
        .filter(|path| {
            let head = entry_at(&head_tree, path);
            entry_at(&disk_tree, path) != head || entry_at(&index_tree, path) != head
        })
        .cloned()
        .collect();
    if !overlapping.is_empty() {
        return Ok(refused(ApplyRefusal::LocalChanges, overlapping));
    }

    // Working tree simulation.
    let merge_options = MergeOptions::new();
    let mut merged = repo.merge_trees(&base_tree, &disk_tree, &stash_tree, Some(&merge_options))?;
    if merged.has_conflicts() {
        return Ok(refused(
            ApplyRefusal::ContentConflict,
            conflict_paths(&merged)?,
        ));
    }
    let result_tree = repo.find_tree(merged.write_tree_to(&repo)?)?;

    // Untracked collisions, for restored untracked files and for added ones.
    let mut untracked = Index::new()?;
    if let Some(tree) = &untracked_tree {
        untracked.read_tree(tree)?;
    }
    let untracked_entries: Vec<IndexEntry> = untracked.iter().collect();
    let to_disk = repo.diff_tree_to_tree(Some(&disk_tree), Some(&result_tree), None)?;
    let mut incoming: BTreeSet<String> = untracked_entries
        .iter()
        .map(|entry| path_string(&entry.path))
        .collect();
    for delta in to_disk.deltas() {
        if delta.status() == Delta::Added {
            if let Some(path) = delta.new_file().path() {
                incoming.insert(path.to_string_lossy().replace('\\', "/"));
            }
        }
    }
    let collisions: Vec<String> = incoming
        .into_iter()
        .filter(|path| blocks_path(&workdir, path))
        .collect();
    if !collisions.is_empty() {
        return Ok(refused(ApplyRefusal::UntrackedCollision, collisions));
    }

    // Staged part simulation (EL-D18).
    let mut merged_index =
        repo.merge_trees(&base_tree, &index_tree, &staged_tree, Some(&merge_options))?;
    if merged_index.has_conflicts() {
        return Ok(refused(
            ApplyRefusal::IndexNotRestorable,
            conflict_paths(&merged_index)?,
        ));
    }
    let new_index_tree = repo.find_tree(merged_index.write_tree_to(&repo)?)?;

    // Write phase: the working tree first, the index last.
    let mut files = Index::new()?;
    files.read_tree(&result_tree)?;
    for entry in untracked_entries {
        files.add(&entry)?;
    }
    *expected_tree = Some(files.write_tree_to(&repo)?);
    let mut written: Vec<String> = Vec::new();
    for delta in to_disk.deltas() {
        let Some(path) = delta.new_file().path().or_else(|| delta.old_file().path()) else {
            continue;
        };
        let relative = path.to_string_lossy().replace('\\', "/");
        if delta.status() == Delta::Deleted {
            match fs::remove_file(workdir.join(&relative)) {
                Ok(()) => {}
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
                Err(error) => return Err(error.into()),
            }
        } else {
            written.push(relative);
        }
    }
    written.extend(untracked.iter().map(|entry| path_string(&entry.path)));
    if !written.is_empty() {
        let mut checkout = CheckoutBuilder::new();
        checkout.force().update_index(false);
        for path in &written {
            checkout.path(path)?;
        }
        repo.checkout_index(Some(&mut files), Some(&mut checkout))?;
    }

    let to_index = repo.diff_tree_to_tree(Some(&index_tree), Some(&new_index_tree), None)?;
    let mut index = repo.index()?;
    index.read(true)?;
    for delta in to_index.deltas() {
        if delta.status() == Delta::Deleted {
            if let Some(path) = delta.old_file().path() {
                index.remove_path(path)?;
            }
        } else if let Some(path) = delta.new_file().path() {
            let mode = u32::try_from(i32::from(delta.new_file().mode())).unwrap_or(0o100_644);
            let entry = zero_entry(
                &path.to_string_lossy().replace('\\', "/"),
                delta.new_file().id(),
                mode,
            );
            index.add(&entry)?;
        }
    }
    index.write()?;
    Ok(ApplyStashOutcome::Applied {
        id: request.id.clone(),
    })
}

/// A request to drop the stash at one position of the stash list.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct DropStashRequest {
    /// Position of the stash in the list the user saw (0 is the newest).
    pub index: u32,
    /// Full id of the stash commit the user saw at that position.
    pub id: String,
}

/// The outcome of dropping a stash.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum DropStashOutcome {
    /// The stash left the list and a recovery entry keeps it.
    Dropped {
        /// Full id of the dropped stash commit.
        id: String,
        /// Message of the dropped stash.
        message: String,
        /// Id of the recovery entry to pass to [`undo_drop_stash`].
        recovery_id: String,
        /// Roots of the other worktrees, which share this stash list.
        shared_with: Vec<String>,
        /// Set when an unreadable recovery record was set aside.
        notice: Option<String>,
    },
    /// The stash at that position is no longer the one the user saw.
    Changed,
}

/// The outcome of undoing a drop.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum UndoDropOutcome {
    /// The stash is the newest entry of the list again.
    Restored {
        /// Full id of the restored stash commit.
        id: String,
    },
    /// The stash object no longer exists; nothing was written.
    NotRecoverable,
}

fn stash_message(repo: &Repository, id: Oid) -> Result<String, AppError> {
    let commit = repo.find_commit(id)?;
    Ok(commit.message().unwrap_or_default().trim().to_owned())
}

/// Drops a stash after recording it for recovery.
///
/// The recovery entry (message and SHA) and its private reference are written
/// first; if that fails the stash stays in the list. The reply lists the other
/// worktrees, because the stash list is shared by all of them. Callers hold the
/// repository write lock.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for a malformed id, and other
/// [`AppError`]s when the recovery entry or the drop cannot be written. Nothing
/// is dropped unless the entry was recorded.
pub fn drop_stash(
    active: &ActiveRepo,
    store: &RecoveryStore,
    request: &DropStashRequest,
) -> Result<DropStashOutcome, AppError> {
    let mut repo = active.open()?;
    let expected = Oid::from_str(&request.id)
        .map_err(|_| AppError::InvalidInput("Invalid stash id".into()))?;
    if stash_id_at(&mut repo, request.index as usize)? != Some(expected) {
        return Ok(DropStashOutcome::Changed);
    }
    let message = stash_message(&repo, expected)?;
    let shared_with: Vec<String> = get_repository_worktrees(active)?
        .worktrees
        .into_iter()
        .filter(|worktree| !worktree.is_active)
        .map(|worktree| worktree.root)
        .collect();

    let recorded = store.record(active, RecoveryKind::Stash, &request.id, &message)?;
    if let Err(error) = repo.stash_drop(request.index as usize) {
        // Nothing was dropped: do not leave an entry offering an undo.
        let _ = store.remove(active, &recorded.entry.id);
        return Err(error.into());
    }
    Ok(DropStashOutcome::Dropped {
        id: request.id.clone(),
        message,
        recovery_id: recorded.entry.id,
        shared_with,
        notice: recorded.notice,
    })
}

/// Puts a dropped stash back as the newest entry of the list.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] when the entry is unknown or is not a
/// stash, and other [`AppError`]s when the list or the record cannot be
/// written. Nothing is written when the object was already collected.
pub fn undo_drop_stash(
    active: &ActiveRepo,
    store: &RecoveryStore,
    recovery_id: &str,
) -> Result<UndoDropOutcome, AppError> {
    let list = store.list(active)?;
    let Some(entry) = list.entries.iter().find(|entry| entry.id == recovery_id) else {
        return Err(AppError::InvalidInput("Unknown recovery entry".into()));
    };
    if entry.kind != RecoveryKind::Stash {
        return Err(AppError::InvalidInput(
            "The recovery entry is not a stash".into(),
        ));
    }
    if !entry.recoverable {
        return Ok(UndoDropOutcome::NotRecoverable);
    }
    let oid = Oid::from_str(&entry.sha)
        .map_err(|_| AppError::InvalidInput("Invalid stash id in recovery entry".into()))?;
    let repo = active.open()?;
    let message = stash_message(&repo, oid)?;
    repo.reference_ensure_log("refs/stash")?;
    repo.reference("refs/stash", oid, true, &message)?;
    store.remove(active, recovery_id)?;
    Ok(UndoDropOutcome::Restored {
        id: entry.sha.clone(),
    })
}

/// The outcome of applying a stash and dropping it.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum PopStashOutcome {
    /// Applied, verified and dropped; a recovery entry keeps the stash.
    Popped {
        /// Full id of the dropped stash commit.
        id: String,
        /// Message of the dropped stash.
        message: String,
        /// Id of the recovery entry to pass to [`undo_drop_stash`].
        recovery_id: String,
        /// Roots of the other worktrees, which share this stash list.
        shared_with: Vec<String>,
        /// Set when an unreadable recovery record was set aside.
        notice: Option<String>,
    },
    /// The stash at that position is no longer the one the user saw.
    Changed,
    /// The apply was refused; nothing was written and the stash stays.
    Refused {
        /// Why the apply was refused.
        reason: ApplyRefusal,
        /// Repository-relative paths involved, sorted.
        paths: Vec<String>,
    },
    /// The changes were applied but the stash stays in the list.
    NotRemoved {
        /// Full id of the stash that was applied and kept.
        id: String,
        /// Why it was kept.
        detail: String,
    },
}

/// Whether the tree on disk is the one the simulated merge predicted.
fn disk_matches(active: &ActiveRepo, expected: Oid) -> Result<bool, AppError> {
    let repo = active.open()?;
    let mut index = repo.index()?;
    index.add_all(["*"], git2::IndexAddOption::DEFAULT, None)?;
    index.update_all(["*"], None)?;
    let actual = index.write_tree_to(&repo);
    // Drop the in-memory refresh: nothing here may reach the index file.
    index.read(true)?;
    Ok(actual? == expected)
}

/// Applies a stash and drops it only once the apply is verified.
///
/// A refused or stale apply drops nothing. If the applied tree is not the
/// expected one, or the drop (which records the stash first) fails, the stash
/// stays and the reply says so. Callers hold the repository write lock.
///
/// # Errors
///
/// Returns the errors of [`apply_stash`], including [`AppError::RepositoryBusy`]
/// when another process holds `index.lock`, which is reported and never removed.
pub fn pop_stash(
    active: &ActiveRepo,
    store: &RecoveryStore,
    request: &ApplyStashRequest,
) -> Result<PopStashOutcome, AppError> {
    let mut expected_tree = None;
    match apply_checked(active, request, &mut expected_tree)? {
        ApplyStashOutcome::Changed => return Ok(PopStashOutcome::Changed),
        ApplyStashOutcome::Refused { reason, paths } => {
            return Ok(PopStashOutcome::Refused { reason, paths })
        }
        ApplyStashOutcome::Applied { .. } => {}
    }
    let kept = |detail: String| PopStashOutcome::NotRemoved {
        id: request.id.clone(),
        detail,
    };
    let verified = match expected_tree {
        Some(tree) => disk_matches(active, tree),
        None => Ok(false),
    };
    match verified {
        Ok(true) => {}
        Ok(false) => {
            return Ok(kept(
                "The working tree is not the expected result; the stash was kept".into(),
            ))
        }
        Err(error) => return Ok(kept(format!("Could not verify the apply: {error}"))),
    }
    let drop = DropStashRequest {
        index: request.index,
        id: request.id.clone(),
    };
    Ok(match drop_stash(active, store, &drop) {
        Ok(DropStashOutcome::Dropped {
            id,
            message,
            recovery_id,
            shared_with,
            notice,
        }) => PopStashOutcome::Popped {
            id,
            message,
            recovery_id,
            shared_with,
            notice,
        },
        Ok(DropStashOutcome::Changed) => kept("The stash list changed; the stash was kept".into()),
        Err(error) => kept(format!("The stash could not be removed: {error}")),
    })
}

/// Which action the user started before choosing to branch from the stash.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub enum BranchFromStashOrigin {
    /// The user asked to apply: the stash is kept.
    Apply,
    /// The user asked to apply and remove: the stash is removed with undo.
    Pop,
}

/// A request to create a branch at the base commit of a stash and apply it there.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct BranchFromStashRequest {
    /// Position of the stash in the list the user saw (0 is the newest).
    pub index: u32,
    /// Full id of the stash commit the user saw at that position.
    pub id: String,
    /// Name of the new branch, without the `refs/heads/` prefix.
    pub name: String,
    /// The action the user started.
    pub origin: BranchFromStashOrigin,
}

/// The outcome of branching from a stash.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum BranchFromStashOutcome {
    /// The branch is active with the stash applied; the stash is kept.
    Applied {
        /// Name of the new, now active, branch.
        branch: String,
        /// Full id of the stash that was applied.
        id: String,
        /// Commit the branch points at.
        base: String,
        /// Id of the stash that holds the local changes saved first, if any.
        saved_local: Option<String>,
    },
    /// The branch is active, the stash applied, removed and recorded for undo.
    Popped {
        /// Name of the new, now active, branch.
        branch: String,
        /// Full id of the removed stash commit.
        id: String,
        /// Commit the branch points at.
        base: String,
        /// Message of the removed stash.
        message: String,
        /// Id of the recovery entry to pass to [`undo_drop_stash`].
        recovery_id: String,
        /// Roots of the other worktrees, which share this stash list.
        shared_with: Vec<String>,
        /// Set when an unreadable recovery record was set aside.
        notice: Option<String>,
        /// Id of the stash that holds the local changes saved first, if any.
        saved_local: Option<String>,
    },
    /// The branch is active and the stash applied, but the stash was kept.
    NotRemoved {
        /// Name of the new, now active, branch.
        branch: String,
        /// Full id of the stash that was applied and kept.
        id: String,
        /// Why it was kept.
        detail: String,
        /// Id of the stash that holds the local changes saved first, if any.
        saved_local: Option<String>,
    },
    /// The stash at that position is no longer the one the user saw.
    Changed,
    /// The operation stopped part-way; the stash is kept.
    Failed {
        /// The branch if it was already created.
        branch: Option<String>,
        /// What went wrong.
        detail: String,
        /// Id of the stash that holds the local changes saved first, if any.
        saved_local: Option<String>,
    },
}

/// Creates a branch at the base commit of a stash, switches to it and applies
/// the stash there.
///
/// The name and the stash are checked before anything is written. Uncommitted
/// local changes, including untracked files, are saved to another stash first
/// and never reapplied. When the user started an apply the stash is kept; when
/// they started a pop it is removed with undo once the apply is verified. If a
/// step fails after the first write the outcome says so and the stash stays.
/// Callers hold the repository write lock.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for an invalid name, id or stash, and
/// [`AppError::Conflict`] when the branch exists. Nothing is written then.
pub fn branch_from_stash(
    active: &ActiveRepo,
    store: &RecoveryStore,
    request: &BranchFromStashRequest,
) -> Result<BranchFromStashOutcome, AppError> {
    let mut repo = active.open()?;
    if request.name.is_empty() || !Branch::name_is_valid(&request.name)? {
        return Err(AppError::InvalidInput(format!(
            "`{}` is not a valid branch name",
            request.name
        )));
    }
    match repo.find_branch(&request.name, BranchType::Local) {
        Ok(_) => {
            return Err(AppError::Conflict(format!(
                "A branch named `{}` already exists",
                request.name
            )))
        }
        Err(error) if error.code() == git2::ErrorCode::NotFound => {}
        Err(error) => return Err(error.into()),
    }
    let expected = Oid::from_str(&request.id)
        .map_err(|_| AppError::InvalidInput("Invalid stash id".into()))?;
    if stash_id_at(&mut repo, request.index as usize)? != Some(expected) {
        return Ok(BranchFromStashOutcome::Changed);
    }
    let target = repo
        .find_commit(expected)?
        .parent_id(0)
        .map_err(|_| AppError::InvalidInput("The stash is malformed".into()))?
        .to_string();
    drop(repo);

    let failed = |branch: Option<&str>, detail: String, saved: &Option<String>| {
        Ok(BranchFromStashOutcome::Failed {
            branch: branch.map(str::to_owned),
            detail,
            saved_local: saved.clone(),
        })
    };

    // Local changes go to their own stash, which is never reapplied.
    let local = SaveStashRequest {
        message: format!("Before branching `{}` from a stash", request.name),
        include_untracked: true,
    };
    let (saved_local, shift) = match save_stash(active, &local) {
        Ok(SaveStashOutcome::Saved { id, .. }) => (Some(id), 1),
        Ok(SaveStashOutcome::NothingToStash) => (None, 0),
        Err(error) => {
            return failed(
                None,
                format!("Could not save local changes: {error}"),
                &None,
            )
        }
    };

    let create = CreateBranchRequest {
        name: request.name.clone(),
        from: Some(target.clone()),
        checkout: true,
    };
    match create_branch(active, &create) {
        Ok(CreateBranchOutcome::CreatedAndSwitched { .. }) => {}
        Ok(CreateBranchOutcome::CreatedCheckoutBlocked { .. }) => {
            return failed(
                Some(&request.name),
                "The new branch could not be checked out; the stash was kept".into(),
                &saved_local,
            )
        }
        Ok(CreateBranchOutcome::Created { .. }) => {
            return failed(
                Some(&request.name),
                "The new branch was not checked out; the stash was kept".into(),
                &saved_local,
            )
        }
        Err(error) => {
            return failed(
                None,
                format!("Could not create the branch: {error}"),
                &saved_local,
            )
        }
    }

    let apply = ApplyStashRequest {
        index: request.index.saturating_add(shift),
        id: request.id.clone(),
    };
    apply_on_branch(active, store, request, &apply, target, saved_local)
}

fn apply_on_branch(
    active: &ActiveRepo,
    store: &RecoveryStore,
    request: &BranchFromStashRequest,
    apply: &ApplyStashRequest,
    target: String,
    saved_local: Option<String>,
) -> Result<BranchFromStashOutcome, AppError> {
    let failed = |detail: String| {
        Ok(BranchFromStashOutcome::Failed {
            branch: Some(request.name.clone()),
            detail: format!("The stash could not be applied on the new branch: {detail}"),
            saved_local: saved_local.clone(),
        })
    };
    let branch = request.name.clone();
    match request.origin {
        BranchFromStashOrigin::Apply => match apply_stash(active, apply) {
            Ok(ApplyStashOutcome::Applied { id }) => Ok(BranchFromStashOutcome::Applied {
                branch,
                id,
                base: target,
                saved_local,
            }),
            Ok(other) => failed(format!("{other:?}")),
            Err(error) => failed(format!("{error}")),
        },
        BranchFromStashOrigin::Pop => match pop_stash(active, store, apply) {
            Ok(PopStashOutcome::Popped {
                id,
                message,
                recovery_id,
                shared_with,
                notice,
            }) => Ok(BranchFromStashOutcome::Popped {
                branch,
                id,
                base: target,
                message,
                recovery_id,
                shared_with,
                notice,
                saved_local,
            }),
            Ok(PopStashOutcome::NotRemoved { id, detail }) => {
                Ok(BranchFromStashOutcome::NotRemoved {
                    branch,
                    id,
                    detail,
                    saved_local,
                })
            }
            Ok(other) => failed(format!("{other:?}")),
            Err(error) => failed(format!("{error}")),
        },
    }
}

/// A request to save the local changes as a stash and then switch branch.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct SaveAndSwitchRequest {
    /// Local branch to check out once the changes are saved.
    pub branch: String,
    /// Message for the stash; blank means "use the current branch name".
    pub message: String,
    /// Whether untracked files are saved too. Ignored files never are.
    pub include_untracked: bool,
}

/// The outcome of saving and switching.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum SaveAndSwitchOutcome {
    /// The branch is checked out; the stash, when one was needed, stays in the
    /// list and is not applied on the new branch.
    Switched {
        /// Name of the branch now checked out.
        branch: String,
        /// Full id of the stash that was created, or `None` when the working
        /// tree had nothing to save.
        stash_id: Option<String>,
        /// Message recorded for that stash.
        message: Option<String>,
    },
    /// The changes were saved but the switch failed. The stash stays in the
    /// list and the original branch is still checked out.
    SwitchFailed {
        /// Branch the user tried to switch to.
        branch: String,
        /// Full id of the stash that keeps the saved changes.
        stash_id: String,
        /// Message recorded for that stash.
        message: String,
        /// Why the switch failed.
        detail: String,
    },
}

/// Saves the local changes as a stash and checks out another local branch.
///
/// The target is checked before anything is written. After the save the
/// checkout is the normal safe one, never forced, and nothing is ever
/// reapplied on the destination branch: the stash stays in the list. If the
/// checkout fails the stash is kept and the outcome reports it. Callers hold
/// the repository write lock.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for a missing target branch or a
/// repository without commits, and other [`AppError`]s when the save cannot be
/// written. Nothing is written on those rejections.
pub fn save_and_switch(
    active: &ActiveRepo,
    request: &SaveAndSwitchRequest,
) -> Result<SaveAndSwitchOutcome, AppError> {
    {
        let repo = active.open()?;
        if repo
            .find_branch(&request.branch, BranchType::Local)
            .is_err()
        {
            return Err(AppError::InvalidInput(format!(
                "Branch `{}` does not exist",
                request.branch
            )));
        }
    }
    let saved = save_stash(
        active,
        &SaveStashRequest {
            message: request.message.clone(),
            include_untracked: request.include_untracked,
        },
    )?;
    let (stash_id, message) = match saved {
        SaveStashOutcome::Saved { id, message } => (Some(id), Some(message)),
        SaveStashOutcome::NothingToStash => (None, None),
    };
    let failure = match checkout_branch(active, &request.branch, false) {
        Ok(CheckoutOutcome::Switched { branch }) => {
            return Ok(SaveAndSwitchOutcome::Switched {
                branch,
                stash_id,
                message,
            })
        }
        Ok(CheckoutOutcome::Blocked { conflicts }) => format!(
            "The checkout was blocked by: {}",
            conflicts
                .iter()
                .map(|dirty| dirty.path.as_str())
                .collect::<Vec<_>>()
                .join(", ")
        ),
        Err(error) => error.to_string(),
    };
    match (stash_id, message) {
        (Some(stash_id), Some(message)) => Ok(SaveAndSwitchOutcome::SwitchFailed {
            branch: request.branch.clone(),
            stash_id,
            message,
            detail: failure,
        }),
        // Nothing was saved, so nothing needs reporting beyond the error.
        _ => Err(AppError::Conflict(failure)),
    }
}
