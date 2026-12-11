//! Creating an empty repository on GitHub.
//!
//! The repository is created without a README, licence or `.gitignore`, so a
//! local history can be pushed to it as it is. Inputs are validated before any
//! request, because both the owner and the name end up in what is sent.
//!
//! The name is looked up before creating and again if GitHub answers 422, so an
//! existing repository is reported instead of duplicated. The creation request
//! itself is never retried.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::{error::AppError, github::api::GitHubClient};

/// Longest repository name accepted locally.
const MAX_NAME_LENGTH: usize = 100;
/// Largest repository description read when looking a name up.
const MAX_LOOKUP_BYTES: u64 = 1024 * 1024;

/// Where a new repository is created.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(tag = "kind", content = "login")]
pub enum RepositoryOwner {
    /// The account the token belongs to.
    Account,
    /// An organization, identified by its login.
    Organization(String),
}

/// A repository GitHub has just created, as described by its response.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct CreatedRepository {
    /// Repository name chosen by GitHub.
    pub name: String,
    /// Owner and repository name separated by `/`.
    pub full_name: String,
    /// HTTPS address to use as the remote.
    pub clone_url: String,
}

/// Whether a repository name is already taken under an owner.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum RepositoryStatus {
    /// The repository is there and can be connected to.
    Exists {
        /// HTTPS address to use as the remote.
        clone_url: String,
    },
    /// GitHub shows no repository with that name to this token.
    Missing,
}

/// What asking for a new repository ended in.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(tag = "kind")]
pub enum CreationOutcome {
    /// GitHub created the repository.
    Created {
        /// The new repository.
        repository: CreatedRepository,
    },
    /// The name was already taken; nothing was created.
    Exists {
        /// HTTPS address of the existing repository.
        clone_url: String,
    },
}

#[derive(Deserialize)]
struct FoundRepository {
    full_name: String,
    clone_url: String,
}

#[derive(Serialize)]
struct NewRepository<'a> {
    name: &'a str,
    private: bool,
    auto_init: bool,
}

impl GitHubClient {
    /// Looks up whether `name` is already taken under `owner`.
    ///
    /// # Errors
    ///
    /// Returns [`AppError::InvalidInput`] without any network traffic when the
    /// name or organization is not acceptable, [`AppError::Auth`] when the
    /// token is invalid or not allowed to look, and another [`AppError`] when
    /// GitHub is unreachable or answers unexpectedly.
    pub fn repository_status(
        &self,
        owner: &RepositoryOwner,
        name: &str,
    ) -> Result<RepositoryStatus, AppError> {
        validate_name(name)?;
        let login = match owner {
            RepositoryOwner::Account => self.verify()?.login,
            RepositoryOwner::Organization(login) => login.clone(),
        };
        validate_organization(&login)?;

        let path = format!("/repos/{login}/{name}");
        let body = match self.get_release_body(&path, MAX_LOOKUP_BYTES) {
            Ok(body) => body,
            Err(AppError::NotFound) => return Ok(RepositoryStatus::Missing),
            Err(AppError::AccessRequired) => {
                // That error covers 401 and 403: `/user` fails for the former.
                self.verify()?;
                return Err(missing_permission());
            }
            Err(error) => return Err(error),
        };
        let found: FoundRepository = serde_json::from_slice(&body).map_err(|error| {
            AppError::Internal(format!("unexpected repository payload: {error}"))
        })?;
        // GitHub redirects the old name of a renamed repository, which is free.
        if !found
            .full_name
            .eq_ignore_ascii_case(&format!("{login}/{name}"))
        {
            return Ok(RepositoryStatus::Missing);
        }
        Ok(RepositoryStatus::Exists {
            clone_url: found.clone_url,
        })
    }

    /// Creates an empty repository unless the name is already taken.
    ///
    /// At most one creation request is sent.
    ///
    /// # Errors
    ///
    /// Returns [`AppError::InvalidInput`] without any network traffic when the
    /// name or organization is not acceptable, or when GitHub refuses a name
    /// that is still free; [`AppError::Auth`] when the token is invalid or lacks
    /// permission; and another [`AppError`] when GitHub is unreachable or
    /// answers unexpectedly.
    pub fn create_repository(
        &self,
        owner: &RepositoryOwner,
        name: &str,
        private: bool,
    ) -> Result<CreationOutcome, AppError> {
        // The lookup validates both inputs before sending anything.
        if let RepositoryStatus::Exists { clone_url } = self.repository_status(owner, name)? {
            return Ok(CreationOutcome::Exists { clone_url });
        }
        let path = match owner {
            RepositoryOwner::Account => "/user/repos".to_owned(),
            RepositoryOwner::Organization(login) => format!("/orgs/{login}/repos"),
        };
        let payload = serde_json::to_string(&NewRepository {
            name,
            private,
            auto_init: false,
        })
        .map_err(|error| AppError::Internal(format!("could not encode the request: {error}")))?;

        let (status, body) = self.post_json(&path, &payload)?;
        if status == 422 {
            // The name may have been taken since the lookup.
            return match self.repository_status(owner, name)? {
                RepositoryStatus::Exists { clone_url } => Ok(CreationOutcome::Exists { clone_url }),
                RepositoryStatus::Missing => Err(AppError::InvalidInput(
                    "GitHub refused to create a repository with these settings".to_owned(),
                )),
            };
        }
        let body = body.map_err(|error| match error {
            // A rate-limited 403 arrives as a network error and stays one.
            AppError::Auth(_) if status == 403 => missing_permission(),
            error => error,
        })?;
        if status != 201 {
            return Err(AppError::Internal(format!(
                "GitHub responded with status {status} instead of creating the repository"
            )));
        }
        let repository = serde_json::from_str(&body).map_err(|error| {
            AppError::Internal(format!("unexpected repository creation payload: {error}"))
        })?;
        Ok(CreationOutcome::Created { repository })
    }
}

fn missing_permission() -> AppError {
    AppError::Auth(
        "the GitHub token lacks permission: private repositories need the 'repo' scope, \
         public ones 'public_repo' or 'repo', and organizations must allow you to create them"
            .to_owned(),
    )
}

/// Deliberately stricter than GitHub, which does not document its rules.
fn validate_name(name: &str) -> Result<(), AppError> {
    let allowed = |byte: u8| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'_' | b'-');
    if name.is_empty()
        || name.len() > MAX_NAME_LENGTH
        || !name.bytes().all(allowed)
        || matches!(name, "." | "..")
        || name.to_ascii_lowercase().ends_with(".git")
    {
        return Err(AppError::InvalidInput(
            "repository names use 1 to 100 letters, digits, '.', '_' or '-', \
             are not '.' or '..' and do not end in '.git'"
                .to_owned(),
        ));
    }
    Ok(())
}

/// Keeps a typed organization login from changing the request path.
fn validate_organization(login: &str) -> Result<(), AppError> {
    let allowed = |byte: u8| byte.is_ascii_alphanumeric() || matches!(byte, b'_' | b'-');
    if login.is_empty() || login.len() > MAX_NAME_LENGTH || !login.bytes().all(allowed) {
        return Err(AppError::InvalidInput(
            "invalid GitHub organization name".to_owned(),
        ));
    }
    Ok(())
}
