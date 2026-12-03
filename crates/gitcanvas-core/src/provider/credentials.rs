//! Provider-isolated credentials and operation-scoped Git authentication.

use git2::{Cred, CredentialType, Error as GitError, ErrorClass, ErrorCode};
use keyring::Entry;
use std::sync::Arc;

use crate::{error::AppError, provider::host::is_gitlab_com_https};

const GITHUB_SERVICE: &str = "dev.gitcanvas.github";
const GITLAB_SERVICE: &str = "dev.gitcanvas.gitlab";
const ACCOUNT: &str = "personal-access-token";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum OperationScope {
    Pull,
    Push,
    FetchTag,
    Clone,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
enum Provider {
    Github,
    Gitlab,
}

/// Provider whose fixed REST origin is eligible for a stored credential.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RestProvider {
    /// GitHub's `api.github.com` origin.
    Github,
    /// GitLab's `gitlab.com/api/v4` origin.
    Gitlab,
}

/// Builds the headers for an eligible REST request without sending it.
/// A missing provider entry leaves the request anonymous; storage failures are
/// returned without including the stored value in the error.
#[allow(dead_code)] // Consumed by the bounded REST client in the dependent MV-4 task.
pub(crate) fn prepare_rest_request(url: &str) -> Result<ureq::http::Request<()>, AppError> {
    prepare_rest_request_with(url, &*keyring_store())
}

#[allow(dead_code)] // Kept injectable so tests observe the same request preparation path.
fn prepare_rest_request_with(
    url: &str,
    store: &dyn SecretStore,
) -> Result<ureq::http::Request<()>, AppError> {
    let provider = rest_provider(url);
    let mut request = ureq::http::Request::builder()
        .uri(url)
        .body(())
        .map_err(|_| AppError::InvalidInput("invalid REST request URL".into()))?;
    let Some(provider) = provider else {
        return Ok(request);
    };
    let provider = match provider {
        RestProvider::Github => Provider::Github,
        RestProvider::Gitlab => Provider::Gitlab,
    };
    let token = match store.get(provider) {
        Ok(token) => normalize_token(&token)?.to_owned(),
        Err(keyring::Error::NoEntry) => return Ok(request),
        Err(_) => {
            return Err(AppError::Internal(
                "provider credential storage failed".into(),
            ))
        }
    };
    let (name, value) = match provider {
        Provider::Github => ("Authorization", format!("Bearer {token}")),
        Provider::Gitlab => ("PRIVATE-TOKEN", token),
    };
    let value = ureq::http::HeaderValue::from_str(&value)
        .map_err(|_| AppError::Auth("stored provider token is invalid".into()))?;
    request.headers_mut().insert(name, value);
    Ok(request)
}

trait SecretStore: Send + Sync {
    fn get(&self, provider: Provider) -> Result<String, keyring::Error>;
    fn set(&self, provider: Provider, value: &str) -> Result<(), keyring::Error>;
    fn delete(&self, provider: Provider) -> Result<(), keyring::Error>;
}

struct KeyringStore;

impl SecretStore for KeyringStore {
    fn get(&self, provider: Provider) -> Result<String, keyring::Error> {
        Entry::new(service(provider), ACCOUNT)?.get_password()
    }

    fn set(&self, provider: Provider, value: &str) -> Result<(), keyring::Error> {
        Entry::new(service(provider), ACCOUNT)?.set_password(value)
    }

    fn delete(&self, provider: Provider) -> Result<(), keyring::Error> {
        Entry::new(service(provider), ACCOUNT)?.delete_credential()
    }
}

fn service(provider: Provider) -> &'static str {
    match provider {
        Provider::Github => GITHUB_SERVICE,
        Provider::Gitlab => GITLAB_SERVICE,
    }
}

fn keyring_store() -> Arc<dyn SecretStore> {
    Arc::new(KeyringStore)
}

/// Trims a token and rejects a value that contains only whitespace.
///
/// # Errors
/// Returns [`AppError::InvalidInput`] when the trimmed token is empty.
pub fn normalize_token(token: &str) -> Result<&str, AppError> {
    let token = token.trim();
    if token.is_empty() {
        return Err(AppError::InvalidInput("the token cannot be empty".into()));
    }
    Ok(token)
}

/// Stores or replaces the GitHub personal access token.
///
/// # Errors
/// Returns an error when the token is blank or the system keychain rejects it.
pub fn store_github_token(token: &str) -> Result<(), AppError> {
    store_token_with(&*keyring_store(), Provider::Github, token)
}

/// Stores or replaces the GitLab personal access token.
///
/// # Errors
/// Returns an error when the token is blank or the system keychain rejects it.
pub fn store_gitlab_token(token: &str) -> Result<(), AppError> {
    store_token_with(&*keyring_store(), Provider::Gitlab, token)
}

fn store_token_with(
    store: &dyn SecretStore,
    provider: Provider,
    token: &str,
) -> Result<(), AppError> {
    store
        .set(provider, normalize_token(token)?)
        .map_err(AppError::from)
}

pub(crate) fn read_github_token() -> Result<String, AppError> {
    read_token(Provider::Github)
}
fn read_token(provider: Provider) -> Result<String, AppError> {
    read_token_with(&*keyring_store(), provider)
}

fn read_token_with(store: &dyn SecretStore, provider: Provider) -> Result<String, AppError> {
    let token = store.get(provider).map_err(AppError::from)?;
    normalize_token(&token)
        .map(str::to_owned)
        .map_err(|_| AppError::Auth("the stored provider token is empty".into()))
}

/// Reports whether a GitHub token is stored without revealing it.
///
/// # Errors
/// Returns an error when the system keychain cannot be read.
pub fn has_github_token() -> Result<bool, AppError> {
    has_token(Provider::Github)
}
/// Reports whether a GitLab token is stored without revealing it.
///
/// # Errors
/// Returns an error when the system keychain cannot be read.
pub fn has_gitlab_token() -> Result<bool, AppError> {
    has_token(Provider::Gitlab)
}

fn has_token(provider: Provider) -> Result<bool, AppError> {
    has_token_with(&*keyring_store(), provider)
}

fn has_token_with(store: &dyn SecretStore, provider: Provider) -> Result<bool, AppError> {
    match store.get(provider) {
        Ok(token) => Ok(!token.trim().is_empty()),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(error) => Err(AppError::from(error)),
    }
}

/// Removes the GitHub token; absence is successful.
///
/// # Errors
/// Returns an error when the system keychain refuses deletion.
pub fn delete_github_token() -> Result<(), AppError> {
    delete_token(Provider::Github)
}
/// Removes the GitLab token; absence is successful.
///
/// # Errors
/// Returns an error when the system keychain refuses deletion.
pub fn delete_gitlab_token() -> Result<(), AppError> {
    delete_token(Provider::Gitlab)
}

fn delete_token(provider: Provider) -> Result<(), AppError> {
    delete_token_with(&*keyring_store(), provider)
}

fn delete_token_with(store: &dyn SecretStore, provider: Provider) -> Result<(), AppError> {
    match store.delete(provider) {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(AppError::from(error)),
    }
}

/// Selects an eligible REST credential provider by canonical API host and path.
#[must_use]
pub fn rest_provider(url: &str) -> Option<RestProvider> {
    if exact_https_host(url, "api.github.com") {
        Some(RestProvider::Github)
    } else if is_gitlab_com_https(url)
        && (url == "https://gitlab.com/api/v4" || url.starts_with("https://gitlab.com/api/v4/"))
    {
        Some(RestProvider::Gitlab)
    } else {
        None
    }
}

fn permits_git_credential(scope: OperationScope, provider: Provider, url: &str) -> bool {
    match provider {
        Provider::Github => crate::github::credentials::is_github_https(url),
        Provider::Gitlab => scope == OperationScope::FetchTag && is_gitlab_com_https(url),
    }
}

trait CredentialFactory: Send + Sync {
    fn userpass(&self, username: &str, password: &str) -> Result<Cred, GitError>;
    fn ssh_agent(&self, username: &str) -> Result<Cred, GitError>;
}

struct LibgitCredentialFactory;

impl CredentialFactory for LibgitCredentialFactory {
    fn userpass(&self, username: &str, password: &str) -> Result<Cred, GitError> {
        Cred::userpass_plaintext(username, password)
    }

    fn ssh_agent(&self, username: &str) -> Result<Cred, GitError> {
        Cred::ssh_key_from_agent(username)
    }
}

fn exact_https_host(url: &str, expected: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    rest.split(['/', '?', '#'])
        .next()
        .unwrap_or_default()
        .eq_ignore_ascii_case(expected)
}

/// Builds a callback that offers only credentials permitted by this operation.
pub(crate) fn callback(
    scope: OperationScope,
) -> impl FnMut(&str, Option<&str>, CredentialType) -> Result<Cred, GitError> {
    callback_with_store(scope, keyring_store())
}

fn callback_with_store(
    scope: OperationScope,
    store: Arc<dyn SecretStore>,
) -> impl FnMut(&str, Option<&str>, CredentialType) -> Result<Cred, GitError> {
    callback_with_factory(scope, store, Arc::new(LibgitCredentialFactory))
}

fn callback_with_factory(
    scope: OperationScope,
    store: Arc<dyn SecretStore>,
    factory: Arc<dyn CredentialFactory>,
) -> impl FnMut(&str, Option<&str>, CredentialType) -> Result<Cred, GitError> {
    let mut offered_github = false;
    let mut offered_gitlab = false;
    let mut offered_ssh = false;
    move |url, username, allowed| {
        let github_host = permits_git_credential(scope, Provider::Github, url);
        let gitlab_host = permits_git_credential(scope, Provider::Gitlab, url);
        if allowed.contains(CredentialType::USER_PASS_PLAINTEXT) && github_host && !offered_github {
            offered_github = true;
            if let Ok(token) = read_token_with(&*store, Provider::Github) {
                return factory.userpass(&token, "");
            }
        }
        if allowed.contains(CredentialType::USER_PASS_PLAINTEXT) && gitlab_host && !offered_gitlab {
            offered_gitlab = true;
            if let Ok(token) = read_token_with(&*store, Provider::Gitlab) {
                let username = username.filter(|name| !name.is_empty()).unwrap_or("oauth2");
                return factory.userpass(username, &token);
            }
        }
        if allowed.contains(CredentialType::SSH_KEY) && !offered_ssh {
            offered_ssh = true;
            if let Some(username) = username {
                return factory.ssh_agent(username);
            }
        }
        Err(GitError::new(
            ErrorCode::Auth,
            ErrorClass::Http,
            "no usable credentials for this remote",
        ))
    }
}

#[cfg(test)]
mod tests {
    use std::{
        collections::HashMap,
        sync::{Arc, Mutex},
    };

    use git2::{CredentialType, ErrorCode};

    use super::{
        callback_with_store, delete_token_with, has_token_with, normalize_token,
        permits_git_credential, prepare_rest_request_with, read_token_with, rest_provider, service,
        store_token_with, OperationScope, Provider, RestProvider, SecretStore, ACCOUNT,
        GITHUB_SERVICE, GITLAB_SERVICE,
    };

    #[derive(Default)]
    struct MemoryStore(Mutex<HashMap<Provider, String>>);

    impl SecretStore for MemoryStore {
        fn get(&self, provider: Provider) -> Result<String, keyring::Error> {
            self.0
                .lock()
                .map_err(|_| keyring::Error::NoEntry)?
                .get(&provider)
                .cloned()
                .ok_or(keyring::Error::NoEntry)
        }
        fn set(&self, provider: Provider, value: &str) -> Result<(), keyring::Error> {
            self.0
                .lock()
                .map_err(|_| keyring::Error::NoEntry)?
                .insert(provider, value.to_owned());
            Ok(())
        }
        fn delete(&self, provider: Provider) -> Result<(), keyring::Error> {
            self.0
                .lock()
                .map_err(|_| keyring::Error::NoEntry)?
                .remove(&provider);
            Ok(())
        }
    }

    #[derive(Default)]
    struct SpyFactory(Mutex<Vec<(String, String)>>);

    impl super::CredentialFactory for SpyFactory {
        fn userpass(&self, username: &str, password: &str) -> Result<git2::Cred, git2::Error> {
            self.0
                .lock()
                .unwrap()
                .push((username.to_owned(), password.to_owned()));
            git2::Cred::userpass_plaintext(username, password)
        }
        fn ssh_agent(&self, username: &str) -> Result<git2::Cred, git2::Error> {
            self.0
                .lock()
                .unwrap()
                .push((username.to_owned(), "<ssh>".into()));
            git2::Cred::username(username)
        }
    }

    #[test]
    fn provider_tokens_are_isolated_and_deleted_independently() {
        assert_eq!(service(Provider::Github), GITHUB_SERVICE);
        assert_eq!(service(Provider::Gitlab), GITLAB_SERVICE);
        assert_eq!(ACCOUNT, "personal-access-token");
        let store = MemoryStore::default();
        store_token_with(&store, Provider::Github, " github-secret ").unwrap();
        store_token_with(&store, Provider::Gitlab, "gitlab-secret").unwrap();
        assert_eq!(
            read_token_with(&store, Provider::Github).unwrap(),
            "github-secret"
        );
        assert_eq!(
            read_token_with(&store, Provider::Gitlab).unwrap(),
            "gitlab-secret"
        );
        delete_token_with(&store, Provider::Gitlab).unwrap();
        assert!(!has_token_with(&store, Provider::Gitlab).unwrap());
        assert!(has_token_with(&store, Provider::Github).unwrap());
    }

    #[test]
    fn token_normalization_and_storage_failures_keep_their_contract() {
        assert_eq!(
            normalize_token("  synthetic-token\n").unwrap(),
            "synthetic-token"
        );
        assert!(matches!(
            normalize_token(" \t\n"),
            Err(crate::error::AppError::InvalidInput(_))
        ));
        assert!(matches!(
            has_token_with(&FailingStore, Provider::Github),
            Err(crate::error::AppError::Internal(_))
        ));
    }

    struct FailingStore;

    impl SecretStore for FailingStore {
        fn get(&self, _provider: Provider) -> Result<String, keyring::Error> {
            Err(keyring::Error::BadEncoding(vec![0xff]))
        }
        fn set(&self, _provider: Provider, _value: &str) -> Result<(), keyring::Error> {
            Err(keyring::Error::BadEncoding(vec![0xff]))
        }
        fn delete(&self, _provider: Provider) -> Result<(), keyring::Error> {
            Err(keyring::Error::BadEncoding(vec![0xff]))
        }
    }

    #[test]
    fn callback_offers_only_fetch_tag_gitlab_credentials_once_then_auth_fails() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Gitlab, "synthetic-gitlab-secret").unwrap();
        let mut callback = callback_with_store(OperationScope::FetchTag, store);
        let credential = callback(
            "https://gitlab.com/a/b.git",
            Some("git-user"),
            CredentialType::USER_PASS_PLAINTEXT,
        )
        .unwrap();
        assert!(credential.has_username());
        let Err(error) = callback(
            "https://gitlab.com/a/b.git",
            Some("git-user"),
            CredentialType::USER_PASS_PLAINTEXT,
        ) else {
            panic!("credential attempt should be exhausted");
        };
        assert_eq!(error.code(), ErrorCode::Auth);
    }

    #[test]
    fn callback_factory_observes_effective_gitlab_credentials_and_exhaustion() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "github-synthetic").unwrap();
        store_token_with(&*store, Provider::Gitlab, "gitlab-synthetic").unwrap();
        let factory = Arc::new(SpyFactory::default());
        let mut callback =
            super::callback_with_factory(OperationScope::FetchTag, store, factory.clone());
        callback(
            "https://gitlab.com/a/b.git",
            Some(""),
            CredentialType::USER_PASS_PLAINTEXT,
        )
        .unwrap();
        assert_eq!(
            *factory.0.lock().unwrap(),
            vec![("oauth2".into(), "gitlab-synthetic".into())]
        );
        assert!(callback(
            "https://gitlab.com/a/b.git",
            Some("user"),
            CredentialType::USER_PASS_PLAINTEXT
        )
        .is_err());
        assert_eq!(factory.0.lock().unwrap().len(), 1);
    }

    #[test]
    fn fetch_tag_callback_uses_explicit_gitlab_username_and_password() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "github-synthetic").unwrap();
        store_token_with(&*store, Provider::Gitlab, "gitlab-synthetic").unwrap();
        for (username, expected) in [
            (Some("alice"), "alice"),
            (None, "oauth2"),
            (Some(""), "oauth2"),
        ] {
            let factory = Arc::new(SpyFactory::default());
            let mut callback = super::callback_with_factory(
                OperationScope::FetchTag,
                store.clone(),
                factory.clone(),
            );
            callback(
                "https://gitlab.com/group/project.git",
                username,
                CredentialType::USER_PASS_PLAINTEXT,
            )
            .unwrap();
            assert_eq!(
                *factory.0.lock().unwrap(),
                vec![(expected.to_owned(), "gitlab-synthetic".to_owned())]
            );
        }
    }

    #[test]
    fn github_callback_delivers_only_github_pat_for_each_allowed_scope() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "github-synthetic").unwrap();
        store_token_with(&*store, Provider::Gitlab, "gitlab-synthetic").unwrap();
        for scope in [
            OperationScope::Pull,
            OperationScope::Push,
            OperationScope::Clone,
            OperationScope::FetchTag,
        ] {
            let factory = Arc::new(SpyFactory::default());
            let mut callback = super::callback_with_factory(scope, store.clone(), factory.clone());
            callback(
                "https://github.com/group/project.git",
                Some("git"),
                CredentialType::USER_PASS_PLAINTEXT,
            )
            .unwrap();
            assert_eq!(
                *factory.0.lock().unwrap(),
                vec![("github-synthetic".to_owned(), String::new())]
            );
        }
    }

    #[test]
    fn rejected_git_hosts_do_not_read_provider_secrets_or_call_credential_factory() {
        struct ObservedStore {
            reads: Arc<Mutex<usize>>,
        }
        impl SecretStore for ObservedStore {
            fn get(&self, _provider: Provider) -> Result<String, keyring::Error> {
                *self.reads.lock().unwrap() += 1;
                Ok("synthetic-secret".into())
            }
            fn set(&self, _provider: Provider, _value: &str) -> Result<(), keyring::Error> {
                unreachable!()
            }
            fn delete(&self, _provider: Provider) -> Result<(), keyring::Error> {
                unreachable!()
            }
        }
        let reads = Arc::new(Mutex::new(0));
        let store = Arc::new(ObservedStore {
            reads: reads.clone(),
        });
        for scope in [
            OperationScope::Pull,
            OperationScope::Push,
            OperationScope::Clone,
            OperationScope::FetchTag,
        ] {
            for url in [
                "http://github.com/group/project",
                "https://user@github.com/group/project",
                "https://github.com:443/group/project",
                "https://sub.github.com/group/project",
                "https://example.com/group/project",
                "http://gitlab.com/group/project",
                "https://user@gitlab.com/group/project",
                "https://gitlab.com:443/group/project",
                "https://sub.gitlab.com/group/project",
                "https://example.com/group/project",
            ] {
                let factory = Arc::new(SpyFactory::default());
                let mut callback =
                    super::callback_with_factory(scope, store.clone(), factory.clone());
                let _ = callback(url, Some("git"), CredentialType::USER_PASS_PLAINTEXT);
                assert_eq!(*reads.lock().unwrap(), 0, "read secret for {url}");
                assert!(
                    factory.0.lock().unwrap().is_empty(),
                    "built credential for {url}"
                );
            }
        }
    }

    #[test]
    fn callback_scopes_and_ssh_fallback_remain_restricted() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "synthetic-github-secret").unwrap();
        store_token_with(&*store, Provider::Gitlab, "synthetic-gitlab-secret").unwrap();
        let mut pull = callback_with_store(OperationScope::Pull, store.clone());
        assert!(pull(
            "https://gitlab.com/a/b.git",
            Some("git-user"),
            CredentialType::USER_PASS_PLAINTEXT
        )
        .is_err());
        let ssh = pull(
            "git@github.com:a/b.git",
            Some("git"),
            CredentialType::SSH_KEY,
        )
        .unwrap();
        assert!(ssh.has_username());
        for scope in [OperationScope::Push, OperationScope::Clone] {
            let mut callback = callback_with_store(scope, store.clone());
            assert!(callback(
                "https://gitlab.com/a/b.git",
                Some("git-user"),
                CredentialType::USER_PASS_PLAINTEXT
            )
            .is_err());
        }
        let mut gitlab = callback_with_store(OperationScope::FetchTag, store);
        assert!(gitlab(
            "https://gitlab.com.evil/a/b",
            Some("git-user"),
            CredentialType::USER_PASS_PLAINTEXT
        )
        .is_err());
    }

    #[test]
    fn rest_credentials_are_selected_by_exact_api_origin_and_path() {
        assert_eq!(
            rest_provider("https://api.github.com/repos/a/b"),
            Some(RestProvider::Github)
        );
        assert_eq!(
            rest_provider("https://gitlab.com/api/v4/projects/x"),
            Some(RestProvider::Gitlab)
        );
        for rejected in [
            "http://api.github.com/repos/a/b",
            "https://user@api.github.com/repos/a",
            "https://api.github.com:443/repos/a",
            "https://sub.api.github.com/repos/a",
            "https://gitlab.com.evil/api/v4",
            "https://gitlab.com/api/v3/projects/x",
            "https://gitlab.com/api/v40/projects/x",
            "https://gitlab.com/projects/x",
            "https://gitlab.com:443/api/v4/projects/x",
        ] {
            assert_eq!(rest_provider(rejected), None, "accepted {rejected}");
        }

        let store = MemoryStore::default();
        store_token_with(&store, Provider::Github, "synthetic-github-secret").unwrap();
        assert_eq!(
            rest_provider("https://gitlab.com/api/v4/projects/x"),
            Some(RestProvider::Gitlab)
        );
        assert!(read_token_with(&store, Provider::Gitlab).is_err());
        let response = crate::github::api::GitHubAccount {
            login: "synthetic-account".to_owned(),
            name: Some("Synthetic Account".to_owned()),
        };
        let serialized = serde_json::to_string(&response).unwrap();
        assert!(!serialized.contains("synthetic-github-secret"));
    }

    #[test]
    fn prepared_rest_requests_use_only_the_matching_provider_secret() {
        let store = MemoryStore::default();
        store_token_with(&store, Provider::Github, "github-synthetic").unwrap();
        store_token_with(&store, Provider::Gitlab, "gitlab-synthetic").unwrap();
        let github = prepare_rest_request_with("https://api.github.com/repos/a/b", &store).unwrap();
        assert_eq!(github.uri().to_string(), "https://api.github.com/repos/a/b");
        assert_eq!(github.headers()["Authorization"], "Bearer github-synthetic");
        assert!(!github.headers().contains_key("PRIVATE-TOKEN"));
        let gitlab =
            prepare_rest_request_with("https://gitlab.com/api/v4/projects", &store).unwrap();
        assert_eq!(gitlab.headers()["PRIVATE-TOKEN"], "gitlab-synthetic");
        assert!(!gitlab.headers().contains_key("Authorization"));
        let anonymous = prepare_rest_request_with(
            "https://gitlab.com/api/v4/projects",
            &MemoryStore::default(),
        )
        .unwrap();
        assert!(anonymous.headers().is_empty());

        let only_github = MemoryStore::default();
        store_token_with(&only_github, Provider::Github, "github-only").unwrap();
        let gitlab_request =
            prepare_rest_request_with("https://gitlab.com/api/v4/projects", &only_github).unwrap();
        assert!(gitlab_request.headers().is_empty());
        let only_gitlab = MemoryStore::default();
        store_token_with(&only_gitlab, Provider::Gitlab, "gitlab-only").unwrap();
        let github_request =
            prepare_rest_request_with("https://api.github.com/repos/a/b", &only_gitlab).unwrap();
        assert!(github_request.headers().is_empty());
    }

    #[test]
    fn rejected_rest_urls_skip_storage_and_storage_errors_do_not_echo_values() {
        struct ObservedStore {
            reads: Arc<Mutex<usize>>,
            fail: bool,
        }
        impl SecretStore for ObservedStore {
            fn get(&self, _provider: Provider) -> Result<String, keyring::Error> {
                *self.reads.lock().unwrap() += 1;
                if self.fail {
                    Err(keyring::Error::BadEncoding(b"synthetic-secret".to_vec()))
                } else {
                    Ok("synthetic-secret".into())
                }
            }
            fn set(&self, _provider: Provider, _value: &str) -> Result<(), keyring::Error> {
                unreachable!()
            }
            fn delete(&self, _provider: Provider) -> Result<(), keyring::Error> {
                unreachable!()
            }
        }
        let reads = Arc::new(Mutex::new(0));
        let store = ObservedStore {
            reads: reads.clone(),
            fail: false,
        };
        for url in [
            "http://api.github.com/repos/a/b",
            "https://user@api.github.com/repos/a/b",
            "https://api.github.com:443/repos/a/b",
            "https://sub.api.github.com/repos/a/b",
            "https://gitlab.com/api/v40/projects",
            "https://gitlab.com/projects",
        ] {
            let request = prepare_rest_request_with(url, &store).unwrap();
            assert!(request.headers().is_empty(), "credential attached to {url}");
        }
        assert_eq!(*reads.lock().unwrap(), 0);

        let failing = ObservedStore { reads, fail: true };
        let error = prepare_rest_request_with("https://api.github.com/repos/a/b", &failing)
            .unwrap_err()
            .to_string();
        assert!(!error.contains("synthetic-secret"));
    }

    #[test]
    fn callback_offers_ssh_fallback_once_after_pat_then_exhausts_authentication() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "github-synthetic").unwrap();
        let factory = Arc::new(SpyFactory::default());
        let mut callback =
            super::callback_with_factory(OperationScope::Pull, store, factory.clone());
        callback(
            "https://github.com/group/project.git",
            Some("git"),
            CredentialType::USER_PASS_PLAINTEXT,
        )
        .unwrap();
        callback(
            "git@github.com:group/project.git",
            Some("git"),
            CredentialType::SSH_KEY,
        )
        .unwrap();
        let Err(error) = callback(
            "git@github.com:group/project.git",
            Some("git"),
            CredentialType::SSH_KEY,
        ) else {
            panic!("SSH fallback should have been exhausted");
        };
        assert_eq!(error.code(), ErrorCode::Auth);
        assert_eq!(
            *factory.0.lock().unwrap(),
            vec![
                ("github-synthetic".into(), String::new()),
                ("git".into(), "<ssh>".into())
            ]
        );
    }

    #[test]
    fn callback_rejects_credential_types_outside_its_supported_methods() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "github-synthetic").unwrap();
        store_token_with(&*store, Provider::Gitlab, "gitlab-synthetic").unwrap();
        let factory = Arc::new(SpyFactory::default());
        let mut callback =
            super::callback_with_factory(OperationScope::Pull, store, factory.clone());

        for unsupported in [
            CredentialType::USERNAME,
            CredentialType::SSH_MEMORY,
            CredentialType::SSH_CUSTOM,
            CredentialType::SSH_INTERACTIVE,
            CredentialType::DEFAULT,
        ] {
            let Err(error) = callback(
                "https://github.com/group/project.git",
                Some("git"),
                unsupported,
            ) else {
                panic!("unsupported credential type must not produce a credential");
            };
            assert_eq!(error.code(), ErrorCode::Auth);
        }
        assert!(factory.0.lock().unwrap().is_empty());
    }

    #[test]
    fn callback_does_not_reoffer_pat_or_ssh_after_both_are_exhausted() {
        let store = Arc::new(MemoryStore::default());
        store_token_with(&*store, Provider::Github, "github-synthetic").unwrap();
        let factory = Arc::new(SpyFactory::default());
        let mut callback =
            super::callback_with_factory(OperationScope::Pull, store, factory.clone());

        callback(
            "https://github.com/group/project.git",
            Some("git"),
            CredentialType::USER_PASS_PLAINTEXT,
        )
        .unwrap();
        callback(
            "git@github.com:group/project.git",
            Some("git"),
            CredentialType::SSH_KEY,
        )
        .unwrap();

        let Err(error) = callback(
            "git@github.com:group/project.git",
            Some("git"),
            CredentialType::USER_PASS_PLAINTEXT | CredentialType::SSH_KEY,
        ) else {
            panic!("exhausted PAT and SSH methods must return authentication failure");
        };
        assert_eq!(error.code(), ErrorCode::Auth);
        assert_eq!(
            *factory.0.lock().unwrap(),
            vec![
                ("github-synthetic".into(), String::new()),
                ("git".into(), "<ssh>".into())
            ]
        );
    }

    #[test]
    fn git_callback_scope_never_crosses_provider_boundaries() {
        for scope in [
            OperationScope::Pull,
            OperationScope::Push,
            OperationScope::Clone,
        ] {
            assert!(permits_git_credential(
                scope,
                Provider::Github,
                "https://github.com/a/b.git"
            ));
            assert!(!permits_git_credential(
                scope,
                Provider::Gitlab,
                "https://gitlab.com/a/b.git"
            ));
        }
        assert!(permits_git_credential(
            OperationScope::FetchTag,
            Provider::Gitlab,
            "https://gitlab.com/a/b.git"
        ));
        for rejected in [
            "http://gitlab.com/a/b",
            "https://user@gitlab.com/a/b",
            "https://gitlab.com:443/a/b",
            "https://sub.gitlab.com/a/b",
            "https://example.com/a/b",
        ] {
            assert!(!permits_git_credential(
                OperationScope::FetchTag,
                Provider::Gitlab,
                rejected
            ));
        }
        assert!(!permits_git_credential(
            OperationScope::FetchTag,
            Provider::Github,
            "https://gitlab.com/a/b.git"
        ));
    }
}
