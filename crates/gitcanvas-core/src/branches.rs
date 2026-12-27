//! Local branch writes: create and rename.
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
    repository::{parse_commit_id, ActiveRepo},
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
