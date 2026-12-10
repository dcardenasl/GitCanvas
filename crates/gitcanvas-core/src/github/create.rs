//! Creating an empty repository on GitHub.
//!
//! The repository is created without a README, licence or `.gitignore`, so a
//! local history can be pushed to it as it is. Inputs are validated before any
//! request, because both the owner and the name end up in what is sent.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::{error::AppError, github::api::GitHubClient};

/// Longest repository name accepted locally.
const MAX_NAME_LENGTH: usize = 100;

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

#[derive(Serialize)]
struct NewRepository<'a> {
    name: &'a str,
    private: bool,
    auto_init: bool,
}

impl GitHubClient {
    /// Creates an empty repository, sending at most one request.
    ///
    /// # Errors
    ///
    /// Returns [`AppError::InvalidInput`] without any network traffic when the
    /// name or organization is not acceptable, and another [`AppError`] when
    /// GitHub rejects the request, is unreachable or answers unexpectedly.
    pub fn create_repository(
        &self,
        owner: &RepositoryOwner,
        name: &str,
        private: bool,
    ) -> Result<CreatedRepository, AppError> {
        validate_name(name)?;
        let path = match owner {
            RepositoryOwner::Account => "/user/repos".to_owned(),
            RepositoryOwner::Organization(login) => {
                validate_organization(login)?;
                format!("/orgs/{login}/repos")
            }
        };
        let payload = serde_json::to_string(&NewRepository {
            name,
            private,
            auto_init: false,
        })
        .map_err(|error| AppError::Internal(format!("could not encode the request: {error}")))?;

        let (status, body) = self.post_json(&path, &payload)?;
        let body = body?;
        if status != 201 {
            return Err(AppError::Internal(format!(
                "GitHub responded with status {status} instead of creating the repository"
            )));
        }
        serde_json::from_str(&body).map_err(|error| {
            AppError::Internal(format!("unexpected repository creation payload: {error}"))
        })
    }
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
