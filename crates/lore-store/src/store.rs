// SPDX-License-Identifier: AGPL-3.0-only
use crate::{WorkspaceLayout, WORKSPACE_SCHEMA_VERSION};
use lore_core::{ContentDigest, SourceId, SourceVersionId};
use rusqlite::{params, Connection, OpenFlags, OptionalExtension};
use std::fs::{self, File};
use std::io::{self, Read, Write};
use std::path::Path;

const MIGRATIONS: [&str; WORKSPACE_SCHEMA_VERSION as usize] =
    [include_str!("../migrations/001_workspace.sql")];
const STAGED: &str = "lore-blob.tmp";
const MAX_BYTES: usize = 128 * 1024 * 1024;

#[derive(Debug)]
pub enum StoreError {
    WorkspaceInUse,
    /// Unexpected entries, including Finder metadata added during creation.
    /// Preserve them and move them aside before resuming initialization.
    NotEmpty,
    WalUnavailable,
    NewerSchema(i64),
    Damaged,
    MissingVersion,
    TooLarge,
    Io(io::Error),
    Sql(rusqlite::Error),
}

type Result<T> = std::result::Result<T, StoreError>;

impl From<io::Error> for StoreError {
    fn from(error: io::Error) -> Self {
        Self::Io(error)
    }
}

impl From<rusqlite::Error> for StoreError {
    fn from(error: rusqlite::Error) -> Self {
        use rusqlite::ErrorCode::*;
        match error.sqlite_error_code() {
            Some(DatabaseCorrupt | NotADatabase) => Self::Damaged,
            _ => Self::Sql(error),
        }
    }
}

// The caller owns the local directory. Reject redirected workspace entries.
// No source ID or user-supplied filename participates in a blob path.
fn regular(path: &Path) -> Result<bool> {
    match fs::symlink_metadata(path) {
        Ok(meta) if meta.is_file() => Ok(true),
        Ok(_) => Err(StoreError::Damaged),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(false),
        Err(e) => Err(e.into()),
    }
}

fn directory(path: &Path) -> Result<()> {
    if !fs::symlink_metadata(path)?.is_dir() {
        return Err(StoreError::Damaged);
    }
    Ok(())
}

fn sync_dir(_path: &Path) -> Result<()> {
    #[cfg(unix)]
    File::open(_path)?.sync_all()?;
    Ok(())
}

fn cleanup(path: &Path) -> Result<()> {
    if regular(path)? {
        fs::remove_file(path)?;
    }
    Ok(())
}

fn connect(path: &Path) -> Result<Connection> {
    let conn = Connection::open_with_flags(
        path,
        OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_NOFOLLOW,
    )?;
    conn.execute_batch(
        "PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;
         PRAGMA fullfsync=ON; PRAGMA checkpoint_fullfsync=ON;",
    )?;
    Ok(conn)
}

fn inspect(root: &Path, path: &Path) -> Result<String> {
    if path.metadata()?.len() < 100 {
        return Err(StoreError::Damaged);
    }
    for sidecar in ["lore.db-journal", "lore.db-shm", "lore.db-wal"] {
        regular(&root.join(sidecar))?;
    }
    // SQLite may recover a journal or checkpoint a WAL even on close.
    // Only read the original files. Rebuild shared memory in private.
    let mut scratch = tempfile::Builder::new();
    scratch.prefix("lore-inspect-");
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        scratch.permissions(fs::Permissions::from_mode(0o700));
    }
    let scratch = scratch.tempdir()?;
    for name in ["lore.db", "lore.db-wal", "lore.db-journal"] {
        let file = root.join(name);
        if regular(&file)? {
            let mut copy = File::create_new(scratch.path().join(name))?;
            io::copy(&mut File::open(file)?, &mut copy)?;
        }
    }
    let conn = connect(&scratch.path().join("lore.db"))?;
    let version: i64 = conn.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    if version > WORKSPACE_SCHEMA_VERSION.into() {
        return Err(StoreError::NewerSchema(version));
    }
    if version != i64::from(WORKSPACE_SCHEMA_VERSION)
        || conn.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))? != "ok"
    {
        return Err(StoreError::Damaged);
    }
    let id: String = conn
        .query_row("SELECT id FROM workspace WHERE singleton=1", [], |r| {
            r.get(0)
        })
        .map_err(|_| StoreError::Damaged)?;
    if id.len() != 32 || !id.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err(StoreError::Damaged);
    }
    // SQLite can validate the relationship but not the derived version key.
    // Check every row in the private copy before opening the original database.
    let mut versions = conn
        .prepare(
            "SELECT s.id, v.sha256, v.id, v.sequence, v.byte_count, v.imported_at
         FROM source_versions v JOIN sources s ON s.id = v.source_id",
        )
        .map_err(|_| StoreError::Damaged)?;
    let mut rows = versions.query([])?;
    while let Some(row) = rows.next()? {
        let text = |index: usize| row.get::<_, String>(index).map_err(|_| StoreError::Damaged);
        let source = SourceId::new(text(0)?).map_err(|_| StoreError::Damaged)?;
        let digest = ContentDigest::parse(text(1)?).map_err(|_| StoreError::Damaged)?;
        if SourceVersionId::from_source_and_digest(&source, &digest).as_str() != text(2)? {
            return Err(StoreError::Damaged);
        }
    }
    if conn.prepare("PRAGMA foreign_key_check")?.exists([])? {
        return Err(StoreError::Damaged);
    }
    Ok(id)
}

// Reserve an empty directory atomically before exposing a possibly partial
// lock file. A lone, unmarked lock is never proof that we created the folder.
const CREATING: &str = ".lore-creating-v1";

fn creation_pending(root: &Path) -> Result<bool> {
    let pending = root.join(CREATING);
    if !pending.try_exists()? {
        return Ok(false);
    }
    directory(&pending)?;
    if fs::read_dir(pending)?.next().is_some() {
        return Err(StoreError::NotEmpty);
    }
    for entry in fs::read_dir(root)? {
        let name = entry?.file_name();
        if name != CREATING && name != ".lore.lock" {
            return Err(StoreError::NotEmpty);
        }
    }
    Ok(true)
}

const INIT_OWNER: &[u8] = b"Lore Commons workspace initialization v1\n";

fn initialize(layout: &WorkspaceLayout) -> Result<()> {
    let root = layout.root();
    // Never adopt an unrelated database or silently reset a missing one.
    for entry in fs::read_dir(root)? {
        let name = entry?.file_name();
        if !matches!(
            name.to_str(),
            Some(".lore.lock" | ".lore-init" | ".lore-init-journal")
        ) {
            return Err(StoreError::Damaged);
        }
    }
    let staged = root.join(".lore-init");
    cleanup(&root.join(".lore-init-journal"))?;
    cleanup(&staged)?;
    File::create_new(&staged)?;
    let mut conn = connect(&staged)?;
    let tx = conn.transaction()?;
    for (i, migration) in MIGRATIONS.iter().enumerate() {
        tx.execute_batch(migration)?;
        tx.pragma_update(None, "user_version", i + 1)?;
    }
    #[cfg(test)]
    checkpoint("migration");
    tx.commit()?;
    conn.close().map_err(|(_, e)| e)?;
    #[cfg(test)]
    checkpoint("before-rename");
    fs::rename(staged, layout.database_path())?;
    #[cfg(test)]
    checkpoint("after-rename");
    sync_dir(root)
}

/// Single-writer local folder. Drop the handle to release the lock.
/// Compatibility checks copy the database and journals to a private system
/// temporary directory. A killed process may leave plaintext copies there.
/// Use a trusted temporary volume with enough space and suitable cleanup.
/// Process interruption tests do not certify durability after physical power loss.
/// Only v1 exists. Unknown older formats require an explicit future migration.
pub struct WorkspaceStore {
    layout: WorkspaceLayout,
    id: String,
    conn: Connection,
    // Drop after the database handle.
    _lock: File,
}

impl WorkspaceStore {
    pub fn open(root: impl AsRef<Path>) -> Result<Self> {
        let root = root.as_ref();
        fs::create_dir_all(root)?;
        directory(root)?;
        let layout = WorkspaceLayout::new(root.canonicalize()?);
        let lock_path = root.join(".lore.lock");
        let path = layout.database_path();
        let existing_lock = regular(&lock_path)?;
        if !existing_lock {
            if regular(&path)? {
                // Even adding a lock would change an incompatible folder.
                inspect(root, &path)?;
            } else if !creation_pending(root)? {
                if fs::read_dir(root)?.next().is_some() {
                    return Err(StoreError::NotEmpty);
                }
                fs::create_dir(root.join(CREATING))?;
                sync_dir(root)?;
            }
        }
        #[cfg(test)]
        checkpoint("before-lock");
        let mut lock = File::options()
            .create_new(!existing_lock)
            .read(true)
            .write(true)
            .open(&lock_path)?;
        lock.try_lock().map_err(|e| match e {
            fs::TryLockError::WouldBlock => StoreError::WorkspaceInUse,
            fs::TryLockError::Error(e) => StoreError::Io(e),
        })?;
        if !regular(&path)? {
            #[cfg(test)]
            checkpoint("after-lock");
            let pending = creation_pending(root)?;
            let mut marker = Vec::new();
            (&lock)
                .take(INIT_OWNER.len() as u64 + 1)
                .read_to_end(&mut marker)?;
            if pending {
                let Some(rest) = INIT_OWNER.strip_prefix(marker.as_slice()) else {
                    return Err(StoreError::NotEmpty);
                };
                // The cursor follows the verified prefix. Finish only those
                // bytes still missing, then retire the reservation durably.
                let (first, last) = rest.split_at(rest.len() / 2);
                lock.write_all(first)?;
                #[cfg(test)]
                checkpoint("during-marker");
                lock.write_all(last)?;
                lock.sync_all()?;
                sync_dir(root)?;
                #[cfg(test)]
                checkpoint("after-marker");
                fs::remove_dir(root.join(CREATING))?;
            } else if marker != INIT_OWNER {
                return Err(StoreError::NotEmpty);
            }
            sync_dir(layout.root())?;
            initialize(&layout)?;
        }
        let id = inspect(root, &path)?;
        let conn = connect(&path)?;
        #[cfg(test)]
        checkpoint("before-wal");
        // Switch only after checking compatibility. Never change the journal
        // mode of an unsupported workspace.
        let mode: String = conn.query_row("PRAGMA journal_mode=WAL", [], |r| r.get(0))?;
        if mode != "wal" {
            return Err(StoreError::WalUnavailable);
        }
        #[cfg(test)]
        checkpoint("after-wal");
        for dir in [layout.staging_dir(), layout.blobs_dir()] {
            fs::create_dir_all(&dir)?;
            directory(&dir)?;
        }
        cleanup(&layout.staging_dir().join(STAGED))?;
        sync_dir(layout.root())?;
        Ok(Self {
            layout,
            id,
            conn,
            _lock: lock,
        })
    }

    pub fn id(&self) -> &str {
        &self.id
    }

    fn verified(&self, digest: &ContentDigest, size: usize) -> Result<Vec<u8>> {
        let path = self.layout.blob_path(digest);
        directory(&self.layout.blobs_dir())?;
        directory(path.parent().unwrap())?;
        if !regular(&path)? || size > MAX_BYTES {
            return Err(StoreError::Damaged);
        }
        let mut bytes = Vec::new();
        File::open(path)?
            .take(size as u64 + 1)
            .read_to_end(&mut bytes)?;
        if bytes.len() != size || ContentDigest::from_bytes(&bytes) != *digest {
            return Err(StoreError::Damaged);
        }
        Ok(bytes)
    }

    /// Publish complete bytes before committing metadata. A crash can leave a
    /// complete unreferenced blob, reusable on retry, never a partial version.
    pub fn store_blob(&self, bytes: &[u8]) -> Result<ContentDigest> {
        if bytes.len() > MAX_BYTES {
            return Err(StoreError::TooLarge);
        }
        let digest = ContentDigest::from_bytes(bytes);
        let path = self.layout.blob_path(&digest);
        let shard = path.parent().unwrap();
        directory(&self.layout.blobs_dir())?;
        fs::create_dir_all(shard)?;
        directory(shard)?;
        if regular(&path)? {
            self.verified(&digest, bytes.len())?;
        } else {
            directory(&self.layout.staging_dir())?;
            let stage = self.layout.staging_dir().join(STAGED);
            let mut file = File::create_new(&stage)?;
            let result = (|| -> io::Result<()> {
                file.write_all(bytes)?;
                file.sync_all()?;
                drop(file);
                fs::rename(&stage, &path)
            })();
            if let Err(e) = result {
                cleanup(&stage)?;
                return Err(e.into());
            }
        }
        sync_dir(shard)?;
        sync_dir(&self.layout.blobs_dir())?;
        Ok(digest)
    }

    pub fn import(&mut self, source: &SourceId, bytes: &[u8]) -> Result<SourceVersionId> {
        let digest = self.store_blob(bytes)?;
        let id = SourceVersionId::from_source_and_digest(source, &digest);
        let tx = self.conn.transaction()?;
        tx.execute(
            "INSERT INTO sources(id) VALUES (?) ON CONFLICT(id) DO NOTHING",
            [source.as_str()],
        )?;
        tx.execute(
            "INSERT INTO source_versions(id,source_id,sha256,byte_count)
              VALUES (?,?,?,?) ON CONFLICT(source_id,sha256) DO NOTHING",
            params![id.as_str(), source.as_str(), digest.as_str(), bytes.len()],
        )?;
        if !tx.prepare(
            "SELECT 1 FROM source_versions WHERE id=? AND source_id=? AND sha256=? AND byte_count=?"
        )?.exists(params![id.as_str(), source.as_str(), digest.as_str(), bytes.len()])? {
            return Err(StoreError::Damaged);
        }
        tx.commit()?;
        Ok(id)
    }

    pub fn versions(&self, source: &SourceId) -> Result<Vec<SourceVersionId>> {
        let mut query = self
            .conn
            .prepare("SELECT id FROM source_versions WHERE source_id=? ORDER BY sequence")?;
        let rows = query.query_map([source.as_str()], |r| r.get::<_, String>(0))?;
        rows.map(|row| SourceVersionId::new(row?).map_err(|_| StoreError::Damaged))
            .collect()
    }

    pub fn read(&self, id: &SourceVersionId) -> Result<Vec<u8>> {
        let (source, hex, size): (String, String, usize) = self
            .conn
            .query_row(
                "SELECT source_id,sha256,byte_count FROM source_versions WHERE id=?",
                [id.as_str()],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .optional()?
            .ok_or(StoreError::MissingVersion)?;
        let digest = ContentDigest::parse(hex).map_err(|_| StoreError::Damaged)?;
        let source = SourceId::new(source).map_err(|_| StoreError::Damaged)?;
        if SourceVersionId::from_source_and_digest(&source, &digest) != *id {
            return Err(StoreError::Damaged);
        }
        self.verified(&digest, size)
    }
}

#[cfg(test)]
fn checkpoint(phase: &str) {
    if std::env::var("LORE_TEST_STOP_AT").as_deref() == Ok(phase) {
        println!("reached {phase}");
        std::io::stdout().flush().unwrap();
        loop {
            std::thread::park();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};
    use std::process::{Command, Stdio};

    #[test]
    fn interrupt_creation() {
        if let Some(root) = std::env::var_os("LORE_TEST_INIT_ROOT") {
            WorkspaceStore::open(root).unwrap();
            return;
        }
        for phase in [
            "before-lock",
            "after-lock",
            "during-marker",
            "after-marker",
            "migration",
            "before-rename",
            "after-rename",
            "before-wal",
            "after-wal",
        ] {
            let root = tempfile::tempdir().unwrap();
            let mut child = Command::new(std::env::current_exe().unwrap())
                .args(["--exact", "store::tests::interrupt_creation", "--nocapture"])
                .env("LORE_TEST_INIT_ROOT", root.path())
                .env("LORE_TEST_STOP_AT", phase)
                .stdout(Stdio::piped())
                .spawn()
                .unwrap();
            let reached = BufReader::new(child.stdout.take().unwrap())
                .lines()
                .any(|s| s.unwrap().contains(&format!("reached {phase}")));
            let _ = child.kill();
            let exit = child.wait().unwrap();
            assert!(reached && !exit.success(), "{phase}");
            let store = WorkspaceStore::open(root.path()).unwrap();
            assert!(!root.path().join(".lore-init").exists());
            assert!(!root.path().join(".lore-creating-v1").exists());
            for pragma in ["fullfsync", "checkpoint_fullfsync"] {
                assert!(store
                    .conn
                    .pragma_query_value(None, pragma, |r| r.get::<_, bool>(0))
                    .unwrap());
            }
            println!("Interrupted {phase} and reopened a checked workspace");
        }
    }
}
