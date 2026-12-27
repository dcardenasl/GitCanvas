//! Local recovery record for stashes and branches the app removes.
//!
//! Every removal appends an entry (kind, SHA, stash message or branch name,
//! date) to a small JSON file kept per repository in the application data
//! directory, and pins the object with a private reference under
//! [`RECOVERY_REF_PREFIX`] so Git cannot collect it while the entry lives.
//!
//! The record is keyed by the canonical Git common directory, so linked
//! worktrees of one repository share it. It holds no credentials and no file
//! contents. Callers hold the repository write lock around these calls; the
//! functions here do not take it themselves.
//!
//! The reference and the entry are written *before* the destructive step. If
//! either cannot be written the call fails and the caller must not proceed.

use std::{
    fmt::Write as _,
    fs,
    io::{Read, Write},
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

use git2::{ErrorCode, Oid, Repository};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use specta::Type;

use crate::{error::AppError, repository::ActiveRepo};

/// Namespace of the private references that keep recoverable objects alive.
///
/// History, the reference snapshot, tag and branch listings and the "unmerged"
/// check read branches, remotes and tags only, so nothing under this prefix is
/// ever shown or counted.
pub const RECOVERY_REF_PREFIX: &str = "refs/gitcanvas/recovery/";

/// Entries kept per repository; the oldest one leaves when a new one arrives.
pub const MAX_ENTRIES: usize = 20;

const SCHEMA_VERSION: u32 = 1;
/// A record larger than this is treated as unreadable instead of being parsed.
const MAX_RECORD_BYTES: u64 = 256 * 1024;
/// Stash messages are user text; keep the record small.
/// Bound on the names tried when earlier references already occupy them.
const MAX_SEQ_PROBES: u64 = 100_000;
const MAX_LABEL_CHARS: usize = 512;

/// What was removed.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum RecoveryKind {
    /// A stash entry that was dropped or popped.
    Stash,
    /// A local branch that was deleted.
    Branch,
}

/// One recoverable removal.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct RecoveryEntry {
    /// Stable identity; also the last component of the private reference.
    pub id: String,
    /// What was removed.
    pub kind: RecoveryKind,
    /// Commit the stash or branch pointed to.
    pub sha: String,
    /// Stash message or branch name.
    pub name: String,
    /// Unix seconds, in decimal, when the entry was recorded.
    pub recorded_at: String,
    /// False once the object no longer exists; undo must not be offered.
    #[serde(default = "recoverable_default")]
    pub recoverable: bool,
}

fn recoverable_default() -> bool {
    true
}

/// Entries of one repository, newest last, plus anything worth telling the user.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct RecoveryList {
    /// Entries in recording order.
    pub entries: Vec<RecoveryEntry>,
    /// Set when an unreadable record was set aside and a new one started.
    pub notice: Option<String>,
}

/// Result of [`RecoveryStore::record`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Recorded {
    /// The entry that now protects the object.
    pub entry: RecoveryEntry,
    /// Set when an unreadable record was set aside before recording.
    pub notice: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
struct RecordFile {
    version: u32,
    next_seq: u64,
    entries: Vec<RecoveryEntry>,
}

impl RecordFile {
    fn empty() -> Self {
        Self {
            version: SCHEMA_VERSION,
            next_seq: 1,
            entries: Vec::new(),
        }
    }
}

/// Recovery records stored under one directory of the application data.
#[derive(Debug, Clone)]
pub struct RecoveryStore {
    dir: PathBuf,
}

impl RecoveryStore {
    /// Uses `dir` for record files. It is created on first write.
    #[must_use]
    pub fn new(dir: impl Into<PathBuf>) -> Self {
        Self { dir: dir.into() }
    }

    /// Path of the record file for the repository's Git common directory.
    ///
    /// # Errors
    /// Fails when the repository cannot be opened or its common directory
    /// cannot be resolved.
    pub fn record_path(&self, active: &ActiveRepo) -> Result<PathBuf, AppError> {
        let common = active.open()?.commondir().canonicalize()?;
        let digest = Sha256::digest(common.to_string_lossy().as_bytes());
        let mut name = String::with_capacity(70);
        for byte in digest {
            // Writing to a String cannot fail.
            let _ = write!(name, "{byte:02x}");
        }
        name.push_str(".json");
        Ok(self.dir.join(name))
    }

    /// Reads the record, marking entries whose object no longer exists.
    ///
    /// An unreadable record is moved aside and an empty list is returned with
    /// a notice.
    ///
    /// # Errors
    /// Fails on filesystem or Git errors other than an unreadable record.
    pub fn list(&self, active: &ActiveRepo) -> Result<RecoveryList, AppError> {
        let path = self.record_path(active)?;
        let (mut file, notice) = load(&path)?;
        let repo = active.open()?;
        for entry in &mut file.entries {
            entry.recoverable = object_exists(&repo, &entry.sha)?;
        }
        Ok(RecoveryList {
            entries: file.entries,
            notice,
        })
    }

    /// Pins `sha` with a private reference and appends an entry for it.
    ///
    /// Call this before the destructive step and proceed only on `Ok`.
    /// Entries beyond [`MAX_ENTRIES`] are evicted, oldest first, together with
    /// their references.
    ///
    /// # Errors
    /// Fails, writing nothing durable, when the object does not exist or the
    /// reference or the record cannot be written, or when the reference of an
    /// entry that would be evicted cannot be deleted.
    pub fn record(
        &self,
        active: &ActiveRepo,
        kind: RecoveryKind,
        sha: &str,
        name: &str,
    ) -> Result<Recorded, AppError> {
        let oid = Oid::from_str(sha)
            .map_err(|_| AppError::InvalidInput("Invalid commit SHA for recovery".into()))?;
        let repo = active.open()?;
        if !object_exists(&repo, sha)? {
            return Err(AppError::Git(
                "The object to keep for recovery does not exist".into(),
            ));
        }
        let path = self.record_path(active)?;
        let (mut file, notice) = load(&path)?;

        // A fresh record restarts its counter while references from an
        // earlier, set-aside record may remain, so skip names already taken.
        let (id, ref_name) = loop {
            let id = format!("{:08}-{sha}", file.next_seq);
            file.next_seq = file.next_seq.saturating_add(1);
            let ref_name = format!("{RECOVERY_REF_PREFIX}{id}");
            match repo.reference(&ref_name, oid, false, "gitcanvas: keep for recovery") {
                Ok(_) => break (id, ref_name),
                Err(error)
                    if error.code() == ErrorCode::Exists && file.next_seq <= MAX_SEQ_PROBES => {}
                Err(error) => return Err(error.into()),
            }
        };

        let entry = RecoveryEntry {
            id,
            kind,
            sha: oid.to_string(),
            name: name.chars().take(MAX_LABEL_CHARS).collect(),
            recorded_at: unix_now(),
            recoverable: true,
        };
        file.entries.push(entry.clone());
        let overflow = file.entries.len().saturating_sub(MAX_ENTRIES);
        let evicted: Vec<RecoveryEntry> = file.entries.drain(..overflow).collect();

        // Evicted references go first, while the old record still lists them:
        // if one cannot be deleted the call fails and nothing changes, so a
        // reference never outlives its entry.
        let mut released: Vec<&RecoveryEntry> = Vec::new();
        for old in &evicted {
            if let Err(error) = delete_ref(&repo, &format!("{RECOVERY_REF_PREFIX}{}", old.id)) {
                restore_refs(&repo, &released);
                let _ = delete_ref(&repo, &ref_name);
                return Err(error);
            }
            released.push(old);
        }

        if let Err(error) = write_atomic(&path, &file) {
            // Keep the old entries protected and leave no reference nobody records.
            restore_refs(&repo, &released);
            let _ = delete_ref(&repo, &ref_name);
            return Err(error);
        }
        Ok(Recorded { entry, notice })
    }

    /// Removes an entry and its reference, for an undo or a discarded entry.
    ///
    /// Returns the removed entry, or `None` when no entry has that id.
    ///
    /// # Errors
    /// Fails when the reference cannot be deleted or the record cannot be
    /// written; in both cases the entry and its reference stay as they were.
    pub fn remove(&self, active: &ActiveRepo, id: &str) -> Result<Option<RecoveryEntry>, AppError> {
        let path = self.record_path(active)?;
        let (mut file, _) = load(&path)?;
        let Some(position) = file.entries.iter().position(|entry| entry.id == id) else {
            return Ok(None);
        };
        let entry = file.entries.remove(position);
        let repo = active.open()?;
        // The reference goes first, while the old record still lists it: if it
        // cannot be deleted nothing changes, so the record never loses an
        // entry whose reference remains.
        delete_ref(&repo, &format!("{RECOVERY_REF_PREFIX}{}", entry.id))?;
        if let Err(error) = write_atomic(&path, &file) {
            restore_refs(&repo, &[&entry]);
            return Err(error);
        }
        Ok(Some(entry))
    }
}

fn object_exists(repo: &Repository, sha: &str) -> Result<bool, AppError> {
    let oid = Oid::from_str(sha)
        .map_err(|_| AppError::InvalidInput("Invalid commit SHA in recovery record".into()))?;
    match repo.find_commit(oid) {
        Ok(_) => Ok(true),
        Err(error) if error.code() == ErrorCode::NotFound => Ok(false),
        Err(error) => Err(error.into()),
    }
}

fn delete_ref(repo: &Repository, name: &str) -> Result<(), AppError> {
    match repo.find_reference(name) {
        Ok(mut reference) => reference.delete().map_err(Into::into),
        Err(error) if error.code() == ErrorCode::NotFound => Ok(()),
        Err(error) => Err(error.into()),
    }
}

/// Best effort: recreates references of entries that stay in the record.
fn restore_refs(repo: &Repository, entries: &[&RecoveryEntry]) {
    for entry in entries {
        if let Ok(oid) = Oid::from_str(&entry.sha) {
            let _ = repo.reference(
                &format!("{RECOVERY_REF_PREFIX}{}", entry.id),
                oid,
                true,
                "gitcanvas: keep for recovery",
            );
        }
    }
}

fn unix_now() -> String {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_secs())
        .to_string()
}

/// Loads the record; a missing file is an empty record, an unreadable one is
/// set aside and replaced by an empty record plus a notice.
fn load(path: &Path) -> Result<(RecordFile, Option<String>), AppError> {
    match read_record(path) {
        Ok(Some(file)) => Ok((file, None)),
        Ok(None) => Ok((RecordFile::empty(), None)),
        Err(reason) => {
            let aside = path.with_extension(format!("json.unreadable-{}", unix_now()));
            fs::rename(path, &aside)?;
            Ok((
                RecordFile::empty(),
                Some(format!(
                    "The recovery record could not be read ({reason}); it was set aside and a new one started"
                )),
            ))
        }
    }
}

/// `Ok(None)` when absent; `Err(reason)` when present but unusable.
fn read_record(path: &Path) -> Result<Option<RecordFile>, String> {
    let file = match fs::File::open(path) {
        Ok(file) => file,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(error.to_string()),
    };
    let mut bytes = Vec::new();
    file.take(MAX_RECORD_BYTES.saturating_add(1))
        .read_to_end(&mut bytes)
        .map_err(|error| error.to_string())?;
    if u64::try_from(bytes.len()).map_or(true, |len| len > MAX_RECORD_BYTES) {
        return Err("file too large".into());
    }
    let parsed: RecordFile = serde_json::from_slice(&bytes).map_err(|error| error.to_string())?;
    if parsed.version != SCHEMA_VERSION {
        return Err(format!("unsupported version {}", parsed.version));
    }
    Ok(Some(parsed))
}

fn write_atomic(path: &Path, file: &RecordFile) -> Result<(), AppError> {
    let dir = path
        .parent()
        .ok_or_else(|| AppError::Io("recovery record has no parent directory".into()))?;
    fs::create_dir_all(dir)?;
    let bytes = serde_json::to_vec_pretty(file)
        .map_err(|error| AppError::Internal(format!("cannot encode recovery record: {error}")))?;
    let mut temporary = tempfile::NamedTempFile::new_in(dir)?;
    temporary.write_all(&bytes)?;
    temporary.as_file().sync_all()?;
    temporary
        .persist(path)
        .map_err(|error| AppError::Io(error.error.to_string()))?;
    Ok(())
}
