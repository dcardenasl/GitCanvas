//! Creating and connecting repositories.
//!
//! Initializing a folder, adding its `origin`, creating the GitHub repository
//! and the first push. The git and GitHub logic lives in `gitcanvas_core`; this
//! layer authorizes paths and carries the request across. No token crosses the
//! IPC boundary: it is read inside the core client and never returned.
//!
//! Each command delegates to a function that takes the allowlist and a plain
//! path, so the rules below are testable without a running application.

use gitcanvas_core::{
    actions::{self, ConfirmedPushOutcome},
    error::AppError,
    github::{
        api::GitHubClient,
        create::{CreatedRepository, CreationOutcome, RepositoryOwner, RepositoryOwners},
    },
    repo_setup::{self, ConnectOutcome, InitOutcome, PushPlan, RemoteSetup},
    repository::ActiveRepo,
    write_lock::with_repository_write_lock,
};
use serde::Serialize;
use specta::Type;
use std::path::Path;

use super::{
    repo_access::{with_repo, AllowedRepos},
    runtime::{credential_read, read, write},
};

/// What asking to create a repository ended in.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(tag = "status")]
pub enum CreateRepositoryOutcome {
    /// GitHub created the repository and it was connected as `origin`.
    Created {
        /// The new repository, as GitHub described it.
        repository: CreatedRepository,
        /// What connecting `origin` did.
        origin: ConnectOutcome,
    },
    /// The name was taken; nothing was created and nothing was connected.
    /// Connecting the returned address is the next step.
    AlreadyExists {
        /// HTTPS address of the existing repository.
        clone_url: String,
    },
}

/// A failed creation, with the address to connect when the repository exists.
///
/// `clone_url` is set when GitHub created the repository but the local step
/// failed. Connecting that address does not create anything, and asking to
/// create again finds the repository instead of making another.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
pub struct CreateRepositoryError {
    /// Why the operation failed.
    pub error: AppError,
    /// Address of the repository GitHub already created, if it did.
    pub clone_url: Option<String>,
}

impl From<AppError> for CreateRepositoryError {
    fn from(error: AppError) -> Self {
        Self {
            error,
            clone_url: None,
        }
    }
}

/// Initializes a folder as a repository and authorizes it like an opened one.
fn init_repository_at(allowed: &AllowedRepos, path: &str) -> Result<InitOutcome, AppError> {
    let outcome = repo_setup::init_repository(Path::new(path))?;
    allowed.allow(&ActiveRepo::validate(path)?)?;
    Ok(outcome)
}

/// Adds `url` as `origin` of an authorized repository.
fn connect_origin_at(
    allowed: &AllowedRepos,
    path: &str,
    url: &str,
) -> Result<ConnectOutcome, AppError> {
    with_repo(allowed, path, |active| {
        repo_setup::connect_origin(active, url)
    })
}

/// Reads the remote setup of an authorized repository.
fn get_remote_setup_at(allowed: &AllowedRepos, path: &str) -> Result<RemoteSetup, AppError> {
    with_repo(allowed, path, repo_setup::get_remote_setup)
}

/// Pushes the current branch of an authorized repository and sets its upstream.
fn push_first_at(
    allowed: &AllowedRepos,
    path: &str,
    plan: &PushPlan,
) -> Result<ConfirmedPushOutcome, AppError> {
    with_repo(allowed, path, |active| {
        with_repository_write_lock(active, || actions::push_confirmed(active, plan))
    })
}

/// Creates the remote with `create` and connects it to an authorized repository.
///
/// The path is checked before `create` runs, so an unauthorized request never
/// reaches GitHub. When connecting fails after the repository was created, the
/// error carries its `clone_url`: the caller connects that address, and asking
/// again finds the repository instead of creating another.
fn create_and_connect(
    allowed: &AllowedRepos,
    path: &str,
    create: impl FnOnce() -> Result<CreationOutcome, AppError>,
) -> Result<CreateRepositoryOutcome, CreateRepositoryError> {
    with_repo(allowed, path, |_| Ok(()))?;
    match create()? {
        CreationOutcome::Exists { clone_url } => {
            Ok(CreateRepositoryOutcome::AlreadyExists { clone_url })
        }
        CreationOutcome::Created { repository } => {
            match connect_origin_at(allowed, path, &repository.clone_url) {
                Ok(origin) => Ok(CreateRepositoryOutcome::Created { repository, origin }),
                Err(error) => Err(CreateRepositoryError {
                    error,
                    clone_url: Some(repository.clone_url),
                }),
            }
        }
    }
}

/// Turns a folder into a repository with no commits and authorizes it.
#[tauri::command]
#[specta::specta]
pub async fn init_repository(
    path: String,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<InitOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("init_repository", move || {
        init_repository_at(&allowed, &path)
    })
    .await
}

/// Adds `origin` to a repository that has none; reports the existing one otherwise.
#[tauri::command]
#[specta::specta]
pub async fn connect_origin(
    path: String,
    url: String,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<ConnectOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("connect_origin", move || {
        connect_origin_at(&allowed, &path, &url)
    })
    .await
}

/// Reads the current branch and safe remote destination for the active project.
#[tauri::command]
#[specta::specta]
pub async fn get_remote_setup(
    path: String,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<RemoteSetup, AppError> {
    let allowed = allowed.inner().clone();
    read("get_remote_setup", move || {
        get_remote_setup_at(&allowed, &path)
    })
    .await
}

/// Lists where the stored token can create a repository. Nothing is kept.
#[tauri::command]
#[specta::specta]
pub async fn github_repository_owners() -> Result<RepositoryOwners, AppError> {
    credential_read("github_repository_owners", || {
        GitHubClient::from_stored_token()?.repository_owners()
    })
    .await
}

/// Creates an empty GitHub repository and connects it as `origin`.
///
/// The creation request is sent at most once and never retried.
#[tauri::command]
#[specta::specta]
pub async fn create_github_repository(
    path: String,
    owner: RepositoryOwner,
    name: String,
    is_private: bool,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<CreateRepositoryOutcome, CreateRepositoryError> {
    let allowed = allowed.inner().clone();
    write("create_github_repository", move || {
        Ok(create_and_connect(&allowed, &path, || {
            GitHubClient::from_stored_token()?.create_repository(&owner, &name, is_private)
        }))
    })
    .await
    .map_err(CreateRepositoryError::from)?
}

/// Pushes the current branch to `origin` and makes it the upstream.
#[tauri::command]
#[specta::specta]
pub async fn push_first(
    path: String,
    plan: PushPlan,
    allowed: tauri::State<'_, AllowedRepos>,
) -> Result<ConfirmedPushOutcome, AppError> {
    let allowed = allowed.inner().clone();
    write("push_first", move || push_first_at(&allowed, &path, &plan)).await
}

#[cfg(test)]
mod tests {
    use super::{
        connect_origin_at, create_and_connect, get_remote_setup_at, init_repository_at,
        push_first_at, CreateRepositoryOutcome,
    };
    use crate::commands::repo_access::{with_repo, AllowedRepos};
    use git2::Repository;
    use gitcanvas_core::{
        error::AppError,
        github::create::{CreatedRepository, CreationOutcome},
    };
    use std::cell::Cell;

    const URL: &str = "https://github.com/acme/demo.git";

    #[test]
    fn remote_setup_rejects_a_repository_that_was_not_opened() {
        let directory = tempfile::tempdir().unwrap();
        Repository::init(directory.path()).unwrap();
        let allowed = AllowedRepos::default();
        assert!(get_remote_setup_at(&allowed, directory.path().to_str().unwrap()).is_err());
    }

    #[test]
    fn remote_setup_reads_an_authorized_repository() {
        let directory = tempfile::tempdir().unwrap();
        Repository::init(directory.path()).unwrap();
        let active = gitcanvas_core::repository::ActiveRepo::validate(directory.path()).unwrap();
        let allowed = AllowedRepos::default();
        allowed.allow(&active).unwrap();
        let setup = get_remote_setup_at(&allowed, directory.path().to_str().unwrap()).unwrap();
        assert_eq!(setup.root, active.path().to_str().unwrap());
    }

    fn created(clone_url: &str) -> CreationOutcome {
        CreationOutcome::Created {
            repository: CreatedRepository {
                name: "demo".to_owned(),
                full_name: "acme/demo".to_owned(),
                clone_url: clone_url.to_owned(),
            },
        }
    }

    #[test]
    fn unauthorized_paths_are_rejected() {
        let directory = tempfile::tempdir().unwrap();
        Repository::init(directory.path()).unwrap();
        let path = directory.path().to_str().unwrap();
        let allowed = AllowedRepos::default();

        let connect = connect_origin_at(&allowed, path, URL);
        assert!(matches!(connect, Err(AppError::InvalidRepository(_))));
        assert!(Repository::open(directory.path())
            .unwrap()
            .find_remote("origin")
            .is_err());

        let push = push_first_at(
            &allowed,
            path,
            &gitcanvas_core::repo_setup::PushPlan {
                root: path.to_owned(),
                mode: gitcanvas_core::repo_setup::PushMode::First,
                branch: "main".to_owned(),
                tip: "0".repeat(40),
                remote: "origin".to_owned(),
                target_ref: "refs/heads/main".to_owned(),
                push_url: URL.to_owned(),
            },
        );
        assert!(matches!(push, Err(AppError::InvalidRepository(_))));

        let requests = Cell::new(0);
        let create = create_and_connect(&allowed, path, || {
            requests.set(requests.get() + 1);
            Ok(created(URL))
        });
        assert!(matches!(
            create,
            Err(error) if matches!(error.error, AppError::InvalidRepository(_))
                && error.clone_url.is_none()
        ));
        assert_eq!(
            requests.get(),
            0,
            "an unauthorized path must not reach GitHub"
        );

        // Initializing is what grants access, and only to the folder it created.
        let folder = tempfile::tempdir().unwrap();
        let folder_path = folder.path().to_str().unwrap();
        assert!(with_repo(&allowed, folder_path, |_| Ok(())).is_err());
        init_repository_at(&allowed, folder_path).unwrap();
        assert!(with_repo(&allowed, folder_path, |_| Ok(())).is_ok());
        assert!(connect_origin_at(&allowed, folder_path, URL).is_ok());
        assert!(with_repo(&allowed, path, |_| Ok(())).is_err());
    }

    #[test]
    fn connect_failure_after_create_does_not_recreate() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().to_str().unwrap();
        let allowed = AllowedRepos::default();
        init_repository_at(&allowed, path).unwrap();
        let posts = Cell::new(0);

        // GitHub created the repository, but the address cannot be connected.
        let bad = "ftp://github.com/acme/demo.git";
        let first = create_and_connect(&allowed, path, || {
            posts.set(posts.get() + 1);
            Ok(created(bad))
        })
        .unwrap_err();
        assert!(matches!(first.error, AppError::InvalidInput(_)));
        assert_eq!(first.clone_url.as_deref(), Some(bad));
        assert_eq!(posts.get(), 1);

        // Asking again finds the repository: the core looks before it posts.
        let retry = create_and_connect(&allowed, path, || {
            Ok(CreationOutcome::Exists {
                clone_url: URL.to_owned(),
            })
        })
        .unwrap();
        assert_eq!(
            retry,
            CreateRepositoryOutcome::AlreadyExists {
                clone_url: URL.to_owned()
            }
        );
        assert_eq!(posts.get(), 1, "the retry must not send another POST");

        // Connecting the preserved address finishes the job.
        assert!(connect_origin_at(&allowed, path, URL).is_ok());
    }

    #[test]
    fn creation_connects_origin_on_success() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().to_str().unwrap();
        let allowed = AllowedRepos::default();
        init_repository_at(&allowed, path).unwrap();

        let outcome = create_and_connect(&allowed, path, || Ok(created(URL))).unwrap();

        assert!(matches!(outcome, CreateRepositoryOutcome::Created { .. }));
        let repository = Repository::open(directory.path()).unwrap();
        assert_eq!(
            repository.find_remote("origin").unwrap().url().unwrap(),
            URL
        );
    }
}
