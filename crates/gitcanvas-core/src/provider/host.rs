//! Strict canonical-host checks for supported release providers.

/// Returns whether `url` uses HTTPS on the public GitLab host.
#[must_use]
pub fn is_gitlab_com_https(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    let authority = rest.split(['/', '?', '#']).next().unwrap_or_default();
    authority.eq_ignore_ascii_case("gitlab.com")
}

#[cfg(test)]
mod tests {
    use super::is_gitlab_com_https;

    #[test]
    fn accepts_only_exact_public_https_host() {
        for valid in ["https://gitlab.com/a/b", "https://GITLAB.COM/a/b"] {
            assert!(is_gitlab_com_https(valid));
        }
        for invalid in [
            "http://gitlab.com/a/b",
            "https://user@gitlab.com/a/b",
            "https://gitlab.com:443/a/b",
            "https://sub.gitlab.com/a/b",
            "https://gitlab.example/a/b",
            "git@gitlab.com:a/b",
        ] {
            assert!(!is_gitlab_com_https(invalid), "{invalid}");
        }
    }
}
