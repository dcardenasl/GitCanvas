//! Provider-isolated credentials and operation-scoped Git authentication.

use git2::{Cred, CredentialType, Error as GitError, ErrorClass, ErrorCode};
#[cfg(not(feature = "e2e"))]
use keyring::Entry;
use std::sync::Arc;

use crate::{error::AppError, provider::host::is_gitlab_com_https};

// Only the system keyring backend names its entries; E2E builds keep them in memory.
#[cfg_attr(feature = "e2e", allow(dead_code))]
const GITHUB_SERVICE: &str = "dev.gitcanvas.github";
#[cfg_attr(feature = "e2e", allow(dead_code))]
const GITLAB_SERVICE: &str = "dev.gitcanvas.gitlab";
#[cfg_attr(feature = "e2e", allow(dead_code))]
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
    let mut value = ureq::http::HeaderValue::from_str(&value)
        .map_err(|_| AppError::Auth("stored provider token is invalid".into()))?;
    // Keeps the secret out of any `Debug` rendering of the request.
    value.set_sensitive(true);
    request.headers_mut().insert(name, value);
    Ok(request)
}

trait SecretStore: Send + Sync {
    fn get(&self, provider: Provider) -> Result<String, keyring::Error>;
    fn set(&self, provider: Provider, value: &str) -> Result<(), keyring::Error>;
    fn delete(&self, provider: Provider) -> Result<(), keyring::Error>;
}

#[cfg(not(feature = "e2e"))]
struct KeyringStore;

#[cfg(not(feature = "e2e"))]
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

#[cfg_attr(feature = "e2e", allow(dead_code))]
fn service(provider: Provider) -> &'static str {
    match provider {
        Provider::Github => GITHUB_SERVICE,
        Provider::Gitlab => GITLAB_SERVICE,
    }
}

/// Backing store kind selected at compile time.
#[cfg(not(feature = "e2e"))]
#[cfg_attr(not(test), allow(dead_code))]
const STORE_BACKEND: &str = "keyring";
#[cfg(feature = "e2e")]
#[cfg_attr(not(test), allow(dead_code))]
const STORE_BACKEND: &str = "memory";

/// Process-wide store used by E2E builds so a rebuilt, re-signed binary never
/// triggers a system keychain permission prompt.
#[cfg(feature = "e2e")]
static E2E_ENTRIES: std::sync::Mutex<Option<std::collections::HashMap<Provider, String>>> =
    std::sync::Mutex::new(None);

#[cfg(feature = "e2e")]
struct E2eMemoryStore;

#[cfg(feature = "e2e")]
impl E2eMemoryStore {
    fn with<R>(f: impl FnOnce(&mut std::collections::HashMap<Provider, String>) -> R) -> R {
        let mut guard = E2E_ENTRIES
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        f(guard.get_or_insert_with(std::collections::HashMap::new))
    }
}

#[cfg(feature = "e2e")]
impl SecretStore for E2eMemoryStore {
    fn get(&self, provider: Provider) -> Result<String, keyring::Error> {
        Self::with(|entries| entries.get(&provider).cloned()).ok_or(keyring::Error::NoEntry)
    }

    fn set(&self, provider: Provider, value: &str) -> Result<(), keyring::Error> {
        Self::with(|entries| entries.insert(provider, value.to_owned()));
        Ok(())
    }

    fn delete(&self, provider: Provider) -> Result<(), keyring::Error> {
        Self::with(|entries| entries.remove(&provider))
            .map(|_| ())
            .ok_or(keyring::Error::NoEntry)
    }
}

#[cfg(not(feature = "e2e"))]
fn keyring_store() -> Arc<dyn SecretStore> {
    Arc::new(KeyringStore)
}

#[cfg(feature = "e2e")]
fn keyring_store() -> Arc<dyn SecretStore> {
    Arc::new(E2eMemoryStore)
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

/// Reads the GitLab REST token inside the core crate.
///
/// # Errors
/// Returns an authentication error when no GitLab token is stored.
pub fn read_gitlab_token() -> Result<String, AppError> {
    read_token_with(&*keyring_store(), Provider::Gitlab)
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

    use git2::{Cred, CredentialType, ErrorCode};

    use super::{
        callback_with_factory, delete_token_with, has_token_with, normalize_token,
        prepare_rest_request_with, read_token_with, rest_provider, service, store_token_with,
        CredentialFactory, OperationScope, Provider, RestProvider, SecretStore, ACCOUNT,
        GITHUB_SERVICE, GITLAB_SERVICE,
    };

    const GITHUB_PAT: &str = "github-synthetic";
    const GITLAB_PAT: &str = "gitlab-synthetic";
    const SCOPES: [OperationScope; 4] = [
        OperationScope::Pull,
        OperationScope::Push,
        OperationScope::Clone,
        OperationScope::FetchTag,
    ];
    const GITHUB_REMOTE: &str = "https://github.com/group/project.git";
    const GITLAB_REMOTE: &str = "https://gitlab.com/group/project.git";
    const PAT: CredentialType = CredentialType::USER_PASS_PLAINTEXT;
    const SSH: CredentialType = CredentialType::SSH_KEY;

    /// In-memory store that records which provider secrets were read.
    #[derive(Default)]
    struct MemoryStore {
        entries: Mutex<HashMap<Provider, String>>,
        reads: Mutex<Vec<Provider>>,
    }

    impl MemoryStore {
        fn seeded(github: bool, gitlab: bool) -> Arc<Self> {
            let store = Self::default();
            if github {
                store_token_with(&store, Provider::Github, GITHUB_PAT).unwrap();
            }
            if gitlab {
                store_token_with(&store, Provider::Gitlab, GITLAB_PAT).unwrap();
            }
            Arc::new(store)
        }

        fn reads(&self) -> Vec<Provider> {
            self.reads.lock().unwrap().clone()
        }
    }

    impl SecretStore for MemoryStore {
        fn get(&self, provider: Provider) -> Result<String, keyring::Error> {
            self.reads.lock().unwrap().push(provider);
            self.entries
                .lock()
                .unwrap()
                .get(&provider)
                .cloned()
                .ok_or(keyring::Error::NoEntry)
        }
        fn set(&self, provider: Provider, value: &str) -> Result<(), keyring::Error> {
            self.entries
                .lock()
                .unwrap()
                .insert(provider, value.to_owned());
            Ok(())
        }
        fn delete(&self, provider: Provider) -> Result<(), keyring::Error> {
            match self.entries.lock().unwrap().remove(&provider) {
                Some(_) => Ok(()),
                None => Err(keyring::Error::NoEntry),
            }
        }
    }

    /// A store whose every operation fails with an error carrying secret bytes.
    struct FailingStore;

    impl FailingStore {
        fn error() -> keyring::Error {
            keyring::Error::BadEncoding(GITHUB_PAT.as_bytes().to_vec())
        }
    }

    impl SecretStore for FailingStore {
        fn get(&self, _provider: Provider) -> Result<String, keyring::Error> {
            Err(Self::error())
        }
        fn set(&self, _provider: Provider, _value: &str) -> Result<(), keyring::Error> {
            Err(Self::error())
        }
        fn delete(&self, _provider: Provider) -> Result<(), keyring::Error> {
            Err(Self::error())
        }
    }

    /// Records the material handed to libgit2; SSH never touches a real agent.
    #[derive(Default)]
    struct SpyFactory(Mutex<Vec<(String, String)>>);

    impl SpyFactory {
        fn calls(&self) -> Vec<(String, String)> {
            self.0.lock().unwrap().clone()
        }
    }

    impl CredentialFactory for SpyFactory {
        fn userpass(&self, username: &str, password: &str) -> Result<Cred, git2::Error> {
            self.0
                .lock()
                .unwrap()
                .push((username.to_owned(), password.to_owned()));
            Cred::userpass_plaintext(username, password)
        }
        fn ssh_agent(&self, username: &str) -> Result<Cred, git2::Error> {
            self.0
                .lock()
                .unwrap()
                .push((username.to_owned(), "<ssh>".into()));
            Cred::username(username)
        }
    }

    fn call(username: &str, password: &str) -> (String, String) {
        (username.to_owned(), password.to_owned())
    }

    fn assert_auth(result: Result<Cred, git2::Error>) {
        match result {
            Ok(_) => panic!("expected an authentication failure"),
            Err(error) => assert_eq!(error.code(), ErrorCode::Auth),
        }
    }

    #[test]
    fn provider_tokens_are_isolated_and_deleted_independently() {
        assert_eq!(service(Provider::Github), GITHUB_SERVICE);
        assert_eq!(service(Provider::Gitlab), GITLAB_SERVICE);
        assert_eq!(GITHUB_SERVICE, "dev.gitcanvas.github");
        assert_eq!(GITLAB_SERVICE, "dev.gitcanvas.gitlab");
        assert_eq!(ACCOUNT, "personal-access-token");

        let store = MemoryStore::default();
        store_token_with(&store, Provider::Github, " github-synthetic ").unwrap();
        store_token_with(&store, Provider::Gitlab, GITLAB_PAT).unwrap();
        assert_eq!(
            read_token_with(&store, Provider::Github).unwrap(),
            GITHUB_PAT
        );
        assert_eq!(
            read_token_with(&store, Provider::Gitlab).unwrap(),
            GITLAB_PAT
        );

        delete_token_with(&store, Provider::Gitlab).unwrap();
        delete_token_with(&store, Provider::Gitlab).unwrap();
        assert!(!has_token_with(&store, Provider::Gitlab).unwrap());
        assert!(read_token_with(&store, Provider::Gitlab).is_err());
        assert_eq!(
            read_token_with(&store, Provider::Github).unwrap(),
            GITHUB_PAT
        );
    }

    #[cfg(feature = "e2e")]
    #[test]
    fn e2e_store_is_shared_across_instances_and_isolated_by_provider() {
        use super::keyring_store;

        assert_eq!(super::STORE_BACKEND, "memory");
        // Only this test touches the process-wide store.
        store_token_with(&*keyring_store(), Provider::Github, GITHUB_PAT).unwrap();
        assert_eq!(
            read_token_with(&*keyring_store(), Provider::Github).unwrap(),
            GITHUB_PAT
        );
        assert!(!has_token_with(&*keyring_store(), Provider::Gitlab).unwrap());

        store_token_with(&*keyring_store(), Provider::Gitlab, GITLAB_PAT).unwrap();
        delete_token_with(&*keyring_store(), Provider::Github).unwrap();
        delete_token_with(&*keyring_store(), Provider::Github).unwrap();
        assert!(!has_token_with(&*keyring_store(), Provider::Github).unwrap());
        assert_eq!(
            read_token_with(&*keyring_store(), Provider::Gitlab).unwrap(),
            GITLAB_PAT
        );
        delete_token_with(&*keyring_store(), Provider::Gitlab).unwrap();
        assert!(!has_token_with(&*keyring_store(), Provider::Gitlab).unwrap());
    }

    #[cfg(not(feature = "e2e"))]
    #[test]
    fn default_build_uses_the_system_keyring() {
        assert_eq!(super::STORE_BACKEND, "keyring");
    }

    #[test]
    fn token_normalization_and_storage_failures_keep_their_contract() {
        assert_eq!(normalize_token("  ghp_secret\n").unwrap(), "ghp_secret");
        assert!(matches!(
            normalize_token(" \t\n"),
            Err(crate::error::AppError::InvalidInput(_))
        ));

        let store = MemoryStore::default();
        assert!(!has_token_with(&store, Provider::Github).unwrap());
        store.set(Provider::Github, "  ").unwrap();
        assert!(!has_token_with(&store, Provider::Github).unwrap());
        store.set(Provider::Github, "  token  ").unwrap();
        assert!(has_token_with(&store, Provider::Github).unwrap());

        for provider in [Provider::Github, Provider::Gitlab] {
            let failures = [
                store_token_with(&FailingStore, provider, GITHUB_PAT).unwrap_err(),
                has_token_with(&FailingStore, provider).unwrap_err(),
                read_token_with(&FailingStore, provider).unwrap_err(),
                delete_token_with(&FailingStore, provider).unwrap_err(),
            ];
            for error in failures {
                assert!(matches!(error, crate::error::AppError::Internal(_)));
                let serialized = serde_json::to_string(&error).unwrap();
                assert!(!serialized.contains(GITHUB_PAT), "{serialized}");
            }
        }
    }

    #[test]
    fn rest_credentials_are_selected_by_exact_api_origin_and_path() {
        for (url, provider) in [
            ("https://api.github.com", RestProvider::Github),
            ("https://api.github.com/repos/a/b", RestProvider::Github),
            ("https://gitlab.com/api/v4", RestProvider::Gitlab),
            ("https://gitlab.com/api/v4/projects/x", RestProvider::Gitlab),
        ] {
            assert_eq!(rest_provider(url), Some(provider), "rejected {url}");
        }
    }

    #[test]
    fn prepared_rest_requests_use_only_the_matching_provider_secret() {
        const GITHUB_API: &str = "https://api.github.com/repos/a/b";
        const GITLAB_API: &str = "https://gitlab.com/api/v4/projects";

        for (github, gitlab) in [(true, true), (true, false), (false, true), (false, false)] {
            let store = MemoryStore::seeded(github, gitlab);

            let request = prepare_rest_request_with(GITHUB_API, &*store).unwrap();
            assert_eq!(request.uri().to_string(), GITHUB_API);
            assert_eq!(request.headers().len(), usize::from(github));
            if github {
                assert_eq!(
                    request.headers()["Authorization"],
                    "Bearer github-synthetic"
                );
            }

            let request = prepare_rest_request_with(GITLAB_API, &*store).unwrap();
            assert_eq!(request.uri().to_string(), GITLAB_API);
            assert_eq!(request.headers().len(), usize::from(gitlab));
            if gitlab {
                assert_eq!(request.headers()["PRIVATE-TOKEN"], GITLAB_PAT);
            }
            assert!(!format!("{request:?}").contains(GITLAB_PAT));
            assert_eq!(store.reads(), vec![Provider::Github, Provider::Gitlab]);
        }

        let store = MemoryStore::seeded(true, true);
        for url in [
            "http://api.github.com/repos/a/b",
            "https://user@api.github.com/repos/a/b",
            "https://api.github.com:443/repos/a/b",
            "https://sub.api.github.com/repos/a/b",
            "https://api.github.com.evil.example/repos/a/b",
            "https://example.com/repos/a/b",
            "http://gitlab.com/api/v4/projects",
            "https://user@gitlab.com/api/v4/projects",
            "https://gitlab.com:443/api/v4/projects",
            "https://sub.gitlab.com/api/v4/projects",
            "https://gitlab.com.evil.example/api/v4/projects",
            "https://example.com/api/v4/projects",
            "https://gitlab.com/api/v40/projects",
            "https://gitlab.com/api/v3/projects",
            "https://gitlab.com/projects",
        ] {
            assert_eq!(rest_provider(url), None, "accepted {url}");
            let request = prepare_rest_request_with(url, &*store).unwrap();
            assert!(request.headers().is_empty(), "credential attached to {url}");
        }
        assert!(store.reads().is_empty());
    }

    #[test]
    fn rest_storage_failures_do_not_echo_values() {
        for url in [
            "https://api.github.com/repos/a/b",
            "https://gitlab.com/api/v4/projects",
        ] {
            let error = prepare_rest_request_with(url, &FailingStore).unwrap_err();
            assert!(matches!(error, crate::error::AppError::Internal(_)));
            assert!(!error.to_string().contains(GITHUB_PAT));
            assert!(!error.to_string().contains(url));
        }
    }

    #[test]
    fn callback_factory_observes_effective_gitlab_credentials_and_exhaustion() {
        for (username, expected) in [
            (Some("alice"), "alice"),
            (None, "oauth2"),
            (Some(""), "oauth2"),
        ] {
            let store = MemoryStore::seeded(true, true);
            let factory = Arc::new(SpyFactory::default());
            let mut callback =
                callback_with_factory(OperationScope::FetchTag, store.clone(), factory.clone());

            assert!(callback(GITLAB_REMOTE, username, PAT)
                .unwrap()
                .has_username());
            assert_auth(callback(GITLAB_REMOTE, username, PAT));

            assert_eq!(factory.calls(), vec![call(expected, GITLAB_PAT)]);
            assert_eq!(store.reads(), vec![Provider::Gitlab]);
        }
    }

    #[test]
    fn git_callback_scope_never_crosses_provider_boundaries() {
        for scope in SCOPES {
            // GitHub keeps its v0.9 shape in every scope, once.
            let store = MemoryStore::seeded(true, true);
            let factory = Arc::new(SpyFactory::default());
            let mut callback = callback_with_factory(scope, store.clone(), factory.clone());
            callback(GITHUB_REMOTE, Some("git"), PAT).unwrap();
            assert_auth(callback(GITHUB_REMOTE, Some("git"), PAT));
            assert_eq!(factory.calls(), vec![call(GITHUB_PAT, "")]);
            assert_eq!(store.reads(), vec![Provider::Github]);

            // A GitLab token alone never produces a credential for GitHub.
            let store = MemoryStore::seeded(false, true);
            let factory = Arc::new(SpyFactory::default());
            let mut callback = callback_with_factory(scope, store.clone(), factory.clone());
            assert_auth(callback(GITHUB_REMOTE, Some("git"), PAT));
            assert!(factory.calls().is_empty());
            assert_eq!(store.reads(), vec![Provider::Github]);
        }

        for scope in [
            OperationScope::Pull,
            OperationScope::Push,
            OperationScope::Clone,
        ] {
            let store = MemoryStore::seeded(true, true);
            let factory = Arc::new(SpyFactory::default());
            let mut callback = callback_with_factory(scope, store.clone(), factory.clone());
            assert_auth(callback(GITLAB_REMOTE, Some("git"), PAT));
            assert!(factory.calls().is_empty());
            assert!(store.reads().is_empty());
        }

        // One FetchTag instance seeing both hosts exhausts each provider apart.
        let store = MemoryStore::seeded(true, true);
        let factory = Arc::new(SpyFactory::default());
        let mut callback =
            callback_with_factory(OperationScope::FetchTag, store.clone(), factory.clone());
        callback(GITLAB_REMOTE, Some("git"), PAT).unwrap();
        callback(GITHUB_REMOTE, Some("git"), PAT).unwrap();
        assert_auth(callback(GITLAB_REMOTE, Some("git"), PAT));
        assert_auth(callback(GITHUB_REMOTE, Some("git"), PAT));
        assert_eq!(
            factory.calls(),
            vec![call("git", GITLAB_PAT), call(GITHUB_PAT, "")]
        );
        assert_eq!(store.reads(), vec![Provider::Gitlab, Provider::Github]);
    }

    #[test]
    fn rejected_git_hosts_do_not_read_provider_secrets_or_call_credential_factory() {
        let store = MemoryStore::seeded(true, true);
        for scope in SCOPES {
            for url in [
                "http://github.com/group/project",
                "https://user@github.com/group/project",
                "https://github.com:443/group/project",
                "https://sub.github.com/group/project",
                "https://github.com.evil.example/group/project",
                "http://gitlab.com/group/project",
                "https://user@gitlab.com/group/project",
                "https://gitlab.com:443/group/project",
                "https://sub.gitlab.com/group/project",
                "https://gitlab.com.evil.example/group/project",
                "https://example.com/group/project",
            ] {
                let factory = Arc::new(SpyFactory::default());
                let mut callback = callback_with_factory(scope, store.clone(), factory.clone());
                assert_auth(callback(url, Some("git"), PAT));
                assert!(store.reads().is_empty(), "read a secret for {url}");
                assert!(factory.calls().is_empty(), "built a credential for {url}");
            }
        }
    }

    #[test]
    fn callback_offers_ssh_once_with_the_supplied_username() {
        for scope in SCOPES {
            for url in ["git@github.com:a/b.git", "git@gitlab.com:a/b.git"] {
                let store = MemoryStore::seeded(true, true);
                let factory = Arc::new(SpyFactory::default());
                let mut callback = callback_with_factory(scope, store.clone(), factory.clone());
                callback(url, Some("git-user"), SSH).unwrap();
                assert_auth(callback(url, Some("git-user"), SSH));
                assert_eq!(factory.calls(), vec![call("git-user", "<ssh>")]);
                assert!(store.reads().is_empty());
            }

            let factory = Arc::new(SpyFactory::default());
            let mut callback =
                callback_with_factory(scope, MemoryStore::seeded(false, false), factory.clone());
            assert_auth(callback(GITHUB_REMOTE, Some("git"), PAT));
            assert_auth(callback(GITHUB_REMOTE, Some("git"), PAT));
            assert_auth(callback("git@github.com:a/b.git", None, SSH));
            assert!(factory.calls().is_empty());
        }
    }

    #[test]
    fn callback_rejects_credential_types_outside_its_supported_methods() {
        let factory = Arc::new(SpyFactory::default());
        let store = MemoryStore::seeded(true, true);
        let mut callback =
            callback_with_factory(OperationScope::Pull, store.clone(), factory.clone());

        for unsupported in [
            CredentialType::USERNAME,
            CredentialType::SSH_MEMORY,
            CredentialType::SSH_CUSTOM,
            CredentialType::SSH_INTERACTIVE,
            CredentialType::DEFAULT,
        ] {
            assert_auth(callback(GITHUB_REMOTE, Some("git"), unsupported));
        }
        assert!(factory.calls().is_empty());
        assert!(store.reads().is_empty());
    }

    #[test]
    fn callback_does_not_reoffer_pat_or_ssh_after_both_are_exhausted() {
        for (scope, remote, expected) in [
            (OperationScope::Pull, GITHUB_REMOTE, call(GITHUB_PAT, "")),
            (
                OperationScope::FetchTag,
                GITLAB_REMOTE,
                call("git", GITLAB_PAT),
            ),
        ] {
            let factory = Arc::new(SpyFactory::default());
            let mut callback =
                callback_with_factory(scope, MemoryStore::seeded(true, true), factory.clone());

            callback(remote, Some("git"), PAT | SSH).unwrap();
            callback(remote, Some("git"), PAT | SSH).unwrap();
            assert_auth(callback(remote, Some("git"), PAT | SSH));
            assert_eq!(factory.calls(), vec![expected, call("git", "<ssh>")]);
        }
    }
}
