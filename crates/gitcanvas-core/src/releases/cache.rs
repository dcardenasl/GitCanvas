//! Bounded JSON cache for GitHub release metadata.

use std::{
    fs::{self, File, OpenOptions},
    io::Read,
    path::{Path, PathBuf},
    sync::{Mutex, MutexGuard, PoisonError},
    time::{SystemTime, UNIX_EPOCH},
};

use fs2::FileExt;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::{
    error::AppError,
    github::clone::RepositoryName,
    releases::{GitlabReleaseRecord, ReleaseInfo, ReleaseSource},
};

/// Maximum cached GitHub repositories.
pub const MAX_REPOSITORIES: usize = 50;
/// Maximum total disk use for cached release metadata.
pub const MAX_TOTAL_BYTES: u64 = 20 * 1024 * 1024;

const CACHE_SUBDIRECTORY: &str = "releases";
const GITLAB_CACHE_SUBDIRECTORY: &str = "releases-gitlab";
const CACHE_VERSION: u32 = 1;
const GITLAB_CACHE_VERSION: u32 = 1;
const LOCK_FILE: &str = ".cache.lock";
const TEMP_PREFIX: &str = ".release.tmp-";

static CACHE_WRITE_MUTEX: Mutex<()> = Mutex::new(());

/// Cached provider data; local tag information is deliberately not persisted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct CachedReleaseData {
    pub source: ReleaseSource,
    pub releases: Vec<ReleaseInfo>,
    pub truncated: bool,
    pub captured_at: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct StoredReleaseData {
    version: u32,
    source: ReleaseSource,
    releases: Vec<ReleaseInfo>,
    truncated: bool,
    captured_at: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct StoredGitlabReleaseData {
    version: u32,
    source: ReleaseSource,
    releases: Vec<GitlabReleaseRecord>,
    truncated: bool,
    captured_at: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct CachedGitlabReleaseData {
    pub source: ReleaseSource,
    pub releases: Vec<GitlabReleaseRecord>,
    pub truncated: bool,
    pub captured_at: String,
}

struct CacheFile {
    path: PathBuf,
    name: String,
    bytes: u64,
    modified: SystemTime,
    provider_order: u8,
}

fn cache_root(data_dir: &Path) -> PathBuf {
    data_dir.join(CACHE_SUBDIRECTORY)
}

fn gitlab_cache_root(data_dir: &Path) -> PathBuf {
    data_dir.join(GITLAB_CACHE_SUBDIRECTORY)
}

fn repository_entry(source: &ReleaseSource) -> Result<String, AppError> {
    let (owner, name) = match source {
        ReleaseSource::Github { owner, name } => (owner, name),
        ReleaseSource::Gitlab { .. } => return Err(AppError::UnsupportedSource),
    };
    RepositoryName::parse(&format!("{owner}/{name}"))
        .map(|repository| format!("{}.json", repository.cache_entry()))
}

fn gitlab_entry(source: &ReleaseSource) -> Result<String, AppError> {
    let ReleaseSource::Gitlab { path } = source else {
        return Err(AppError::UnsupportedSource);
    };
    let digest = Sha256::digest(path.as_bytes());
    Ok(format!("{digest:x}.json"))
}

fn lock_cache(root: &Path, create: bool) -> Result<Option<File>, AppError> {
    if create {
        fs::create_dir_all(root)?;
    } else if !root.exists() {
        return Ok(None);
    }
    let lock = OpenOptions::new()
        .create(true)
        .truncate(false)
        .read(true)
        .write(true)
        .open(root.join(LOCK_FILE))?;
    lock.lock_exclusive()?;
    Ok(Some(lock))
}

fn process_write_lock() -> MutexGuard<'static, ()> {
    CACHE_WRITE_MUTEX
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
}

/// Reads one cache entry without allowing the file to exceed the total cache budget.
pub(crate) fn load(
    data_dir: &Path,
    source: &ReleaseSource,
) -> Result<Option<CachedReleaseData>, AppError> {
    let root = cache_root(data_dir);
    let Some(_lock) = lock_cache(&root, false)? else {
        return Ok(None);
    };
    let path = root.join(repository_entry(source)?);
    let metadata = match fs::symlink_metadata(&path) {
        Ok(metadata) if metadata.file_type().is_file() => metadata,
        Ok(_) => return Ok(None),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(error.into()),
    };
    if metadata.len() > MAX_TOTAL_BYTES {
        return Ok(None);
    }

    let file = File::open(path)?;
    let mut bytes = Vec::new();
    file.take(MAX_TOTAL_BYTES.saturating_add(1))
        .read_to_end(&mut bytes)?;
    if u64::try_from(bytes.len()).map_or(true, |length| length > MAX_TOTAL_BYTES) {
        return Ok(None);
    }
    let Ok(stored) = serde_json::from_slice::<StoredReleaseData>(&bytes) else {
        return Ok(None);
    };
    if stored.version != CACHE_VERSION || stored.source != *source {
        return Ok(None);
    }
    Ok(Some(CachedReleaseData {
        source: stored.source,
        releases: stored.releases,
        truncated: stored.truncated,
        captured_at: stored.captured_at,
    }))
}

/// Reads one versioned GitLab cache entry without crossing provider boundaries.
pub(crate) fn load_gitlab(
    data_dir: &Path,
    source: &ReleaseSource,
) -> Result<Option<CachedGitlabReleaseData>, AppError> {
    let root = gitlab_cache_root(data_dir);
    let Some(_lock) = lock_cache(&root, false)? else {
        return Ok(None);
    };
    let name = gitlab_entry(source)?;
    let path = root.join(&name);
    let metadata = match fs::symlink_metadata(&path) {
        Ok(metadata) if metadata.file_type().is_file() => metadata,
        Ok(_) => return Ok(None),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(error.into()),
    };
    if metadata.len() > MAX_TOTAL_BYTES {
        return Ok(None);
    }
    let mut bytes = Vec::new();
    File::open(&path)?
        .take(MAX_TOTAL_BYTES.saturating_add(1))
        .read_to_end(&mut bytes)?;
    if u64::try_from(bytes.len()).map_or(true, |length| length > MAX_TOTAL_BYTES) {
        return Ok(None);
    }
    let Ok(stored) = serde_json::from_slice::<StoredGitlabReleaseData>(&bytes) else {
        return Ok(None);
    };
    let source_matches_name =
        gitlab_entry(&stored.source).is_ok_and(|stored_name| stored_name == name);
    if stored.version != GITLAB_CACHE_VERSION || stored.source != *source || !source_matches_name {
        if stored.source != *source || !source_matches_name {
            fs::remove_file(path)?;
        }
        return Ok(None);
    }
    Ok(Some(CachedGitlabReleaseData {
        source: stored.source,
        releases: stored.releases,
        truncated: stored.truncated,
        captured_at: stored.captured_at,
    }))
}

/// Writes one entry and evicts the oldest entries until both bounds hold.
///
/// Returns `false` when this single entry cannot fit within the cache budget;
/// a fresh API response remains usable even when it is not cacheable.
pub(crate) fn store(
    data_dir: &Path,
    source: &ReleaseSource,
    releases: &[ReleaseInfo],
    truncated: bool,
) -> Result<bool, AppError> {
    let root = cache_root(data_dir);
    let gitlab_root = gitlab_cache_root(data_dir);
    let _process_lock = process_write_lock();
    let _github_lock = lock_cache(&root, true)?;
    let _gitlab_lock = lock_cache(&gitlab_root, true)?;
    let name = repository_entry(source)?;
    let captured_at = unix_seconds().to_string();
    let stored = StoredReleaseData {
        version: CACHE_VERSION,
        source: source.clone(),
        releases: releases.to_vec(),
        truncated,
        captured_at,
    };
    let bytes = serde_json::to_vec(&stored).map_err(|error| {
        AppError::Internal(format!("could not serialize release cache: {error}"))
    })?;
    let size = u64::try_from(bytes.len()).map_err(|_| {
        AppError::ResourceLimitExceeded("release cache entry is too large".to_owned())
    })?;
    if size > MAX_TOTAL_BYTES {
        return Ok(false);
    }

    let mut temporary = tempfile::Builder::new()
        .prefix(TEMP_PREFIX)
        .tempfile_in(&root)?;
    std::io::Write::write_all(&mut temporary, &bytes)?;
    temporary.as_file().sync_all()?;

    let target = root.join(&name);
    let mut entries = cache_files(&root, 0)?;
    entries.extend(cache_files(&gitlab_root, 1)?);
    let existing_size = entries
        .iter()
        .filter(|entry| entry.path != target)
        .fold(0_u64, |total, entry| total.saturating_add(entry.bytes));
    let existing_count = entries.iter().filter(|entry| entry.path != target).count();
    entries.retain(|entry| entry.path != target);
    entries.sort_by(|left, right| {
        left.modified
            .cmp(&right.modified)
            .then_with(|| left.provider_order.cmp(&right.provider_order))
            .then_with(|| left.name.cmp(&right.name))
    });

    let mut total = existing_size;
    let mut count = existing_count;
    while count.saturating_add(1) > MAX_REPOSITORIES || total.saturating_add(size) > MAX_TOTAL_BYTES
    {
        let Some(oldest) = entries.first() else {
            return Ok(false);
        };
        fs::remove_file(&oldest.path)?;
        total = total.saturating_sub(oldest.bytes);
        count = count.saturating_sub(1);
        entries.remove(0);
    }

    temporary
        .persist(&target)
        .map_err(|failure| AppError::from(failure.error))?;
    Ok(true)
}

/// Writes one GitLab entry and evicts across both provider roots under both locks.
pub(crate) fn store_gitlab(
    data_dir: &Path,
    source: &ReleaseSource,
    releases: &[GitlabReleaseRecord],
    truncated: bool,
) -> Result<bool, AppError> {
    let ReleaseSource::Gitlab { .. } = source else {
        return Err(AppError::UnsupportedSource);
    };
    let root = gitlab_cache_root(data_dir);
    let github_root = cache_root(data_dir);
    let _process_lock = process_write_lock();
    let _github_lock = lock_cache(&github_root, true)?;
    let _gitlab_lock = lock_cache(&root, true)?;
    let name = gitlab_entry(source)?;
    let stored = StoredGitlabReleaseData {
        version: GITLAB_CACHE_VERSION,
        source: source.clone(),
        releases: releases.to_vec(),
        truncated,
        captured_at: unix_seconds().to_string(),
    };
    let bytes = serde_json::to_vec(&stored).map_err(|error| {
        AppError::Internal(format!("could not serialize GitLab release cache: {error}"))
    })?;
    let size = u64::try_from(bytes.len()).map_err(|_| {
        AppError::ResourceLimitExceeded("GitLab release cache entry is too large".to_owned())
    })?;
    if size > MAX_TOTAL_BYTES {
        return Ok(false);
    }
    let mut temporary = tempfile::Builder::new()
        .prefix(TEMP_PREFIX)
        .tempfile_in(&root)?;
    std::io::Write::write_all(&mut temporary, &bytes)?;
    temporary.as_file().sync_all()?;

    let target = root.join(&name);
    let mut entries = cache_files(&github_root, 0)?;
    entries.extend(cache_files(&root, 1)?);
    let existing_size = entries
        .iter()
        .filter(|entry| entry.path != target)
        .fold(0_u64, |total, entry| total.saturating_add(entry.bytes));
    let existing_count = entries.iter().filter(|entry| entry.path != target).count();
    entries.retain(|entry| entry.path != target);
    entries.sort_by(|left, right| {
        left.modified
            .cmp(&right.modified)
            .then_with(|| left.provider_order.cmp(&right.provider_order))
            .then_with(|| left.name.cmp(&right.name))
    });

    let mut total = existing_size;
    let mut count = existing_count;
    while count.saturating_add(1) > MAX_REPOSITORIES || total.saturating_add(size) > MAX_TOTAL_BYTES
    {
        let Some(oldest) = entries.first() else {
            return Ok(false);
        };
        fs::remove_file(&oldest.path)?;
        total = total.saturating_sub(oldest.bytes);
        count = count.saturating_sub(1);
        entries.remove(0);
    }
    temporary
        .persist(&target)
        .map_err(|failure| AppError::from(failure.error))?;
    Ok(true)
}

fn cache_files(root: &Path, provider_order: u8) -> Result<Vec<CacheFile>, AppError> {
    let mut files = Vec::new();
    for entry in fs::read_dir(root)? {
        let entry = entry?;
        let path = entry.path();
        let file_name = entry.file_name();
        let Some(name) = file_name.to_str() else {
            continue;
        };
        let is_json_extension = Path::new(name)
            .extension()
            .is_some_and(|extension| extension.eq_ignore_ascii_case("json"));
        if name.starts_with('.') || !is_json_extension || !name.as_bytes().ends_with(b".json") {
            continue;
        }
        let Some(repository) = name.strip_suffix(".json") else {
            continue;
        };
        let valid_name = if provider_order == 0 {
            repository.split_once("__").is_some_and(|(owner, repo)| {
                RepositoryName::parse(&format!("{owner}/{repo}")).is_ok()
            })
        } else {
            repository.len() == 64
                && repository
                    .bytes()
                    .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
        };
        if !valid_name {
            continue;
        }
        let metadata = fs::symlink_metadata(&path)?;
        if !metadata.file_type().is_file() {
            continue;
        }
        files.push(CacheFile {
            path,
            name: name.to_owned(),
            bytes: metadata.len(),
            modified: metadata.modified().unwrap_or(UNIX_EPOCH),
            provider_order,
        });
    }
    Ok(files)
}

fn unix_seconds() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_secs())
}

#[cfg(test)]
mod tests {
    use std::{fs, path::Path};

    use filetime::{set_file_mtime, FileTime};

    use super::{
        gitlab_cache_root, gitlab_entry, load, load_gitlab, store, store_gitlab,
        CachedGitlabReleaseData, MAX_REPOSITORIES, MAX_TOTAL_BYTES,
    };
    use crate::{releases::GitlabReleaseRecord, releases::ReleaseInfo, releases::ReleaseSource};

    fn source(index: usize) -> ReleaseSource {
        ReleaseSource::Github {
            owner: format!("owner{index}"),
            name: "repo".to_owned(),
        }
    }

    fn gitlab_source(path: &str) -> ReleaseSource {
        ReleaseSource::Gitlab {
            path: path.to_owned(),
        }
    }

    fn gitlab_release(tag: &str) -> GitlabReleaseRecord {
        GitlabReleaseRecord {
            tag_name: tag.to_owned(),
            name: Some("GitLab release".to_owned()),
            notes: "notes".to_owned(),
            html_url: Some("https://gitlab.com/group/repo/-/releases/v1".to_owned()),
            published_at: Some("2026-11-22T00:00:00Z".to_owned()),
            upcoming: false,
        }
    }

    fn release(notes: String) -> ReleaseInfo {
        ReleaseInfo {
            id: 1,
            tag_name: "v1".to_owned(),
            name: Some("Release".to_owned()),
            notes,
            html_url: Some("https://github.com/owner/repo/releases/tag/v1".to_owned()),
            prerelease: false,
            published_at: Some("2026-11-22T00:00:00Z".to_owned()),
        }
    }

    fn cache_file(data_dir: &Path, source: &ReleaseSource) -> std::path::PathBuf {
        let (owner, name) = match source {
            ReleaseSource::Github { owner, name } => (owner, name),
            ReleaseSource::Gitlab { .. } => panic!("GitLab does not use the GitHub cache"),
        };
        data_dir
            .join("releases")
            .join(format!("{owner}__{name}.json"))
    }

    fn gitlab_cache_file(data_dir: &Path, source: &ReleaseSource) -> std::path::PathBuf {
        gitlab_cache_root(data_dir).join(gitlab_entry(source).unwrap())
    }

    #[test]
    fn stores_and_loads_provider_data_with_capture_time_and_no_local_tag_snapshot() {
        let directory = tempfile::tempdir().unwrap();
        let source = source(0);
        let releases = [release("notes".to_owned())];

        assert!(store(directory.path(), &source, &releases, true).unwrap());
        let cached = load(directory.path(), &source).unwrap().unwrap();

        assert_eq!(cached.source, source);
        assert_eq!(cached.releases, releases);
        assert!(cached.truncated);
        assert!(!cached.captured_at.is_empty());
        assert!(cache_file(directory.path(), &source).is_file());
    }

    #[test]
    fn loads_a_v0_9_github_cache_fixture_offline_with_the_original_v1_schema() {
        let directory = tempfile::tempdir().unwrap();
        let source = source(0);
        let path = cache_file(directory.path(), &source);
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(
            &path,
            r#"{"version":1,"source":{"github":{"owner":"owner0","name":"repo"}},"releases":[{"id":7,"tag_name":"v1.0","name":"Release","notes":"cached offline","html_url":"https://github.com/owner0/repo/releases/tag/v1.0","prerelease":false,"published_at":"2026-11-22T00:00:00Z"}],"truncated":false,"captured_at":"1763769600"}"#,
        )
        .unwrap();

        let cached = load(directory.path(), &source).unwrap().unwrap();
        let stored: serde_json::Value = serde_json::from_slice(&fs::read(&path).unwrap()).unwrap();

        assert_eq!(cached.releases[0].notes, "cached offline");
        assert_eq!(cached.captured_at, "1763769600");
        assert_eq!(
            stored
                .as_object()
                .unwrap()
                .keys()
                .cloned()
                .collect::<Vec<_>>(),
            ["captured_at", "releases", "source", "truncated", "version"]
        );
    }

    #[test]
    fn gitlab_cache_uses_a_separate_hashed_root_and_versioned_record() {
        let directory = tempfile::tempdir().unwrap();
        let github = source(0);
        let gitlab = gitlab_source("Group/Subgroup/Repo");
        let releases = [gitlab_release("v1.0")];

        assert!(store(
            directory.path(),
            &github,
            &[release("github".to_owned())],
            false
        )
        .unwrap());
        assert!(store_gitlab(directory.path(), &gitlab, &releases, true).unwrap());
        let cached = load_gitlab(directory.path(), &gitlab).unwrap().unwrap();

        assert!(matches!(cached, CachedGitlabReleaseData { .. }));
        assert_eq!(cached.source, gitlab);
        assert_eq!(cached.releases, releases);
        assert!(cached.truncated);
        assert!(gitlab_cache_file(directory.path(), &cached.source).is_file());
        assert!(cache_file(directory.path(), &github).is_file());
        assert!(gitlab_cache_file(directory.path(), &cached.source)
            .starts_with(directory.path().join("releases-gitlab")));
    }

    #[test]
    fn gitlab_cache_removes_an_entry_whose_source_does_not_match_its_hash() {
        let directory = tempfile::tempdir().unwrap();
        let source = gitlab_source("Group/Repo");
        let other_source = gitlab_source("Other/Repo");
        let entry = gitlab_cache_file(directory.path(), &source);
        assert!(store_gitlab(directory.path(), &source, &[gitlab_release("v1")], false).unwrap());
        let mut stored =
            serde_json::from_slice::<super::StoredGitlabReleaseData>(&fs::read(&entry).unwrap())
                .unwrap();
        stored.source = other_source;
        fs::write(&entry, serde_json::to_vec(&stored).unwrap()).unwrap();

        assert!(load_gitlab(directory.path(), &source).unwrap().is_none());
        assert!(!entry.exists());
    }

    #[test]
    fn gitlab_write_enforces_the_repository_cap_across_both_provider_roots() {
        let directory = tempfile::tempdir().unwrap();
        for index in 0..MAX_REPOSITORIES {
            assert!(store(
                directory.path(),
                &source(index),
                &[release(index.to_string())],
                false
            )
            .unwrap());
        }
        let gitlab = gitlab_source("Group/Repo");
        assert!(store_gitlab(directory.path(), &gitlab, &[gitlab_release("v1")], false).unwrap());

        let github_count = fs::read_dir(directory.path().join("releases"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| {
                entry
                    .path()
                    .extension()
                    .is_some_and(|extension| extension == "json")
            })
            .count();
        let gitlab_count = fs::read_dir(directory.path().join("releases-gitlab"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| {
                entry
                    .path()
                    .extension()
                    .is_some_and(|extension| extension == "json")
            })
            .count();
        assert_eq!(github_count + gitlab_count, MAX_REPOSITORIES);
        assert_eq!(gitlab_count, 1);
    }

    #[test]
    fn concurrent_provider_writes_keep_all_entries_under_the_process_mutex() {
        let directory = tempfile::tempdir().unwrap();
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(4));
        let writers: Vec<_> = (0..4)
            .map(|index| {
                let barrier = barrier.clone();
                let root = directory.path().to_path_buf();
                std::thread::spawn(move || {
                    barrier.wait();
                    let source = gitlab_source(&format!("Group/Repo{index}"));
                    store_gitlab(&root, &source, &[gitlab_release("v1")], false).unwrap()
                })
            })
            .collect();
        for writer in writers {
            assert!(writer.join().unwrap());
        }

        let cached = (0..4)
            .map(|index| {
                load_gitlab(
                    directory.path(),
                    &gitlab_source(&format!("Group/Repo{index}")),
                )
                .unwrap()
            })
            .collect::<Vec<_>>();
        assert!(cached.iter().all(Option::is_some));
    }

    #[test]
    fn concurrent_mixed_provider_writes_and_reads_keep_the_shared_repository_cap() {
        let directory = tempfile::tempdir().unwrap();
        let root = directory.path().to_path_buf();
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(3));
        let github_barrier = barrier.clone();
        let github_root = root.clone();
        let github_writer = std::thread::spawn(move || {
            github_barrier.wait();
            for index in 0..30 {
                store(
                    &github_root,
                    &source(index),
                    &[release(index.to_string())],
                    false,
                )
                .unwrap();
            }
        });
        let gitlab_barrier = barrier.clone();
        let gitlab_root = root.clone();
        let gitlab_writer = std::thread::spawn(move || {
            gitlab_barrier.wait();
            for index in 0..30 {
                store_gitlab(
                    &gitlab_root,
                    &gitlab_source(&format!("Group/Repo{index}")),
                    &[gitlab_release(&index.to_string())],
                    false,
                )
                .unwrap();
            }
        });
        let reader_barrier = barrier;
        let reader_root = root.clone();
        let reader = std::thread::spawn(move || {
            reader_barrier.wait();
            for index in 0..30 {
                let github = load(&reader_root, &source(index));
                let gitlab =
                    load_gitlab(&reader_root, &gitlab_source(&format!("Group/Repo{index}")));
                assert!(github.is_ok());
                assert!(gitlab.is_ok());
            }
        });
        github_writer.join().unwrap();
        gitlab_writer.join().unwrap();
        reader.join().unwrap();

        let github_count = fs::read_dir(root.join("releases"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "json"))
            .count();
        let gitlab_count = fs::read_dir(root.join("releases-gitlab"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "json"))
            .count();
        assert_eq!(github_count + gitlab_count, MAX_REPOSITORIES);
    }

    #[test]
    fn gitlab_cache_writer_child_process() {
        let Ok(root) = std::env::var("GITCANVAS_CACHE_TEST_ROOT") else {
            return;
        };
        let root = Path::new(&root);
        let provider = std::env::var("GITCANVAS_CACHE_TEST_PROVIDER").unwrap();
        fs::write(root.join(format!("{provider}-started")), b"started").unwrap();
        match provider.as_str() {
            "github" => assert!(store(
                root,
                &source(999),
                &[release("process-github".to_owned())],
                false
            )
            .unwrap()),
            "gitlab" => {
                let mut release = gitlab_release("process-gitlab");
                release.notes = "process-gitlab".to_owned();
                assert!(
                    store_gitlab(root, &gitlab_source("Group/ProcessRepo"), &[release], false)
                        .unwrap()
                );
            }
            other => panic!("unknown cache test provider: {other}"),
        }
        fs::write(root.join(format!("{provider}-finished")), b"finished").unwrap();
    }

    #[test]
    #[allow(clippy::disallowed_methods)] // MV-D19 requires an OS-process file-lock exclusion check.
    fn concurrent_provider_processes_purge_safely_while_readers_observe_complete_entries() {
        let directory = tempfile::tempdir().unwrap();
        let root = directory.path().to_path_buf();
        for index in 0..(MAX_REPOSITORIES - 1) {
            if index % 2 == 0 {
                assert!(
                    store(&root, &source(index), &[release(index.to_string())], false).unwrap()
                );
            } else {
                assert!(store_gitlab(
                    &root,
                    &gitlab_source(&format!("Group/Repo{index}")),
                    &[gitlab_release(&index.to_string())],
                    false
                )
                .unwrap());
            }
        }

        let mut children = ["github", "gitlab"].map(|provider| {
            std::process::Command::new(std::env::current_exe().unwrap())
                .args([
                    "--exact",
                    "releases::cache::tests::gitlab_cache_writer_child_process",
                    "--nocapture",
                ])
                .env("GITCANVAS_CACHE_TEST_ROOT", &root)
                .env("GITCANVAS_CACHE_TEST_PROVIDER", provider)
                .spawn()
                .unwrap()
        });

        let reader_root = root.clone();
        let reader = std::thread::spawn(move || {
            for _ in 0..100 {
                if let Some(cached) = load(&reader_root, &source(999)).unwrap() {
                    assert_eq!(cached.releases[0].notes, "process-github");
                }
                if let Some(cached) =
                    load_gitlab(&reader_root, &gitlab_source("Group/ProcessRepo")).unwrap()
                {
                    assert_eq!(cached.releases[0].notes, "process-gitlab");
                }
                std::thread::yield_now();
            }
        });

        let started_at = std::time::Instant::now();
        while !root.join("github-finished").exists() || !root.join("gitlab-finished").exists() {
            assert!(started_at.elapsed() < std::time::Duration::from_secs(10));
            for (child, provider) in children.iter_mut().zip(["github", "gitlab"]) {
                if !root.join(format!("{provider}-finished")).exists() {
                    assert!(child.try_wait().unwrap().is_none());
                }
            }
            std::thread::yield_now();
        }
        for child in children {
            assert!(child.wait_with_output().unwrap().status.success());
        }
        reader.join().unwrap();

        assert_eq!(
            load(&root, &source(999)).unwrap().unwrap().releases[0].notes,
            "process-github"
        );
        assert_eq!(
            load_gitlab(&root, &gitlab_source("Group/ProcessRepo"))
                .unwrap()
                .unwrap()
                .releases[0]
                .notes,
            "process-gitlab"
        );
        let github_count = fs::read_dir(root.join("releases"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "json"))
            .count();
        let gitlab_count = fs::read_dir(root.join("releases-gitlab"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "json"))
            .count();
        assert_eq!(github_count + gitlab_count, MAX_REPOSITORIES);
    }

    #[test]
    fn unknown_or_corrupt_entries_are_cache_misses() {
        let directory = tempfile::tempdir().unwrap();
        let source = source(0);
        let path = cache_file(directory.path(), &source);
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(&path, b"not json").unwrap();

        assert!(load(directory.path(), &source).unwrap().is_none());

        fs::write(
            &path,
            br#"{"version":99,"source":{"github":{"owner":"owner0","name":"repo"}},"releases":[],"truncated":false,"captured_at":"1"}"#,
        )
        .unwrap();
        assert!(load(directory.path(), &source).unwrap().is_none());
    }

    #[test]
    fn replacing_an_entry_does_not_consume_a_repository_slot() {
        let directory = tempfile::tempdir().unwrap();
        let source = source(0);

        assert!(store(
            directory.path(),
            &source,
            &[release("one".to_owned())],
            false
        )
        .unwrap());
        assert!(store(
            directory.path(),
            &source,
            &[release("two".to_owned())],
            false
        )
        .unwrap());

        let entries = fs::read_dir(directory.path().join("releases"))
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| {
                entry
                    .path()
                    .extension()
                    .is_some_and(|extension| extension == "json")
            })
            .count();
        assert_eq!(entries, 1);
        assert_eq!(
            load(directory.path(), &source).unwrap().unwrap().releases[0].notes,
            "two"
        );
    }

    #[test]
    fn evicts_the_oldest_entry_to_keep_the_repository_cap() {
        let directory = tempfile::tempdir().unwrap();
        for index in 0..MAX_REPOSITORIES {
            assert!(store(
                directory.path(),
                &source(index),
                &[release(index.to_string())],
                false
            )
            .unwrap());
        }
        let oldest = cache_file(directory.path(), &source(0));
        set_file_mtime(&oldest, FileTime::from_unix_time(1, 0)).unwrap();

        assert!(store(
            directory.path(),
            &source(MAX_REPOSITORIES),
            &[release("newest".to_owned())],
            false
        )
        .unwrap());

        assert!(load(directory.path(), &source(0)).unwrap().is_none());
        assert!(load(directory.path(), &source(MAX_REPOSITORIES))
            .unwrap()
            .is_some());
    }

    #[test]
    fn evicts_the_oldest_entry_to_keep_the_total_byte_cap() {
        let directory = tempfile::tempdir().unwrap();
        let notes = "x".repeat(12 * 1024 * 1024);
        let oldest = source(0);
        let newest = source(1);
        assert!(store(directory.path(), &oldest, &[release(notes.clone())], false).unwrap());
        set_file_mtime(
            cache_file(directory.path(), &oldest),
            FileTime::from_unix_time(1, 0),
        )
        .unwrap();

        assert!(store(directory.path(), &newest, &[release(notes)], false).unwrap());

        assert!(load(directory.path(), &oldest).unwrap().is_none());
        assert!(load(directory.path(), &newest).unwrap().is_some());
    }

    #[test]
    fn evicts_old_github_data_when_gitlab_pushes_both_provider_roots_over_byte_cap() {
        let directory = tempfile::tempdir().unwrap();
        let github = source(0);
        let gitlab = gitlab_source("Group/Repo");
        let large_notes = "x".repeat(12 * 1024 * 1024);
        assert!(store(
            directory.path(),
            &github,
            &[release(large_notes.clone())],
            false
        )
        .unwrap());
        set_file_mtime(
            cache_file(directory.path(), &github),
            FileTime::from_unix_time(1, 0),
        )
        .unwrap();

        let mut large_gitlab_release = gitlab_release("v1");
        large_gitlab_release.notes = large_notes;
        assert!(store_gitlab(directory.path(), &gitlab, &[large_gitlab_release], false).unwrap());

        assert!(load(directory.path(), &github).unwrap().is_none());
        assert!(load_gitlab(directory.path(), &gitlab).unwrap().is_some());
    }

    #[test]
    fn entries_over_the_cache_budget_are_not_written() {
        let directory = tempfile::tempdir().unwrap();
        let oversized = "x".repeat(usize::try_from(MAX_TOTAL_BYTES).unwrap());

        assert!(!store(directory.path(), &source(0), &[release(oversized)], false).unwrap());
        assert!(load(directory.path(), &source(0)).unwrap().is_none());
    }
}
