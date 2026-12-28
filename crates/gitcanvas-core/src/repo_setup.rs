//! Creating a local repository from a plain folder and connecting its `origin`.

use std::path::Path;

use git2::{Config, ErrorCode, Repository, RepositoryInitOptions};
use serde::{Deserialize, Serialize};
use specta::Type;
use url::Url;

use crate::{error::AppError, repository::ActiveRepo, write_lock::with_repository_write_lock};

/// Branch used when the user's Git configuration names no default.
const FALLBACK_BRANCH: &str = "main";

/// The only remote this module writes.
const ORIGIN: &str = "origin";

/// A safe snapshot of the active repository state used to decide remote actions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
pub struct RemoteSetup {
    /// Canonical authorized working-tree root.
    pub root: String,
    /// The currently checked out HEAD state.
    pub head: RemoteHead,
    /// The configured origin, when it can be shown safely.
    pub origin: RemoteOrigin,
    /// Whether a push can be offered from the current state.
    pub offer: RemoteOffer,
}

/// The active HEAD state.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(tag = "kind")]
pub enum RemoteHead {
    /// HEAD points at an unborn local branch.
    Unborn {
        /// Initial branch name when HEAD is symbolic.
        branch: Option<String>,
    },
    /// HEAD points directly at a commit.
    Detached {
        /// Full commit id targeted by HEAD.
        tip: String,
    },
    /// HEAD points at a local branch and commit.
    Branch {
        /// Checked out local branch name.
        branch: String,
        /// Full commit id targeted by the branch.
        tip: String,
    },
}

/// Safe display state for origin.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(tag = "kind")]
pub enum RemoteOrigin {
    /// No origin URL or push URL is configured.
    Absent,
    /// Origin exists and has a safe display URL.
    Present {
        /// Sanitized origin URL.
        url: String,
    },
    /// Origin exists but cannot be represented without leaking unsafe data.
    Unavailable,
}

/// Whether the current branch can be pushed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(tag = "kind")]
pub enum RemoteOffer {
    /// A specific prerequisite prevents a safe push.
    Blocked {
        /// Why the push is unavailable.
        reason: RemoteBlockReason,
    },
    /// A complete snapshot for a push confirmation.
    Ready {
        /// Complete plan to show before a push.
        plan: PushPlan,
    },
}

/// A typed reason that no push can be offered.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(tag = "kind")]
pub enum RemoteBlockReason {
    /// There is no commit to send.
    NeedsCommit,
    /// HEAD is detached and has no branch name.
    DetachedHead,
    /// No origin is configured.
    NoOrigin,
    /// Branch tracking configuration is incomplete or ambiguous.
    InvalidTracking,
    /// Remote destination cannot be safely resolved.
    UnsafeDestination,
}

/// Immutable destination snapshot that later push confirmation must match.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Serialize, Type)]
pub struct PushPlan {
    /// Canonical repository root.
    pub root: String,
    /// Whether this is the first push or an existing tracked push.
    pub mode: PushMode,
    /// Checked out local branch.
    pub branch: String,
    /// Full commit id to send.
    pub tip: String,
    /// Remote name.
    pub remote: String,
    /// Full branch reference on the destination.
    pub target_ref: String,
    /// Effective push destination without embedded credentials.
    pub push_url: String,
}

/// Push mode captured in a plan.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Serialize, Type)]
#[serde(tag = "kind")]
pub enum PushMode {
    /// Publish a branch without existing tracking configuration.
    First,
    /// Send to the branch's configured upstream.
    Tracked,
}

/// Reads the active repository's branch, origin and effective push destination.
/// Unsafe or ambiguous configuration is represented as a blocked offer.
///
/// # Errors
///
/// Returns an error if opening the authorized repository fails, its path is not valid
/// Unicode, or Git cannot read a valid HEAD state.
pub fn get_remote_setup(active: &ActiveRepo) -> Result<RemoteSetup, AppError> {
    let repository = active.open()?;
    let root = active
        .path()
        .to_str()
        .ok_or_else(|| AppError::InvalidRepository("Repository path must be valid Unicode".into()))?
        .to_owned();
    let head = match repository.head() {
        Ok(head) if head.is_branch() => {
            let branch = head
                .shorthand()
                .map_err(|error| AppError::Git(error.message().to_owned()))?
                .to_owned();
            match head.target() {
                Some(tip) => RemoteHead::Branch {
                    branch,
                    tip: tip.to_string(),
                },
                None => RemoteHead::Unborn {
                    branch: Some(branch),
                },
            }
        }
        Ok(head) => match head.target() {
            Some(tip) => RemoteHead::Detached {
                tip: tip.to_string(),
            },
            None => return Err(AppError::Git("HEAD has no target".into())),
        },
        Err(error) if error.code() == ErrorCode::UnbornBranch => {
            let branch = repository
                .find_reference("HEAD")
                .ok()
                .and_then(|head| head.symbolic_target().ok().flatten().map(str::to_owned))
                .and_then(|target| target.strip_prefix("refs/heads/").map(str::to_owned));
            RemoteHead::Unborn { branch }
        }
        Err(error) => return Err(AppError::Git(error.message().to_owned())),
    };
    let origin = match repository.find_remote(ORIGIN) {
        Ok(remote) => {
            let url = remote.url().unwrap_or_default();
            match safe_remote_address(url) {
                Some(url) => RemoteOrigin::Present { url },
                None => RemoteOrigin::Unavailable,
            }
        }
        Err(error) if error.code() == ErrorCode::NotFound => RemoteOrigin::Absent,
        Err(error) => return Err(AppError::Git(error.message().to_owned())),
    };
    let offer = match &head {
        RemoteHead::Unborn { .. } => RemoteOffer::Blocked {
            reason: RemoteBlockReason::NeedsCommit,
        },
        RemoteHead::Detached { .. } => RemoteOffer::Blocked {
            reason: RemoteBlockReason::DetachedHead,
        },
        RemoteHead::Branch { branch, tip } => {
            let config = repository.config()?;
            let remote_key = format!("branch.{branch}.remote");
            let merge_key = format!("branch.{branch}.merge");
            let remote_name = single_config_value(&config, &remote_key)?;
            let target_ref = single_config_value(&config, &merge_key)?;
            match (remote_name, target_ref) {
                (None, None) if matches!(origin, RemoteOrigin::Absent) => RemoteOffer::Blocked {
                    reason: RemoteBlockReason::NoOrigin,
                },
                (None, None) => make_push_plan(
                    &repository,
                    &root,
                    branch,
                    tip,
                    ORIGIN,
                    &format!("refs/heads/{branch}"),
                    PushMode::First,
                ),
                (Some(remote_name), Some(target_ref))
                    if !remote_name.is_empty() && valid_branch_ref(&target_ref) =>
                {
                    make_push_plan(
                        &repository,
                        &root,
                        branch,
                        tip,
                        &remote_name,
                        &target_ref,
                        PushMode::Tracked,
                    )
                }
                _ => RemoteOffer::Blocked {
                    reason: RemoteBlockReason::InvalidTracking,
                },
            }
        }
    };
    Ok(RemoteSetup {
        root,
        head,
        origin,
        offer,
    })
}

fn single_config_value(config: &Config, key: &str) -> Result<Option<String>, AppError> {
    let mut entries = match config.multivar(key, None) {
        Ok(entries) => entries,
        Err(error) if error.code() == ErrorCode::NotFound => return Ok(None),
        Err(error) => return Err(AppError::Git(error.message().to_owned())),
    };
    let Some(entry) = entries.next() else {
        return Ok(None);
    };
    let entry = entry.map_err(|error| AppError::Git(error.message().to_owned()))?;
    let value = entry
        .value()
        .map_err(|error| AppError::Git(error.message().to_owned()))?
        .to_owned();
    if entries.next().is_some() {
        return Ok(Some(String::new()));
    }
    Ok(Some(value))
}

fn make_push_plan(
    repository: &Repository,
    root: &str,
    branch: &str,
    tip: &str,
    remote_name: &str,
    target_ref: &str,
    mode: PushMode,
) -> RemoteOffer {
    let result = (|| {
        let remote = repository.find_remote(remote_name).ok()?;
        let url = remote
            .pushurl()
            .ok()
            .flatten()
            .or_else(|| remote.url().ok())?;
        let push_url = safe_remote_address(url)?;
        Some(PushPlan {
            root: root.to_owned(),
            mode,
            branch: branch.to_owned(),
            tip: tip.to_owned(),
            remote: remote_name.to_owned(),
            target_ref: target_ref.to_owned(),
            push_url,
        })
    })();
    result.map_or(
        RemoteOffer::Blocked {
            reason: RemoteBlockReason::UnsafeDestination,
        },
        |plan| RemoteOffer::Ready { plan },
    )
}

fn valid_branch_ref(value: &str) -> bool {
    value.starts_with("refs/heads/") && git2::Reference::is_valid_name(value)
}

fn safe_remote_address(value: &str) -> Option<String> {
    if value.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return None;
    }
    if let Ok(mut parsed) = Url::parse(value) {
        if matches!(parsed.scheme(), "http" | "https") {
            parsed.set_password(None).ok()?;
            parsed.set_username("").ok()?;
            parsed.set_query(None);
            parsed.set_fragment(None);
            return Some(parsed.into());
        }
        if parsed.scheme() == "ssh" {
            if parsed.password().is_some() {
                return None;
            }
            parsed.set_query(None);
            parsed.set_fragment(None);
            return Some(parsed.into());
        }
        if parsed.password().is_some()
            || !parsed.username().is_empty()
            || parsed.query().is_some()
            || parsed.fragment().is_some()
        {
            return None;
        }
        return Some(parsed.into());
    }
    if (value.starts_with("git@") && value.split_once(':').is_some())
        || Path::new(value).is_absolute()
        || value.starts_with("./")
        || value.starts_with("../")
    {
        Some(value.to_owned())
    } else {
        None
    }
}

/// The result of initializing a repository.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
pub struct InitOutcome {
    /// Name of the unborn initial branch.
    pub branch: String,
}

/// The result of connecting a repository to a remote.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Type)]
#[serde(tag = "status")]
pub enum ConnectOutcome {
    /// `origin` was added.
    Connected {
        /// URL stored as `origin`.
        url: String,
    },
    /// `origin` was already configured; nothing was written.
    OriginExists {
        /// URL of the existing `origin`, without embedded secrets.
        url: String,
    },
}

/// Initializes an empty repository in `path` with no commits.
///
/// The initial branch is the user's `init.defaultBranch`, or `main` when unset.
///
/// # Errors
///
/// Returns [`AppError::InvalidRepository`] when `path` is not a folder or is
/// already inside a repository (the message names the containing root), and
/// [`AppError::Git`] when libgit2 cannot inspect the parent folders or create
/// the repository.
pub fn init_repository(path: &Path) -> Result<InitOutcome, AppError> {
    let config = Config::open_default().ok();
    init_repository_with(path, config.as_ref())
}

/// Same as [`init_repository`], reading `init.defaultBranch` from `config`
/// instead of the user's configuration. `None` means no configuration.
///
/// # Errors
///
/// See [`init_repository`].
pub fn init_repository_with(path: &Path, config: Option<&Config>) -> Result<InitOutcome, AppError> {
    if !path.is_dir() {
        return Err(AppError::InvalidRepository(format!(
            "{} is not a folder",
            path.display()
        )));
    }
    // Only "not found" proves there is no containing repository. Any other
    // failure (unsupported format, ownership) must not lead to a nested one.
    match Repository::discover(path) {
        Ok(existing) => {
            let root = existing
                .workdir()
                .unwrap_or_else(|| existing.path())
                .display()
                .to_string();
            return Err(AppError::InvalidRepository(format!(
                "the folder is already inside the repository at {root}"
            )));
        }
        Err(error) if error.code() == ErrorCode::NotFound => {}
        Err(error) => return Err(AppError::Git(error.message().to_owned())),
    }

    let branch = config
        .and_then(|config| config.get_string("init.defaultBranch").ok())
        .map(|name| name.trim().to_owned())
        .filter(|name| !name.is_empty())
        .unwrap_or_else(|| FALLBACK_BRANCH.to_owned());

    let mut options = RepositoryInitOptions::new();
    options
        .initial_head(&branch)
        .map_err(|error| AppError::Git(error.message().to_owned()))?;
    Repository::init_opts(path, &options)
        .map_err(|error| AppError::Git(error.message().to_owned()))?;
    Ok(InitOutcome { branch })
}

/// Adds `url` as the `origin` of `active`, unless it already has one.
///
/// Accepts `https://host/path`, `ssh://[user@]host[:port]/path` and
/// `git@host:path`. Only the form is checked; the remote is not contacted.
///
/// # Errors
///
/// Returns [`AppError::InvalidInput`] for any other form or a URL carrying
/// credentials (the message never repeats the URL),
/// [`AppError::RepositoryBusy`] when another write holds the repository, and a
/// repository or Git error when the configuration cannot be read or written.
pub fn connect_origin(active: &ActiveRepo, url: &str) -> Result<ConnectOutcome, AppError> {
    validate_remote_url(url)?;
    with_repository_write_lock(active, || {
        let repository = active.open()?;
        match repository.find_remote(ORIGIN) {
            Ok(existing) => {
                return Ok(ConnectOutcome::OriginExists {
                    url: redact(&String::from_utf8_lossy(existing.url_bytes())),
                });
            }
            Err(error) if error.code() == ErrorCode::NotFound => {}
            Err(error) => return Err(error.into()),
        }
        repository.remote(ORIGIN, url)?;
        Ok(ConnectOutcome::Connected {
            url: url.to_owned(),
        })
    })
}

fn validate_remote_url(url: &str) -> Result<(), AppError> {
    // `Url` silently drops or rewrites these, while Git stores the raw text.
    let clean = !url
        .chars()
        .any(|c| c.is_whitespace() || c.is_control() || c == '\\');
    let valid = clean
        && if let Some(rest) = url.strip_prefix("https://") {
            is_https(url, rest)
        } else if url.starts_with("ssh://") {
            is_ssh(url)
        } else {
            url.strip_prefix("git@").is_some_and(is_scp_target)
        };
    if valid {
        Ok(())
    } else {
        Err(AppError::InvalidInput(
            "use an HTTPS or SSH repository URL without embedded credentials".into(),
        ))
    }
}

fn is_https(url: &str, rest: &str) -> bool {
    // The raw authority is checked because `Url` accepts extra slashes and an
    // empty user name.
    let authority = rest.split(['/', '?', '#']).next().unwrap_or_default();
    !authority.is_empty()
        && !authority.contains('@')
        && Url::parse(url).is_ok_and(|parsed| has_repository_path(&parsed))
}

fn is_ssh(url: &str) -> bool {
    Url::parse(url).is_ok_and(|parsed| {
        // An encoded ':' in the user name would hide a password.
        let user = parsed.username();
        parsed.password().is_none()
            && !user.contains('%')
            && !user.starts_with('-')
            && has_repository_path(&parsed)
    })
}

fn has_repository_path(url: &Url) -> bool {
    // A leading '-' would be read by `ssh` as an option.
    url.host_str()
        .is_some_and(|host| !host.is_empty() && !host.starts_with('-'))
        && !url.path().trim_matches('/').is_empty()
        && url.query().is_none()
        && url.fragment().is_none()
}

/// Checks the `host:path` part of the scp-like form.
fn is_scp_target(target: &str) -> bool {
    target.split_once(':').is_some_and(|(host, path)| {
        !host.is_empty()
            && !host.starts_with('-')
            && !host.contains(['/', '@'])
            && !path.is_empty()
            && !path.starts_with('-')
    })
}

/// Removes secrets from a URL configured outside the app: HTTP user info,
/// query and fragment, and any other scheme's password.
fn redact(url: &str) -> String {
    let Ok(mut parsed) = Url::parse(url) else {
        return url.to_owned();
    };
    let http = matches!(parsed.scheme(), "http" | "https");
    let has_secret = parsed.password().is_some()
        || (http
            && (!parsed.username().is_empty()
                || parsed.query().is_some()
                || parsed.fragment().is_some()));
    if !has_secret {
        return url.to_owned();
    }
    // These setters only fail for URLs without a host, which hold no user info.
    let _ = parsed.set_password(None);
    if http {
        let _ = parsed.set_username("");
        parsed.set_query(None);
        parsed.set_fragment(None);
    }
    parsed.into()
}
