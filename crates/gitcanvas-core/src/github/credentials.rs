//! Backwards-compatible GitHub credential API.
//!
//! Storage and callback implementation live in `provider::credentials`.

pub use crate::provider::credentials::{
    delete_github_token as delete_token, has_github_token as has_token, normalize_token,
    store_github_token as store_token,
};

/// Reads the GitHub secret inside the core crate only.
pub(crate) use crate::provider::credentials::read_github_token as read_token;

/// Whether `url` is an HTTPS URL served by `github.com` itself.
///
/// This gates the GitHub token, so it is deliberately strict: a userinfo
/// section, a port or any subdomain makes the URL fail.
#[must_use]
pub fn is_github_https(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    rest.split(['/', '?', '#'])
        .next()
        .unwrap_or_default()
        .eq_ignore_ascii_case("github.com")
}

#[cfg(test)]
mod tests {
    use super::is_github_https;

    #[test]
    fn only_github_over_https_receives_the_token() {
        for accepted in [
            "https://github.com/owner/repo.git",
            "https://GitHub.com/owner/repo",
            "https://github.com",
        ] {
            assert!(is_github_https(accepted), "rejected {accepted}");
        }
        for rejected in [
            "http://github.com/owner/repo.git",
            "git@github.com:owner/repo.git",
            "ssh://git@github.com/owner/repo.git",
            "https://gitlab.com/owner/repo.git",
            "https://github.com.evil.example/owner/repo.git",
            "https://github.com@evil.example/owner/repo.git",
            "https://user:pass@github.com/owner/repo.git",
            "https://github.com:443/owner/repo.git",
            "https://github.com:8443/owner/repo.git",
            "https://api.github.com/owner/repo.git",
            "https://evilgithub.com/owner/repo.git",
            "file:///tmp/repo",
            "",
        ] {
            assert!(!is_github_https(rejected), "accepted {rejected}");
        }
    }
}
