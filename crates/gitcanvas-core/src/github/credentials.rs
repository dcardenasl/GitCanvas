//! Backwards-compatible GitHub credential API.
//!
//! Storage and callback implementation live in `provider::credentials`.

pub use crate::provider::credentials::{
    delete_github_token as delete_token, has_github_token as has_token, normalize_token,
    store_github_token as store_token,
};

/// Reads the GitHub secret inside the core crate only.
pub(crate) use crate::provider::credentials::read_github_token as read_token;

/// Whether a URL uses the canonical GitHub HTTPS host.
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
    fn only_accepts_canonical_github_https_authority() {
        assert!(is_github_https("https://github.com/a/b"));
        for value in [
            "http://github.com/a",
            "https://github.com:443/a",
            "https://github.com@evil/a",
            "https://sub.github.com/a",
        ] {
            assert!(!is_github_https(value));
        }
    }
}
