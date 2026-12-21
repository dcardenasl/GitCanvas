//! Branch checkout, fast-forward pull, push and first push.
//!
//! Everything here that can lose work refuses by default and reports what
//! stands in the way. Forcing is always a separate, explicit decision made
//! above this layer — nothing in this module silently discards anything.
//!
//! The operation outcome enums use an internal `kind` tag, so generated
//! TypeScript exposes discriminated unions that can be narrowed with a
//! `switch` instead of looking up an external variant key.

use std::{cell::RefCell, rc::Rc};

use git2::{
    build::CheckoutBuilder, AnnotatedCommit, AutotagOption, BranchType, ErrorCode, FetchOptions,
    PushOptions, Remote, RemoteCallbacks, Repository, StatusOptions,
};
use serde::{Deserialize, Serialize};
use specta::Type;

use crate::{
    error::AppError,
    provider::credentials::{self, OperationScope},
    repo_setup::{get_remote_setup, PushMode, PushPlan, RemoteOffer},
    repository::ActiveRepo,
};

/// A path that would be lost or overwritten by an operation.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct DirtyPath {
    /// Repository-relative path that would be discarded or overwritten.
    pub path: String,
    /// True when the change is staged, false when it is only in the worktree.
    pub staged: bool,
}

/// The outcome of a checkout attempt.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum CheckoutOutcome {
    /// The branch is now checked out.
    Switched {
        /// Name of the branch now checked out.
        branch: String,
    },
    /// Refused: these changes would have been lost.
    Blocked {
        /// Local paths that prevent a safe checkout.
        conflicts: Vec<DirtyPath>,
    },
}

/// The outcome of a pull attempt.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum PullOutcome {
    /// Already up to date; nothing was fetched that changes the branch.
    UpToDate,
    /// Fast-forwarded to the remote tip.
    FastForwarded {
        /// Number of commits added by the fast-forward.
        commits: u32,
        /// Commit id at the new branch tip.
        to: String,
    },
    /// Refused: the histories diverged and a real merge would be required.
    DivergedRequiresMerge {
        /// Local branch tip commit id.
        local: String,
        /// Upstream branch tip commit id.
        remote: String,
    },
    /// The branch has no upstream to pull from.
    NoUpstream,
}

/// The outcome of a push attempt.
#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum PushOutcome {
    /// Successfully pushed the checked-out branch.
    Pushed {
        /// Name of the branch sent.
        branch: String,
        /// Name of the remote that received it.
        remote: String,
    },
    /// Refused: the remote has commits the local branch does not.
    RejectedNonFastForward {
        /// Name of the branch the remote rejected.
        branch: String,
    },
}

/// Uncommitted changes that a checkout would destroy.
fn dirty_paths(repo: &Repository) -> Result<Vec<DirtyPath>, AppError> {
    let mut options = StatusOptions::new();
    options
        .include_untracked(false)
        .include_ignored(false)
        .exclude_submodules(true);

    let mut dirty = Vec::new();
    for entry in repo.statuses(Some(&mut options))?.iter() {
        let status = entry.status();
        // Untracked files survive a checkout, so they are not conflicts.
        if status.is_wt_new() {
            continue;
        }
        let staged = status.is_index_new()
            || status.is_index_modified()
            || status.is_index_deleted()
            || status.is_index_renamed()
            || status.is_index_typechange();
        dirty.push(DirtyPath {
            path: entry.path().unwrap_or_default().to_owned(),
            staged,
        });
    }
    Ok(dirty)
}

/// Checks out a local branch.
///
/// Refuses when the worktree carries changes that would be lost, unless `force`
/// is set. Forcing is destructive and must come from an explicit confirmation.
///
/// # Errors
///
/// Returns [`AppError`] when the repository cannot be opened, the branch does
/// not exist, or libgit2 fails the checkout.
pub fn checkout_branch(
    active: &ActiveRepo,
    branch: &str,
    force: bool,
) -> Result<CheckoutOutcome, AppError> {
    let repo = active.open()?;

    if !force {
        let conflicts = dirty_paths(&repo)?;
        if !conflicts.is_empty() {
            return Ok(CheckoutOutcome::Blocked { conflicts });
        }
    }

    let reference = repo
        .find_branch(branch, BranchType::Local)?
        .into_reference();
    let name = reference.name()?.to_owned();
    let tree = reference.peel_to_tree()?;

    let mut checkout = CheckoutBuilder::new();
    if force {
        checkout.force();
    } else {
        // Safe checkout still refuses at the libgit2 level, which is the second
        // line of defence behind the status check above.
        checkout.safe();
    }

    repo.checkout_tree(tree.as_object(), Some(&mut checkout))?;
    repo.set_head(&name)?;

    Ok(CheckoutOutcome::Switched {
        branch: branch.to_owned(),
    })
}

/// The remote a branch tracks, defaulting to `origin`.
///
/// A branch with no configured upstream still has a sensible remote to talk to,
/// and failing here would block a first push on a brand-new branch.
fn upstream_remote(repo: &Repository, head_name: &str) -> String {
    repo.branch_upstream_remote(head_name)
        .ok()
        .and_then(|buffer| buffer.as_str().ok().map(str::to_owned))
        .unwrap_or_else(|| "origin".to_owned())
}

/// The ref on the remote that `branch` pushes to and pulls from.
///
/// Read from `branch.<name>.merge`, because a local branch is free to track a
/// remote branch with a different name. Without an upstream the branch pushes to
/// its own name, which is what creates it on a first push.
fn upstream_ref(repo: &Repository, branch: &str) -> String {
    repo.config()
        .and_then(|config| config.get_string(&format!("branch.{branch}.merge")))
        .unwrap_or_else(|_| format!("refs/heads/{branch}"))
}

fn remote_callbacks<'a>(scope: OperationScope) -> RemoteCallbacks<'a> {
    let mut callbacks = RemoteCallbacks::new();
    callbacks.credentials(credentials::callback(scope));
    callbacks
}

/// The current branch's name, or an explanation when HEAD is detached.
fn current_branch(repo: &Repository, verb: &str) -> Result<(String, String), AppError> {
    let head = repo.head()?;
    if !head.is_branch() {
        return Err(AppError::InvalidInput(format!(
            "HEAD is detached, so there is no branch to {verb}"
        )));
    }
    Ok((head.shorthand()?.to_owned(), head.name()?.to_owned()))
}

/// Fetches the upstream and fast-forwards the current branch onto it.
///
/// A pull that would need a real merge is reported, never performed: creating a
/// merge commit from a button has correctness and history implications that
/// deserve a deliberate decision, and the command line is right there.
///
/// The working tree is updated before the branch ref moves. If local changes
/// stand in the way the checkout refuses and nothing has changed, instead of
/// leaving the branch advanced over a working tree that still shows the old
/// files as staged reversals.
///
/// # Errors
///
/// Returns [`AppError`] when the repository cannot be opened, HEAD is detached,
/// the remote is unreachable, credentials are rejected, or local changes would
/// be overwritten.
pub fn pull_fast_forward(active: &ActiveRepo) -> Result<PullOutcome, AppError> {
    let repo = active.open()?;
    let (branch_name, head_name) = current_branch(&repo, "pull")?;

    let branch = repo.find_branch(&branch_name, BranchType::Local)?;
    let Ok(upstream) = branch.upstream() else {
        return Ok(PullOutcome::NoUpstream);
    };
    let upstream_name = upstream.name()?.unwrap_or("upstream").to_owned();
    let upstream_ref_name = upstream.get().name()?.to_owned();
    drop(upstream);
    drop(branch);

    let remote_name = upstream_remote(&repo, &head_name);
    let mut remote = repo.find_remote(&remote_name)?;
    let mut fetch = FetchOptions::new();
    fetch.remote_callbacks(remote_callbacks(OperationScope::Pull));
    fetch.download_tags(AutotagOption::Auto);
    // The remote's configured refspecs, so the tracking ref the branch points
    // at is the one that gets updated — whatever the remote branch is called.
    remote
        .fetch(&[] as &[&str], Some(&mut fetch), None)
        .map_err(AppError::from_git2_remote)?;

    let tracking = repo.find_reference(&upstream_ref_name)?;
    let target: AnnotatedCommit<'_> = repo.reference_to_annotated_commit(&tracking)?;
    let (analysis, _) = repo.merge_analysis(&[&target])?;

    if analysis.is_up_to_date() {
        return Ok(PullOutcome::UpToDate);
    }
    if !analysis.is_fast_forward() {
        return Ok(PullOutcome::DivergedRequiresMerge {
            local: branch_name,
            remote: upstream_name,
        });
    }

    let head = repo.head()?;
    let local_oid = head.target().unwrap_or(git2::Oid::ZERO_SHA1);
    let ahead = repo
        .graph_ahead_behind(target.id(), local_oid)
        .map_or(0, |(ahead, _)| u32::try_from(ahead).unwrap_or(u32::MAX));

    let commit = repo.find_commit(target.id())?;
    repo.checkout_tree(commit.as_object(), Some(CheckoutBuilder::new().safe()))
        .map_err(|error| {
            if error.code() == ErrorCode::Conflict {
                AppError::Conflict(
                    "local changes would be overwritten by the pull; commit or discard them first"
                        .to_owned(),
                )
            } else {
                AppError::from(error)
            }
        })?;
    repo.reference_matching(
        &head_name,
        target.id(),
        true,
        local_oid,
        "pull: fast-forward",
    )?;

    Ok(PullOutcome::FastForwarded {
        commits: ahead,
        to: target.id().to_string(),
    })
}

/// Whether a server's rejection message means "your branch is behind".
fn is_non_fast_forward(message: &str) -> bool {
    let message = message.to_ascii_lowercase();
    [
        "non-fast-forward",
        "fetch first",
        "not a fast-forward",
        "stale info",
    ]
    .iter()
    .any(|marker| message.contains(marker))
}

/// Pushes the current branch to its remote.
///
/// A non-fast-forward rejection is reported rather than retried with force: the
/// remote having commits the local branch does not is exactly the case where
/// forcing destroys someone else's work.
///
/// libgit2 reports many update refusals as per-ref statuses rather than as a
/// failed call. Those statuses are inspected explicitly so a refused push can
/// never be reported as successful. The server checks the current remote tip
/// during the same connection used to attempt the update.
///
/// # Errors
///
/// Returns [`AppError`] when the repository cannot be opened, HEAD is detached,
/// the remote is unreachable, credentials are rejected, or the remote refuses
/// the update for a reason other than being ahead.
pub fn push_current_branch(active: &ActiveRepo) -> Result<PushOutcome, AppError> {
    let repo = active.open()?;
    let (branch_name, head_name) = current_branch(&repo, "push")?;
    let remote_name = upstream_remote(&repo, &head_name);
    let target_ref = upstream_ref(&repo, &branch_name);

    if repo.find_reference(&head_name)?.target().is_none() {
        return Err(AppError::Git(
            "the current branch has no commit to push".to_owned(),
        ));
    }

    let refspec = format!("{head_name}:{target_ref}");
    let mut remote = repo.find_remote(&remote_name)?;
    push_refspec(&mut remote, &refspec, branch_name, remote_name)
}

/// Pushes the current branch to `origin` under its own name and then makes that
/// its upstream.
///
/// Only that branch is sent: no tags, no other branches and never with force.
/// The upstream is written after the remote accepted the update, so a rejected
/// or failed push leaves the configuration as it was.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] when the branch has no commits yet or HEAD
/// is detached. Otherwise fails as [`push_current_branch`] does, or when the
/// upstream cannot be written after a successful push.
pub fn push_first(active: &ActiveRepo) -> Result<PushOutcome, AppError> {
    let repo = active.open()?;
    if matches!(repo.head(), Err(error) if error.code() == ErrorCode::UnbornBranch) {
        return Err(AppError::InvalidInput(
            "the current branch has no commits yet, so there is nothing to push".to_owned(),
        ));
    }
    let (branch_name, head_name) = current_branch(&repo, "push")?;

    let refspec = format!("{head_name}:{head_name}");
    let mut remote = repo.find_remote("origin")?;
    let outcome = push_refspec(
        &mut remote,
        &refspec,
        branch_name.clone(),
        "origin".to_owned(),
    )?;
    drop(remote);

    if matches!(outcome, PushOutcome::Pushed { .. }) {
        let mut config = repo.config()?;
        config.set_str(&format!("branch.{branch_name}.remote"), "origin")?;
        config.set_str(&format!("branch.{branch_name}.merge"), &head_name)?;
    }
    Ok(outcome)
}

/// Sends one refspec and reads back what the remote did with it.
fn push_refspec(
    remote: &mut Remote<'_>,
    refspec: &str,
    branch_name: String,
    remote_name: String,
) -> Result<PushOutcome, AppError> {
    let refusal: Rc<RefCell<Option<String>>> = Rc::default();
    let mut callbacks = remote_callbacks(OperationScope::Push);
    callbacks.push_update_reference({
        let refusal = Rc::clone(&refusal);
        move |reference, status| {
            if let Some(status) = status {
                *refusal.borrow_mut() = Some(format!("{reference}: {status}"));
            }
            Ok(())
        }
    });
    let mut options = PushOptions::new();
    options.remote_callbacks(callbacks);

    let result = remote.push(&[refspec], Some(&mut options));
    drop(options);

    match result {
        Ok(()) => {}
        Err(error) if error.code() == ErrorCode::NotFastForward => {
            return Ok(PushOutcome::RejectedNonFastForward {
                branch: branch_name,
            });
        }
        Err(error) if error.code() == ErrorCode::Auth => {
            return Err(AppError::Auth(
                "the remote rejected the credentials for this push".to_owned(),
            ));
        }
        Err(error) => return Err(AppError::from_git2_remote(error)),
    }

    match refusal.take() {
        None => Ok(PushOutcome::Pushed {
            branch: branch_name,
            remote: remote_name,
        }),
        Some(message) if is_non_fast_forward(&message) => Ok(PushOutcome::RejectedNonFastForward {
            branch: branch_name,
        }),
        Some(message) => Err(AppError::Conflict(format!(
            "the remote refused the push: {message}"
        ))),
    }
}

/// The outcome of a push confirmed against a [`PushPlan`].
///
/// Kept apart from [`PushOutcome`] so current consumers keep compiling until the
/// IPC contract migrates.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
pub enum ConfirmedPushOutcome {
    /// The remote accepted the branch and local state is consistent.
    Pushed {
        /// Name of the branch sent.
        branch: String,
        /// Name of the remote that received it.
        remote: String,
    },
    /// The remote accepted the branch but the upstream could not be recorded
    /// locally. The push already happened and must not be retried.
    PushedTrackingNotSaved {
        /// Name of the branch sent.
        branch: String,
        /// Name of the remote that received it.
        remote: String,
        /// Why the local tracking configuration could not be written.
        reason: String,
    },
    /// Refused: the remote has commits the local branch does not.
    RejectedNonFastForward {
        /// Name of the branch the remote rejected.
        branch: String,
    },
}

/// Pushes exactly what `plan` describes, after checking it is still current.
///
/// The plan is rejected, with no write anywhere, when the root, HEAD, branch,
/// tracking, remote, target ref or push URL differ from what the plan captured.
/// For a first push the upstream is written only after the remote accepted the
/// update; a rejection or error leaves both tracking keys untouched. A tracked
/// push never edits configuration.
///
/// # Errors
///
/// Returns [`AppError::Conflict`] when the plan is stale, and otherwise fails as
/// [`push_current_branch`] does. A local failure after the remote accepted the
/// update is not an error: it is [`ConfirmedPushOutcome::PushedTrackingNotSaved`].
pub fn push_confirmed(
    active: &ActiveRepo,
    plan: &PushPlan,
) -> Result<ConfirmedPushOutcome, AppError> {
    push_confirmed_with(active, plan, record_tracking)
}

/// [`push_confirmed`] with the post-push tracking writer injected, so tests can
/// simulate a local write failure after remote acceptance.
#[doc(hidden)]
pub fn push_confirmed_with(
    active: &ActiveRepo,
    plan: &PushPlan,
    record: impl FnOnce(&Repository, &PushPlan) -> Result<(), git2::Error>,
) -> Result<ConfirmedPushOutcome, AppError> {
    let repo = active.open()?;
    // Resolve the destination once; the validation below proves this very handle
    // still matches the plan, and the transmission reuses it.
    let mut remote = repo.find_remote(&plan.remote).map_err(|_| stale_plan())?;

    match get_remote_setup(active)?.offer {
        RemoteOffer::Ready { plan: current } if current == *plan => {}
        _ => return Err(stale_plan()),
    }
    let head_name = format!("refs/heads/{}", plan.branch);
    let refspec = format!("{head_name}:{}", plan.target_ref);
    let outcome = push_refspec(
        &mut remote,
        &refspec,
        plan.branch.clone(),
        plan.remote.clone(),
    )?;
    drop(remote);

    Ok(match outcome {
        PushOutcome::RejectedNonFastForward { branch } => {
            ConfirmedPushOutcome::RejectedNonFastForward { branch }
        }
        PushOutcome::Pushed { branch, remote } => {
            match (plan.mode == PushMode::First).then(|| record(&repo, plan)) {
                Some(Err(error)) => ConfirmedPushOutcome::PushedTrackingNotSaved {
                    branch,
                    remote,
                    reason: error.message().to_owned(),
                },
                _ => ConfirmedPushOutcome::Pushed { branch, remote },
            }
        }
    })
}

fn stale_plan() -> AppError {
    AppError::Conflict(
        "the push destination changed since it was confirmed; review it and try again".to_owned(),
    )
}

fn record_tracking(repo: &Repository, plan: &PushPlan) -> Result<(), git2::Error> {
    let mut config = repo.config()?;
    config.set_str(&format!("branch.{}.remote", plan.branch), &plan.remote)?;
    config.set_str(&format!("branch.{}.merge", plan.branch), &plan.target_ref)
}

#[cfg(test)]
mod tests {
    use super::is_non_fast_forward;

    #[test]
    fn server_wording_for_a_branch_that_is_behind_is_recognised() {
        for message in [
            "refs/heads/main: non-fast-forward",
            "refs/heads/main: Fetch first",
            "refs/heads/main: stale info",
            "refs/heads/main: not a fast-forward",
        ] {
            assert!(is_non_fast_forward(message), "missed {message}");
        }
        assert!(!is_non_fast_forward("refs/heads/main: protected branch"));
    }
}
