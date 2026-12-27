//! Local stash writes: save.
//!
//! Saving uses libgit2 only (EL-D2). Nothing is written when there is nothing
//! to save or when the repository has no commits.

use git2::{Repository, Signature, StashFlags};
use serde::{Deserialize, Serialize};
use specta::Type;

use crate::{error::AppError, repository::ActiveRepo};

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
