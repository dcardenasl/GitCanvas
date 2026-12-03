//! Provider-neutral release identities and capability declarations.

use serde::{Deserialize, Serialize};
use specta::Type;

use super::ReleaseInfo;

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
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ProviderCapabilities {
    /// Whether release metadata can be listed.
    pub releases: bool,
    /// Whether release assets can be resolved and downloaded.
    pub assets: bool,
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
}
