//! Bounded GitLab.com REST client.

use std::time::Duration;

use ureq::Agent;
use url::Url;

use crate::{error::AppError, gitlab::path::GitLabProjectPath};

const API_BASE: &str = "https://gitlab.com/api/v4";
const MAX_RESPONSE_BYTES: u64 = 8 * 1024 * 1024;
const REQUEST_TIMEOUT: Duration = Duration::from_secs(30);
const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);

/// An API client restricted to GitLab.com, with an optional provider-scoped token.
pub struct GitLabClient {
    base_url: String,
    token: Option<String>,
    agent: Agent,
}

impl GitLabClient {
    /// Creates an anonymous client for public GitLab resources.
    #[must_use]
    pub fn anonymous() -> Self {
        Self::new(None, API_BASE.to_owned())
    }

    /// Creates a client using a token already selected for GitLab by the caller.
    #[must_use]
    pub fn with_token(token: String) -> Self {
        Self::new(Some(token), API_BASE.to_owned())
    }

    /// Builds a client from the GitLab token stored in the operating-system keychain.
    ///
    /// # Errors
    /// Returns keychain errors without exposing the stored token.
    pub fn from_optional_stored_token() -> Result<Self, AppError> {
        if crate::provider::credentials::has_gitlab_token()? {
            crate::provider::credentials::read_gitlab_token().map(Self::with_token)
        } else {
            Ok(Self::anonymous())
        }
    }

    /// Builds a client pinned to the loopback origin configured by native E2E.
    ///
    /// # Errors
    /// Returns an error if the URL is not an HTTP loopback origin.
    #[cfg(feature = "e2e")]
    pub fn with_e2e_base_url(base_url: String) -> Result<Self, AppError> {
        let parsed = Url::parse(&base_url)
            .map_err(|_| AppError::InvalidInput("invalid GitLab E2E API URL".to_owned()))?;
        if parsed.scheme() != "http"
            || !matches!(parsed.host(), Some(url::Host::Ipv4(host)) if host.is_loopback())
            || parsed.port().is_none()
            || !parsed.username().is_empty()
            || parsed.password().is_some()
            || parsed.query().is_some()
            || parsed.fragment().is_some()
        {
            return Err(AppError::InvalidInput(
                "GitLab E2E API URL must use a loopback HTTP origin".to_owned(),
            ));
        }
        Ok(Self::new(None, base_url))
    }

    fn new(token: Option<String>, base_url: String) -> Self {
        Self {
            base_url,
            token,
            agent: Agent::new_with_config(
                Agent::config_builder()
                    .max_redirects(0)
                    .timeout_global(Some(REQUEST_TIMEOUT))
                    .timeout_connect(Some(CONNECT_TIMEOUT))
                    .http_status_as_error(false)
                    .build(),
            ),
        }
    }

    #[cfg(test)]
    pub(crate) fn with_base_url_for_tests(base_url: String) -> Self {
        Self::new(None, base_url)
    }

    /// Checks access to a project with a bounded request, without returning account identity.
    ///
    /// # Errors
    ///
    /// Returns the typed authentication, access, not-found, network, and response-limit errors.
    pub fn verify_project_access(&self, project: &GitLabProjectPath) -> Result<(), AppError> {
        self.get_project_resource(project, "")?;
        Ok(())
    }

    /// Fetches a bounded API response for a validated project-relative endpoint.
    ///
    /// The endpoint must begin with `/projects/` and cannot change the API origin.
    ///
    /// # Errors
    ///
    /// Returns a typed error for invalid paths, transport failures, HTTP errors, or oversized responses.
    pub fn get_project_resource(
        &self,
        project: &GitLabProjectPath,
        resource: &str,
    ) -> Result<Vec<u8>, AppError> {
        validate_resource(resource)?;
        let encoded_project = project.as_str().replace('/', "%2F");
        let base_url = Url::parse(&self.base_url)
            .map_err(|_| AppError::Internal("invalid built-in GitLab API URL".to_owned()))?;
        let url = Url::parse(&format!("{base_url}/projects/{encoded_project}{resource}"))
            .map_err(|_| AppError::InvalidInput("invalid GitLab API resource".to_owned()))?;
        if url.origin() != base_url.origin() {
            return Err(AppError::InvalidInput(
                "invalid GitLab API resource".to_owned(),
            ));
        }
        self.get(&url)
    }

    /// Fetches one bounded page for a fixed project-relative endpoint.
    ///
    /// # Errors
    /// Returns a typed error for invalid paths, transport failures, HTTP errors, or oversized responses.
    pub fn get_project_page(
        &self,
        project: &GitLabProjectPath,
        resource: &str,
        page: u32,
        per_page: u32,
    ) -> Result<Vec<u8>, AppError> {
        validate_resource(resource)?;
        if page == 0 || per_page == 0 || per_page > 100 {
            return Err(AppError::InvalidInput(
                "invalid GitLab pagination parameters".to_owned(),
            ));
        }
        let encoded_project = project.as_str().replace('/', "%2F");
        let base_url = Url::parse(&self.base_url)
            .map_err(|_| AppError::Internal("invalid built-in GitLab API URL".to_owned()))?;
        let mut url = Url::parse(&format!("{base_url}/projects/{encoded_project}{resource}"))
            .map_err(|_| AppError::InvalidInput("invalid GitLab API resource".to_owned()))?;
        url.query_pairs_mut()
            .append_pair("per_page", &per_page.to_string())
            .append_pair("page", &page.to_string());
        if url.origin() != base_url.origin() {
            return Err(AppError::InvalidInput(
                "invalid GitLab API resource".to_owned(),
            ));
        }
        self.get(&url)
    }

    fn get(&self, url: &Url) -> Result<Vec<u8>, AppError> {
        let mut request = self
            .agent
            .get(url.as_str())
            .header("Accept", "application/json")
            .header("Accept-Encoding", "identity");
        if let Some(token) = &self.token {
            request = request.header("PRIVATE-TOKEN", token);
        }
        match request.call() {
            Ok(mut response) if response.status().is_success() => response
                .body_mut()
                .with_config()
                .limit(MAX_RESPONSE_BYTES)
                .read_to_vec()
                .map_err(|error| match error {
                    ureq::Error::BodyExceedsLimit(_) => AppError::ResourceLimitExceeded(
                        "GitLab API response exceeds 8 MiB".to_owned(),
                    ),
                    error => AppError::Network(format!("could not read GitLab response: {error}")),
                }),
            Ok(response) if response.status().is_redirection() => Err(AppError::Network(
                "GitLab returned an unexpected API redirect".to_owned(),
            )),
            Ok(response) => Err(status_error(response.status().as_u16())),
            Err(ureq::Error::StatusCode(status)) if (300..400).contains(&status) => Err(
                AppError::Network("GitLab returned an unexpected API redirect".to_owned()),
            ),
            Err(ureq::Error::StatusCode(status)) => Err(status_error(status)),
            Err(_) => Err(AppError::Offline),
        }
    }
}

fn validate_resource(resource: &str) -> Result<(), AppError> {
    if (!resource.is_empty() && !resource.starts_with('/'))
        || resource.starts_with("//")
        || resource.contains(['?', '#', '\\'])
        || resource.split('/').any(|part| matches!(part, "." | ".."))
    {
        return Err(AppError::InvalidInput(
            "invalid GitLab API resource".to_owned(),
        ));
    }
    Ok(())
}

fn status_error(status: u16) -> AppError {
    match status {
        401 => AppError::Auth("GitLab rejected the credential".to_owned()),
        403 => AppError::Auth("GitLab denied access to the requested resource".to_owned()),
        404 => AppError::NotFound,
        429 => AppError::RateLimited { reset: None },
        status if status >= 500 => {
            AppError::Network(format!("GitLab responded with status {status}"))
        }
        status => {
            AppError::InvalidInput(format!("GitLab rejected the request with status {status}"))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        fmt::Write as _,
        io::{BufRead, BufReader, Write},
        net::TcpListener,
        sync::mpsc,
        thread,
    };

    fn client_for_response(
        status: u16,
        body: Vec<u8>,
        headers: Vec<(String, String)>,
    ) -> (GitLabClient, mpsc::Receiver<String>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let (sender, receiver) = mpsc::channel();
        thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut request = String::new();
            loop {
                let mut line = String::new();
                if reader.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                    break;
                }
                request.push_str(&line);
            }
            sender.send(request).unwrap();
            let mut response = format!(
                "HTTP/1.1 {status} Test\r\nContent-Length: {}\r\nConnection: close\r\n",
                body.len()
            );
            for (name, value) in headers {
                write!(response, "{name}: {value}\r\n").unwrap();
            }
            response.push_str("\r\n");
            stream.write_all(response.as_bytes()).unwrap();
            stream.write_all(&body).unwrap();
        });
        (
            GitLabClient::new(None, format!("http://{address}/api/v4")),
            receiver,
        )
    }

    #[test]
    fn api_resource_rejects_absolute_urls_and_query_injection() {
        let project = GitLabProjectPath::parse("Group/Subgroup/Project").unwrap();
        let client = GitLabClient::anonymous();
        assert!(matches!(
            client.get_project_resource(&project, "//evil.test"),
            Err(AppError::InvalidInput(_))
        ));
        assert!(matches!(
            client.get_project_resource(&project, "/releases?private_token=x"),
            Err(AppError::InvalidInput(_))
        ));
        assert!(matches!(
            client.get_project_resource(&project, "/../user"),
            Err(AppError::InvalidInput(_))
        ));
    }

    #[test]
    fn encoded_project_path_preserves_subgroups_as_one_component() {
        let project = GitLabProjectPath::parse("Group/Subgroup/Project").unwrap();
        let encoded_project = project.as_str().replace('/', "%2F");
        let url = Url::parse(&format!("{API_BASE}/projects/{encoded_project}/releases")).unwrap();
        assert!(url
            .as_str()
            .contains("/projects/Group%2FSubgroup%2FProject/releases"));
    }

    #[test]
    fn status_mapping_keeps_auth_not_found_and_rate_limit_typed() {
        assert_eq!(
            status_error(401),
            AppError::Auth("GitLab rejected the credential".to_owned())
        );
        assert_eq!(
            status_error(403),
            AppError::Auth("GitLab denied access to the requested resource".to_owned())
        );
        assert_eq!(status_error(404), AppError::NotFound);
        assert!(matches!(status_error(429), AppError::RateLimited { .. }));
    }

    #[test]
    fn request_encodes_project_once_and_sends_only_the_gitlab_token_header() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let (sender, receiver) = mpsc::channel();
        thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut request = String::new();
            loop {
                let mut line = String::new();
                if reader.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                    break;
                }
                request.push_str(&line);
            }
            sender.send(request).unwrap();
            stream
                .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{} ")
                .unwrap();
        });
        let client = GitLabClient::new(
            Some("gitlab-secret".to_owned()),
            format!("http://{address}/api/v4"),
        );
        let project = GitLabProjectPath::parse("Group/Subgroup/Project").unwrap();
        assert_eq!(
            client.get_project_resource(&project, "/releases").unwrap(),
            b"{}".to_vec()
        );
        let request = receiver.recv_timeout(Duration::from_secs(2)).unwrap();
        let request = request.to_ascii_lowercase();
        assert!(request.contains("/projects/group%2fsubgroup%2fproject/releases"));
        assert!(request.contains("private-token: gitlab-secret"));
        assert!(!request.contains("authorization:"));
    }

    #[test]
    fn redirects_are_rejected_and_oversized_responses_are_bounded() {
        let project = GitLabProjectPath::parse("group/project").unwrap();
        let (redirect_client, _requests) = client_for_response(
            302,
            Vec::new(),
            vec![(
                "Location".to_owned(),
                "http://127.0.0.1:1/target".to_owned(),
            )],
        );
        assert!(matches!(
            redirect_client.get_project_resource(&project, "/releases"),
            Err(AppError::Network(_))
        ));

        let oversized = vec![b'x'; usize::try_from(MAX_RESPONSE_BYTES).unwrap() + 1];
        let (large_client, _requests) = client_for_response(200, oversized, Vec::new());
        assert!(matches!(
            large_client.get_project_resource(&project, "/releases"),
            Err(AppError::ResourceLimitExceeded(_))
        ));
    }

    #[test]
    fn project_access_returns_typed_auth_and_not_found_errors() {
        let project = GitLabProjectPath::parse("group/project").unwrap();
        for (status, expected) in [(401, "auth"), (403, "auth"), (404, "not_found")] {
            let (client, _requests) = client_for_response(status, Vec::new(), Vec::new());
            let result = client.verify_project_access(&project);
            match (expected, result) {
                ("auth", Err(AppError::Auth(_))) | ("not_found", Err(AppError::NotFound)) => {}
                (_, other) => panic!("unexpected response for HTTP {status}: {other:?}"),
            }
        }
    }

    #[test]
    fn project_page_adds_bounded_pagination_without_changing_the_project_path() {
        let project = GitLabProjectPath::parse("Group/Subgroup/Project").unwrap();
        let (client, requests) = client_for_response(200, b"[]".to_vec(), Vec::new());
        assert_eq!(
            client
                .get_project_page(&project, "/releases", 2, 100)
                .unwrap(),
            b"[]"
        );
        let request = requests.recv_timeout(Duration::from_secs(2)).unwrap();
        assert!(
            request.contains("/projects/Group%2FSubgroup%2FProject/releases?per_page=100&page=2")
        );
        assert!(matches!(
            client.get_project_page(&project, "/releases", 0, 100),
            Err(AppError::InvalidInput(_))
        ));
        assert!(matches!(
            client.get_project_page(&project, "/releases", 1, 101),
            Err(AppError::InvalidInput(_))
        ));
    }
}
