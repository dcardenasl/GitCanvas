//! Creating a local repository from a plain folder.

use std::path::Path;

use git2::{Config, ErrorCode, Repository, RepositoryInitOptions};
use serde::Serialize;
use specta::Type;

use crate::error::AppError;

/// Branch used when the user's Git configuration names no default.
const FALLBACK_BRANCH: &str = "main";

/// The result of initializing a repository.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
pub struct InitOutcome {
    /// Name of the unborn initial branch.
    pub branch: String,
}

/// Initializes an empty repository in `path` with no commits.
///
/// The initial branch is the user's `init.defaultBranch`, or `main` when unset.
///
/// # Errors
///
/// Returns [`AppError::InvalidRepository`] when `path` is not a folder or is
/// already inside a repository (the message names the containing root), and
/// [`AppError::Git`] when libgit2 cannot inspect the parent folders or create
/// the repository.
pub fn init_repository(path: &Path) -> Result<InitOutcome, AppError> {
    let config = Config::open_default().ok();
    init_repository_with(path, config.as_ref())
}

/// Same as [`init_repository`], reading `init.defaultBranch` from `config`
/// instead of the user's configuration. `None` means no configuration.
///
/// # Errors
///
/// See [`init_repository`].
pub fn init_repository_with(path: &Path, config: Option<&Config>) -> Result<InitOutcome, AppError> {
    if !path.is_dir() {
        return Err(AppError::InvalidRepository(format!(
            "{} is not a folder",
            path.display()
        )));
    }
    // Only "not found" proves there is no containing repository. Any other
    // failure (unsupported format, ownership) must not lead to a nested one.
    match Repository::discover(path) {
        Ok(existing) => {
            let root = existing
                .workdir()
                .unwrap_or_else(|| existing.path())
                .display()
                .to_string();
            return Err(AppError::InvalidRepository(format!(
                "the folder is already inside the repository at {root}"
            )));
        }
        Err(error) if error.code() == ErrorCode::NotFound => {}
        Err(error) => return Err(AppError::Git(error.message().to_owned())),
    }

    let branch = config
        .and_then(|config| config.get_string("init.defaultBranch").ok())
        .map(|name| name.trim().to_owned())
        .filter(|name| !name.is_empty())
        .unwrap_or_else(|| FALLBACK_BRANCH.to_owned());

    let mut options = RepositoryInitOptions::new();
    options.initial_head(&branch);
    Repository::init_opts(path, &options)
        .map_err(|error| AppError::Git(error.message().to_owned()))?;
    Ok(InitOutcome { branch })
}
