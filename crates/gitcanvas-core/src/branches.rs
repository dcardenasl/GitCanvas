//! Local branch writes: create, rename, delete and undo a delete.
//!
//! Both operations validate the name and look for collisions before touching
//! the repository, so a rejection leaves nothing written. Neither contacts a
//! remote: a new branch has no upstream, and renaming keeps the configured
//! upstream without renaming anything on the remote.

use git2::{Branch, BranchType, Repository};
use serde::{Deserialize, Serialize};
use specta::Type;

use crate::{
    actions::{checkout_branch, CheckoutOutcome, DirtyPath},
    error::AppError,
    recovery::{RecoveryKind, RecoveryStore},
    repository::{parse_commit_id, ActiveRepo},
    worktrees::{get_repository_worktrees, WorktreeHead},
};

/// A request to create a local branch.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct CreateBranchRequest {
    /// Name of the new branch, without the `refs/heads/` prefix.
    pub name: String,
    /// Full 40-character commit id to start from, or `HEAD` when absent.
    pub from: Option<String>,
    /// Whether to check the new branch out after creating it.
    pub checkout: bool,
}

/// The outcome of creating a branch.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum CreateBranchOutcome {
    /// The branch exists and HEAD was left alone.
    Created {
        /// Name of the new branch.
        branch: String,
        /// Commit the branch points at.
        target: String,
    },
    /// The branch exists and is now checked out.
    CreatedAndSwitched {
        /// Name of the new branch.
        branch: String,
        /// Commit the branch points at.
        target: String,
    },
    /// The branch exists, but checking it out was refused.
    CreatedCheckoutBlocked {
        /// Name of the new branch.
        branch: String,
        /// Commit the branch points at.
        target: String,
        /// Local paths that prevented the checkout; empty when libgit2 refused
        /// on a path the status scan does not report, such as an untracked file.
        conflicts: Vec<DirtyPath>,
    },
}

fn validate_name(name: &str) -> Result<(), AppError> {
    if name.is_empty() || !Branch::name_is_valid(name)? {
        return Err(AppError::InvalidInput(format!(
            "`{name}` is not a valid branch name"
        )));
    }
    Ok(())
}

fn ensure_absent(repo: &Repository, name: &str) -> Result<(), AppError> {
    match repo.find_branch(name, BranchType::Local) {
        Ok(_) => Err(AppError::Conflict(format!(
            "A branch named `{name}` already exists"
        ))),
        Err(error) if error.code() == git2::ErrorCode::NotFound => Ok(()),
        Err(error) => Err(error.into()),
    }
}

/// Creates a local branch at `HEAD` or at a selected commit.
///
/// The new branch has no upstream. When `checkout` is set the existing
/// protected checkout runs afterwards; if it is refused the branch stays
/// created and the refusal is reported in the outcome.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for an invalid name or unknown commit,
/// [`AppError::Conflict`] when the branch exists, and other [`AppError`]s when
/// the repository cannot be read or written. Nothing is written on rejection.
pub fn create_branch(
    active: &ActiveRepo,
    request: &CreateBranchRequest,
) -> Result<CreateBranchOutcome, AppError> {
    let repo = active.open()?;
    validate_name(&request.name)?;
    ensure_absent(&repo, &request.name)?;

    let commit = if let Some(from) = &request.from {
        let id = parse_commit_id(from)?;
        repo.find_commit(id)
            .map_err(|_| AppError::InvalidInput(format!("Commit {from} does not exist")))?
    } else {
        repo.head()
            .and_then(|head| head.peel_to_commit())
            .map_err(|_| AppError::InvalidInput("HEAD does not point at a commit".into()))?
    };
    let target = commit.id().to_string();

    repo.branch(&request.name, &commit, false)?;
    let branch = request.name.clone();

    if !request.checkout {
        return Ok(CreateBranchOutcome::Created { branch, target });
    }
    match checkout_branch(active, &branch, false) {
        Ok(CheckoutOutcome::Switched { .. }) => {
            Ok(CreateBranchOutcome::CreatedAndSwitched { branch, target })
        }
        Ok(CheckoutOutcome::Blocked { conflicts }) => {
            Ok(CreateBranchOutcome::CreatedCheckoutBlocked {
                branch,
                target,
                conflicts,
            })
        }
        Err(AppError::Conflict(_)) => Ok(CreateBranchOutcome::CreatedCheckoutBlocked {
            branch,
            target,
            conflicts: Vec::new(),
        }),
        Err(error) => Err(error),
    }
}

/// Renames a local branch, keeping its configured upstream.
///
/// The remote branch is never renamed or contacted.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for an invalid new name or a missing
/// branch, and [`AppError::Conflict`] when `to` already exists. Nothing is
/// written on rejection.
pub fn rename_branch(active: &ActiveRepo, from: &str, to: &str) -> Result<String, AppError> {
    let repo = active.open()?;
    validate_name(to)?;
    let mut branch = repo
        .find_branch(from, BranchType::Local)
        .map_err(|_| AppError::InvalidInput(format!("Branch `{from}` does not exist")))?;
    // Also rejects `to == from`, since `from` exists.
    ensure_absent(&repo, to)?;
    branch.rename(to, false)?;
    Ok(to.to_owned())
}

/// Commits the "unmerged" walk visits before it gives up and answers
/// conservatively (EL-D13).
pub const UNMERGED_WALK_LIMIT: usize = 10_000;

/// What deleting a branch would lose, for the confirmation the user sees.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct BranchDeletionPreview {
    /// Name of the branch.
    pub branch: String,
    /// Full id of the commit the branch points at.
    pub tip: String,
    /// Commits only this branch reaches (at most the walk limit).
    pub unmerged_commits: u32,
    /// The walk hit its limit, so the count is a lower bound.
    pub limit_reached: bool,
    /// Whether the branch needs the stronger confirmation. True when it has
    /// commits no other reference reaches, and also when the limit was hit.
    pub unmerged: bool,
}

/// A request to delete a local branch.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(deny_unknown_fields)]
pub struct DeleteBranchRequest {
    /// Name of the branch, without the `refs/heads/` prefix.
    pub name: String,
    /// Full id of the tip the user saw; a different tip rejects the delete.
    pub tip: String,
    /// The user confirmed losing the branch's unmerged commits.
    pub confirm_unmerged: bool,
}

/// The outcome of deleting a branch.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum DeleteBranchOutcome {
    /// The branch is gone and a recovery entry keeps its tip.
    Deleted {
        /// Name of the deleted branch.
        branch: String,
        /// Full id of the commit it pointed at.
        tip: String,
        /// Id of the recovery entry to pass to [`undo_delete_branch`].
        recovery_id: String,
        /// Set when an unreadable recovery record was set aside.
        notice: Option<String>,
    },
    /// The branch has unmerged commits and the user has not confirmed;
    /// nothing was written.
    NeedsConfirmation {
        /// What the deletion would lose.
        preview: BranchDeletionPreview,
    },
}

/// The outcome of undoing a branch deletion.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum UndoDeleteBranchOutcome {
    /// The branch exists again at its old tip.
    Restored {
        /// Name of the restored branch.
        branch: String,
        /// Full id of the commit it points at.
        tip: String,
    },
    /// The commit no longer exists; nothing was written.
    NotRecoverable,
}

fn branch_ref(name: &str) -> String {
    format!("refs/heads/{name}")
}

/// Rejects the current branch and any branch checked out in another worktree.
fn ensure_not_checked_out(active: &ActiveRepo, name: &str) -> Result<(), AppError> {
    let full = branch_ref(name);
    for worktree in get_repository_worktrees(active)?.worktrees {
        let holds = match &worktree.head {
            WorktreeHead::Branch(reference) | WorktreeHead::Unborn(reference) => *reference == full,
            WorktreeHead::Detached(_) | WorktreeHead::Unknown => false,
        };
        if !holds {
            continue;
        }
        return Err(AppError::Conflict(if worktree.is_active {
            format!("Branch `{name}` is the current branch and cannot be deleted")
        } else {
            format!(
                "Branch `{name}` is checked out in worktree `{}` ({}) and cannot be deleted",
                worktree.name, worktree.root
            )
        }));
    }
    Ok(())
}

/// Counts commits only `name` reaches, against every other local branch,
/// remote-tracking branch (which includes the upstream) and tag.
///
/// Recovery references, the stash and other private references are not read,
/// so they never make a branch look merged.
fn count_unmerged(
    repo: &Repository,
    name: &str,
    tip: git2::Oid,
    limit: usize,
) -> Result<(usize, bool), AppError> {
    let own = branch_ref(name);
    let mut walk = repo.revwalk()?;
    walk.push(tip)?;
    for reference in repo.references()? {
        let reference = reference?;
        let Ok(full) = reference.name() else {
            continue;
        };
        let counts = full.starts_with("refs/heads/")
            || full.starts_with("refs/remotes/")
            || full.starts_with("refs/tags/");
        if !counts || full == own {
            continue;
        }
        // Symbolic refs such as `refs/remotes/origin/HEAD` resolve to a
        // branch already listed; a tag may point at a non-commit.
        if let Ok(commit) = reference.peel_to_commit() {
            walk.hide(commit.id())?;
        }
    }
    let mut count = 0_usize;
    for id in walk {
        id?;
        count = count.saturating_add(1);
        // Reaching the limit is already conservative: stop and warn.
        if count >= limit {
            return Ok((count, true));
        }
    }
    Ok((count, false))
}

fn preview_with_limit(
    active: &ActiveRepo,
    repo: &Repository,
    name: &str,
    limit: usize,
) -> Result<BranchDeletionPreview, AppError> {
    let branch = repo
        .find_branch(name, BranchType::Local)
        .map_err(|_| AppError::InvalidInput(format!("Branch `{name}` does not exist")))?;
    let tip = branch
        .get()
        .peel_to_commit()
        .map_err(|_| AppError::InvalidInput(format!("Branch `{name}` has no commits")))?
        .id();
    ensure_not_checked_out(active, name)?;
    let (count, limit_reached) = count_unmerged(repo, name, tip, limit)?;
    Ok(BranchDeletionPreview {
        branch: name.to_owned(),
        tip: tip.to_string(),
        unmerged_commits: u32::try_from(count).unwrap_or(u32::MAX),
        limit_reached,
        unmerged: count > 0,
    })
}

/// Reports what deleting `name` would lose, after the same protections the
/// delete applies. Writes nothing.
///
/// "Unmerged" is computed against every other local branch, remote-tracking
/// branch and tag, walking at most `limit` commits. Reaching the limit counts
/// as unmerged and sets `limit_reached` (EL-D13).
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for a missing branch and
/// [`AppError::Conflict`] for the current branch or one checked out in
/// another worktree.
pub fn preview_branch_deletion_with_limit(
    active: &ActiveRepo,
    name: &str,
    limit: usize,
) -> Result<BranchDeletionPreview, AppError> {
    let repo = active.open()?;
    preview_with_limit(active, &repo, name, limit)
}

/// [`preview_branch_deletion_with_limit`] with [`UNMERGED_WALK_LIMIT`].
///
/// # Errors
///
/// As [`preview_branch_deletion_with_limit`].
pub fn preview_branch_deletion(
    active: &ActiveRepo,
    name: &str,
) -> Result<BranchDeletionPreview, AppError> {
    preview_branch_deletion_with_limit(active, name, UNMERGED_WALK_LIMIT)
}

/// Deletes a local branch after recording its tip for recovery.
///
/// A branch whose commits no other reference reaches, or whose check hit the
/// walk limit, is only deleted when `confirm_unmerged` is set; otherwise the
/// reply carries the count and tip to confirm. The recovery entry is written
/// first, so a failure leaves the branch in place. The remote branch and the
/// branch's upstream configuration are not recreated by an undo. Callers hold
/// the repository write lock.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for a missing branch or malformed tip,
/// and [`AppError::Conflict`] for the current branch, a branch checked out in
/// another worktree, or a tip that differs from the one the user saw. Nothing
/// is written on rejection.
pub fn delete_branch(
    active: &ActiveRepo,
    store: &RecoveryStore,
    request: &DeleteBranchRequest,
) -> Result<DeleteBranchOutcome, AppError> {
    let repo = active.open()?;
    let expected = parse_commit_id(&request.tip)?;
    let preview = preview_with_limit(active, &repo, &request.name, UNMERGED_WALK_LIMIT)?;
    if preview.tip != expected.to_string() {
        return Err(AppError::Conflict(format!(
            "Branch `{}` moved since it was shown; review it and try again",
            request.name
        )));
    }
    if preview.unmerged && !request.confirm_unmerged {
        return Ok(DeleteBranchOutcome::NeedsConfirmation { preview });
    }

    let recorded = store.record(active, RecoveryKind::Branch, &preview.tip, &request.name)?;
    let deleted = repo
        .find_branch(&request.name, BranchType::Local)
        .and_then(|mut branch| branch.delete());
    if let Err(error) = deleted {
        // Nothing was deleted: do not leave an entry offering an undo.
        let _ = store.remove(active, &recorded.entry.id);
        return Err(error.into());
    }
    Ok(DeleteBranchOutcome::Deleted {
        branch: request.name.clone(),
        tip: preview.tip,
        recovery_id: recorded.entry.id,
        notice: recorded.notice,
    })
}

/// Recreates a deleted branch at the tip it had.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] when the entry is unknown or is not a
/// branch, and [`AppError::Conflict`] when a branch with that name exists
/// again. Nothing is written on rejection or when the commit was collected.
pub fn undo_delete_branch(
    active: &ActiveRepo,
    store: &RecoveryStore,
    recovery_id: &str,
) -> Result<UndoDeleteBranchOutcome, AppError> {
    let list = store.list(active)?;
    let Some(entry) = list.entries.iter().find(|entry| entry.id == recovery_id) else {
        return Err(AppError::InvalidInput("Unknown recovery entry".into()));
    };
    if entry.kind != RecoveryKind::Branch {
        return Err(AppError::InvalidInput(
            "The recovery entry is not a branch".into(),
        ));
    }
    if !entry.recoverable {
        return Ok(UndoDeleteBranchOutcome::NotRecoverable);
    }
    let repo = active.open()?;
    validate_name(&entry.name)?;
    ensure_absent(&repo, &entry.name)?;
    let oid = git2::Oid::from_str(&entry.sha)
        .map_err(|_| AppError::InvalidInput("Invalid commit id in recovery entry".into()))?;
    let commit = repo.find_commit(oid)?;
    repo.branch(&entry.name, &commit, false)?;
    store.remove(active, recovery_id)?;
    Ok(UndoDeleteBranchOutcome::Restored {
        branch: entry.name.clone(),
        tip: entry.sha.clone(),
    })
}
