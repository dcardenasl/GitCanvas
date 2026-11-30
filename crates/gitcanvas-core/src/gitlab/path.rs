//! Validation for GitLab project paths.

/// A validated GitLab namespace/project path, preserving its original case.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GitLabProjectPath(String);

impl GitLabProjectPath {
    /// Parses a project path with one through twenty safe path segments.
    pub fn parse(path: &str) -> Option<Self> {
        if path.is_empty() || path.len() > 255 || path.contains(['?', '#']) {
            return None;
        }
        let path = path.strip_suffix(".git").unwrap_or(path);
        if path.ends_with(".atom") {
            return None;
        }
        let segments: Vec<_> = path.split('/').collect();
        if !(2..=20).contains(&segments.len())
            || segments.iter().any(|segment| {
                segment.is_empty()
                    || *segment == "."
                    || *segment == ".."
                    || segment.starts_with('-')
                    || segment.contains(['\\', ':'])
            })
        {
            return None;
        }
        Some(Self(path.to_owned()))
    }

    /// Returns the exact original project path without a `.git` suffix.
    #[must_use]
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

#[cfg(test)]
mod tests {
    use super::GitLabProjectPath;

    #[test]
    fn preserves_case_and_validates_gitlab_path_bounds() {
        let parsed = GitLabProjectPath::parse("Grupo/Sub/Proyecto.git").unwrap();
        assert_eq!(parsed.as_str(), "Grupo/Sub/Proyecto");
        let twenty = std::iter::repeat_n("a", 20).collect::<Vec<_>>().join("/");
        assert!(GitLabProjectPath::parse(&twenty).is_some());
        for invalid in [
            "project",
            "a//b",
            "a/./b",
            "a/../b",
            "a/-b",
            "a/b.atom",
            "a/b.git.atom",
            "a/b/",
            "a\\b/c",
            "a/b?x",
            "a/b#x",
        ] {
            assert!(GitLabProjectPath::parse(invalid).is_none(), "{invalid}");
        }
        let twenty_one = std::iter::repeat_n("a", 21).collect::<Vec<_>>().join("/");
        assert!(GitLabProjectPath::parse(&twenty_one).is_none());
        assert!(GitLabProjectPath::parse(&format!("{}/b", "a".repeat(254))).is_none());
    }
}
