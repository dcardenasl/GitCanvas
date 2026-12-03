//! Bounded GitLab release metadata and tag detail.

use serde::Deserialize;
use url::Url;

use crate::{
    error::AppError,
    gitlab::{api::GitLabClient, path::GitLabProjectPath},
    releases::GitlabReleaseRecord,
};

const PAGE_SIZE: u32 = 100;
const MAX_PAGES: u32 = 10;
const MAX_NOTES_BYTES: usize = 256 * 1024;
const NOTES_TRUNCATION_MARKER: &str = "\n\n[Release notes truncated at 256 KiB]";

#[derive(Deserialize)]
struct RawRelease {
    tag_name: String,
    name: Option<String>,
    description: Option<String>,
    released_at: Option<String>,
    upcoming_release: Option<bool>,
}

/// Lists at most 1,000 GitLab releases and reports whether the result was capped.
///
/// # Errors
/// Returns typed API, authentication, access, rate-limit, malformed-payload, or size-limit errors.
pub fn list_releases(
    client: &GitLabClient,
    project: &GitLabProjectPath,
) -> Result<(Vec<GitlabReleaseRecord>, bool), AppError> {
    let mut releases = Vec::new();
    let mut truncated = false;
    for page in 1..=MAX_PAGES {
        let body = client.get_project_page(project, "/releases", page, PAGE_SIZE)?;
        let current: Vec<RawRelease> = serde_json::from_slice(&body).map_err(|error| {
            AppError::Internal(format!("unexpected GitLab releases payload: {error}"))
        })?;
        let count = current.len();
        for raw in current {
            if let Some(release) = release_from_raw(raw, project) {
                releases.push(release);
            }
        }
        if count < usize::try_from(PAGE_SIZE).unwrap_or(100) {
            break;
        }
        if page == MAX_PAGES {
            truncated = true;
        }
    }
    Ok((releases, truncated))
}

/// Reads one release's remote tag commit and message from GitLab's Tags API.
///
/// The complete tag name is percent-encoded as one URL path component.
///
/// # Errors
/// Returns typed API or response errors.
pub fn get_remote_tag(
    client: &GitLabClient,
    project: &GitLabProjectPath,
    tag_name: &str,
) -> Result<GitlabRemoteTag, AppError> {
    validate_tag_name(tag_name)?;
    let encoded_tag = encode_path_component(tag_name);
    let body = client.get_project_resource(project, &format!("/repository/tags/{encoded_tag}"))?;
    let tag: RawTag = serde_json::from_slice(&body)
        .map_err(|error| AppError::Internal(format!("unexpected GitLab tag payload: {error}")))?;
    if tag.name != tag_name
        || tag.commit.id.len() != 40
        || !tag.commit.id.bytes().all(|b| b.is_ascii_hexdigit())
    {
        return Err(AppError::InvalidInput(
            "GitLab returned an invalid tag identity".to_owned(),
        ));
    }
    Ok(GitlabRemoteTag {
        name: tag.name,
        commit_id: tag.commit.id.to_ascii_lowercase(),
        message: tag.commit.message,
    })
}

/// Remote GitLab tag metadata shown for a release that is not present locally.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GitlabRemoteTag {
    /// Exact validated tag name.
    pub name: String,
    /// Full commit identifier returned by GitLab.
    pub commit_id: String,
    /// Commit message, if supplied.
    pub message: Option<String>,
}

#[derive(Deserialize)]
struct RawTag {
    name: String,
    commit: RawTagCommit,
}

#[derive(Deserialize)]
struct RawTagCommit {
    id: String,
    message: Option<String>,
}

fn release_from_raw(raw: RawRelease, project: &GitLabProjectPath) -> Option<GitlabReleaseRecord> {
    if validate_tag_name(&raw.tag_name).is_err() {
        return None;
    }
    let tag_name = raw.tag_name;
    let url = format!(
        "https://gitlab.com/{}/-/releases/{}",
        project.as_str(),
        encode_path_component(&tag_name)
    );
    let html_url = Url::parse(&url)
        .ok()
        .filter(|url| url.scheme() == "https" && url.host_str() == Some("gitlab.com"))
        .map(|url| url.to_string());
    Some(GitlabReleaseRecord {
        tag_name,
        name: raw.name,
        notes: truncate_notes(raw.description.unwrap_or_default()),
        html_url,
        published_at: raw.released_at,
        upcoming: raw.upcoming_release.unwrap_or(false),
    })
}

pub(crate) fn validate_tag_name(tag_name: &str) -> Result<(), AppError> {
    if tag_name.is_empty()
        || tag_name.len() > 1_024
        || tag_name.bytes().any(|byte| byte.is_ascii_control())
        || tag_name.contains(['?', '#', '\\'])
        || tag_name
            .split('/')
            .any(|segment| segment.is_empty() || matches!(segment, "." | ".."))
    {
        return Err(AppError::InvalidInput("invalid GitLab tag name".to_owned()));
    }
    Ok(())
}

fn encode_path_component(value: &str) -> String {
    let mut encoded = String::with_capacity(value.len());
    for byte in value.bytes() {
        if byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'.' | b'_' | b'~') {
            encoded.push(char::from(byte));
        } else {
            use std::fmt::Write as _;
            let _ = write!(encoded, "%{byte:02X}");
        }
    }
    encoded
}

fn truncate_notes(notes: String) -> String {
    if notes.len() <= MAX_NOTES_BYTES {
        return notes;
    }
    let end = notes
        .char_indices()
        .take_while(|(index, _)| *index < MAX_NOTES_BYTES)
        .map(|(index, character)| index.saturating_add(character.len_utf8()))
        .take_while(|end| *end <= MAX_NOTES_BYTES)
        .last()
        .unwrap_or_default();
    let mut truncated = notes.get(..end).unwrap_or_default().to_owned();
    truncated.push_str(NOTES_TRUNCATION_MARKER);
    truncated
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::releases::{ProviderRelease, ReleaseKey};
    use std::{
        io::{BufRead, BufReader, Write},
        sync::mpsc,
        thread,
        time::Duration,
    };

    #[test]
    fn tag_name_validation_and_path_encoding_keep_tags_in_one_component() {
        assert!(validate_tag_name("release/1.0").is_ok());
        assert!(validate_tag_name(&"x".repeat(1_024)).is_ok());
        assert!(validate_tag_name(&"x".repeat(1_025)).is_err());
        assert!(validate_tag_name("../outside").is_err());
        assert_eq!(encode_path_component("release/1.0"), "release%2F1.0");
        assert_eq!(encode_path_component("v1 + β"), "v1%20%2B%20%CE%B2");
    }

    #[test]
    fn upcoming_release_projects_without_claiming_a_prerelease() {
        let project = GitLabProjectPath::parse("Group/Project").unwrap();
        let record = release_from_raw(
            RawRelease {
                tag_name: "v2.0".to_owned(),
                name: Some("Next release".to_owned()),
                description: Some("notes".to_owned()),
                released_at: None,
                upcoming_release: Some(true),
            },
            &project,
        )
        .unwrap();
        let release = ProviderRelease::from(record);

        assert_eq!(release.key, ReleaseKey::Gitlab("v2.0".to_owned()));
        assert!(release.upcoming);
        assert!(!release.prerelease);
        assert!(release
            .html_url
            .as_deref()
            .is_some_and(|url| { url == "https://gitlab.com/Group/Project/-/releases/v2.0" }));
    }

    #[test]
    fn lists_gitlab_releases_with_bounded_project_pagination() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let (sender, receiver) = mpsc::channel();
        let server = thread::spawn(move || {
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
            let body = br#"[{"tag_name":"v1.0","name":"Stable","description":"notes","released_at":"2026-11-01T00:00:00Z","upcoming_release":false}]"#;
            write!(
                stream,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body.len()
            )
            .unwrap();
            stream.write_all(body).unwrap();
        });
        let client = GitLabClient::with_base_url_for_tests(format!("http://{address}/api/v4"));
        let project = GitLabProjectPath::parse("Group/Subgroup/Project").unwrap();
        let (releases, truncated) = list_releases(&client, &project).unwrap();
        let request = receiver.recv_timeout(Duration::from_secs(2)).unwrap();
        server.join().unwrap();

        assert!(
            request.contains("/projects/Group%2FSubgroup%2FProject/releases?per_page=100&page=1")
        );
        assert!(!truncated);
        assert_eq!(releases.len(), 1);
        assert_eq!(releases[0].tag_name, "v1.0");
        assert!(!releases[0].upcoming);
    }

    #[test]
    fn stops_after_one_thousand_releases_and_marks_the_list_truncated() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let (sender, receiver) = mpsc::channel();
        let server = thread::spawn(move || {
            for expected_page in 1..=10 {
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
                let page = (0..100)
                    .map(|index| {
                        serde_json::json!({
                            "tag_name": format!("v{expected_page}-{index}"),
                            "name": "Release",
                            "description": "notes",
                            "released_at": "2026-11-01T00:00:00Z",
                            "upcoming_release": false
                        })
                    })
                    .collect::<Vec<_>>();
                let body = serde_json::to_vec(&page).unwrap();
                write!(
                    stream,
                    "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                    body.len()
                )
                .unwrap();
                stream.write_all(&body).unwrap();
            }
        });
        let client = GitLabClient::with_base_url_for_tests(format!("http://{address}/api/v4"));
        let project = GitLabProjectPath::parse("Group/Project").unwrap();
        let (releases, truncated) = list_releases(&client, &project).unwrap();
        let requests = (0..10)
            .map(|_| receiver.recv_timeout(Duration::from_secs(2)).unwrap())
            .collect::<Vec<_>>();
        server.join().unwrap();

        assert_eq!(releases.len(), 1_000);
        assert!(truncated);
        assert!(requests[0].contains("per_page=100&page=1"));
        assert!(requests[9].contains("per_page=100&page=10"));
        assert_eq!(requests.len(), 10);
    }

    #[test]
    fn remote_tag_detail_encodes_the_tag_as_one_path_component() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let (sender, receiver) = mpsc::channel();
        let server = thread::spawn(move || {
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
            let body = br#"{"name":"release/v1","commit":{"id":"0123456789abcdef0123456789abcdef01234567","message":"release commit"}}"#;
            write!(
                stream,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body.len()
            )
            .unwrap();
            stream.write_all(body).unwrap();
        });
        let client = GitLabClient::with_base_url_for_tests(format!("http://{address}/api/v4"));
        let project = GitLabProjectPath::parse("Group/Project").unwrap();
        let tag = get_remote_tag(&client, &project, "release/v1").unwrap();
        let request = receiver.recv_timeout(Duration::from_secs(2)).unwrap();
        server.join().unwrap();

        assert!(request.contains("/repository/tags/release%2Fv1"));
        assert_eq!(tag.name, "release/v1");
        assert_eq!(tag.commit_id, "0123456789abcdef0123456789abcdef01234567");
        assert_eq!(tag.message.as_deref(), Some("release commit"));
    }
}
