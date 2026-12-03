//! Provider-neutral release identities and capability declarations.

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::github::api::GitHubClient;

use super::{ReleaseInfo, ReleaseSource};

/// Stable identity for a release from any configured provider.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize, Type)]
#[serde(tag = "provider", content = "id", rename_all = "snake_case")]
pub enum ReleaseKey {
    /// GitHub's numeric release identifier.
    Github(u64),
    /// GitLab's validated tag name.
    Gitlab(String),
}

/// Operations supported by a release provider.
#[allow(clippy::struct_excessive_bools)] // These flags are the provider capability contract.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct ProviderCapabilities {
    /// Whether release metadata can be listed.
    pub releases: bool,
    /// Whether a remote tag can be queried independently.
    pub remote_tag_detail: bool,
    /// Whether release assets can be downloaded in-app.
    pub asset_download: bool,
    /// Whether asset size is available from provider metadata.
    pub asset_size: bool,
    /// Whether assets have a provider-supplied digest.
    pub asset_digest: bool,
    /// Whether prerelease state is represented.
    pub prerelease_flag: bool,
    /// Whether upcoming-release state is represented.
    pub upcoming_flag: bool,
}

/// Internal provider contract for release metadata and provider capabilities.
pub(crate) trait ReleaseProvider {
    fn capabilities() -> ProviderCapabilities;
}

impl ReleaseProvider for GitHubClient {
    fn capabilities() -> ProviderCapabilities {
        ProviderCapabilities {
            releases: true,
            remote_tag_detail: true,
            asset_download: true,
            asset_size: true,
            asset_digest: true,
            prerelease_flag: true,
            upcoming_flag: false,
        }
    }
}

impl ReleaseProvider for crate::gitlab::api::GitLabClient {
    fn capabilities() -> ProviderCapabilities {
        ProviderCapabilities {
            releases: true,
            remote_tag_detail: true,
            asset_download: true,
            asset_size: true,
            asset_digest: false,
            prerelease_flag: false,
            upcoming_flag: true,
        }
    }
}

impl ProviderCapabilities {
    /// Returns the operations supported by a validated release source.
    #[must_use]
    pub fn for_source(source: &ReleaseSource) -> Self {
        match source {
            ReleaseSource::Github { .. } => github_provider_capabilities(),
            ReleaseSource::Gitlab { .. } => crate::gitlab::api::GitLabClient::capabilities(),
        }
    }
}

fn github_provider_capabilities() -> ProviderCapabilities {
    GitHubClient::capabilities()
}

/// Common in-memory representation of release metadata.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct ProviderRelease {
    /// Provider-qualified release identity.
    pub key: ReleaseKey,
    /// Git tag associated with the release.
    pub tag_name: String,
    /// Human-readable release title.
    pub name: Option<String>,
    /// Release notes.
    pub notes: String,
    /// Validated provider release page.
    pub html_url: Option<String>,
    /// Whether the release is a prerelease.
    pub prerelease: bool,
    /// UTC publication timestamp.
    pub published_at: Option<String>,
    /// Whether GitLab marks the release as upcoming.
    pub upcoming: bool,
}

impl From<&ReleaseInfo> for ProviderRelease {
    fn from(release: &ReleaseInfo) -> Self {
        Self {
            key: ReleaseKey::Github(release.id),
            tag_name: release.tag_name.clone(),
            name: release.name.clone(),
            notes: release.notes.clone(),
            html_url: release.html_url.clone(),
            prerelease: release.prerelease,
            published_at: release.published_at.clone(),
            upcoming: false,
        }
    }
}

/// GitLab's release record, kept separate from the stable GitHub cache record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GitlabReleaseRecord {
    /// Validated Git tag identity for this release.
    pub tag_name: String,
    /// Human-readable release title, if supplied.
    pub name: Option<String>,
    /// Release description, truncated at the shared release-notes limit.
    pub notes: String,
    /// GitLab release page URL.
    pub html_url: Option<String>,
    /// UTC publication timestamp, absent for an upcoming release.
    pub published_at: Option<String>,
    /// Whether GitLab marks this release as upcoming.
    pub upcoming: bool,
}

impl From<GitlabReleaseRecord> for ProviderRelease {
    fn from(release: GitlabReleaseRecord) -> Self {
        Self {
            key: ReleaseKey::Gitlab(release.tag_name.clone()),
            tag_name: release.tag_name,
            name: release.name,
            notes: release.notes,
            html_url: release.html_url,
            prerelease: false,
            published_at: release.published_at,
            upcoming: release.upcoming,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn github_release_projection_keeps_the_numeric_identity_and_defaults_upcoming() {
        let github = ReleaseInfo {
            id: 42,
            tag_name: "v1.2.3".to_owned(),
            name: Some("Stable".to_owned()),
            notes: "notes".to_owned(),
            html_url: Some("https://github.com/owner/repo/releases/42".to_owned()),
            prerelease: true,
            published_at: Some("2026-01-01T00:00:00Z".to_owned()),
        };

        let projected = ProviderRelease::from(&github);

        assert_eq!(projected.key, ReleaseKey::Github(42));
        assert!(projected.prerelease);
        assert!(!projected.upcoming);
    }

    #[test]
    fn github_capabilities_are_declared_by_the_provider_contract() {
        let source = ReleaseSource::Github {
            owner: "owner".to_owned(),
            name: "repo".to_owned(),
        };
        let capabilities = ProviderCapabilities::for_source(&source);

        assert!(capabilities.releases);
        assert!(capabilities.remote_tag_detail);
        assert!(capabilities.asset_download);
        assert!(capabilities.asset_size);
        assert!(capabilities.asset_digest);
        assert!(capabilities.prerelease_flag);
        assert!(!capabilities.upcoming_flag);
    }
}
