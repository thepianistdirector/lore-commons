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
        "PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;",
    )?;
    Ok(conn)
}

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
    tx.commit()?;
    conn.close().map_err(|(_, e)| e)?;
    fs::rename(staged, layout.database_path())?;
    sync_dir(root)
}

/// Single-writer local folder. Drop the handle to release the lock.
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
        // Only a folder we initialized may contain interrupted staging data.
        if !regular(&lock_path)?
            && !regular(&layout.database_path())?
            && fs::read_dir(root)?.next().is_some()
        {
            return Err(StoreError::Damaged);
        }
        let lock = File::options()
            .create(true)
            .truncate(false)
            .read(true)
            .write(true)
            .open(lock_path)?;
        lock.try_lock().map_err(|e| match e {
            fs::TryLockError::WouldBlock => StoreError::WorkspaceInUse,
            fs::TryLockError::Error(e) => StoreError::Io(e),
        })?;
        let path = layout.database_path();
        if !regular(&path)? {
            sync_dir(layout.root())?;
            initialize(&layout)?;
        }
        if path.metadata()?.len() < 100 {
            return Err(StoreError::Damaged);
        }
        for sidecar in ["lore.db-journal", "lore.db-shm", "lore.db-wal"] {
            regular(&root.join(sidecar))?;
        }
        let conn = connect(&path)?;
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
        conn.prepare(
            "SELECT v.sequence,v.id,v.sha256,v.byte_count,v.imported_at,s.id
             FROM source_versions v JOIN sources s ON s.id=v.source_id",
        )
        .map_err(|_| StoreError::Damaged)?;
        if conn.prepare("PRAGMA foreign_key_check")?.exists([])? {
            return Err(StoreError::Damaged);
        }
        // Switch only after checking compatibility. Never change the journal
        // mode of an unsupported workspace.
        let mode: String = conn.query_row("PRAGMA journal_mode=WAL", [], |r| r.get(0))?;
        if mode != "wal" {
            return Err(StoreError::WalUnavailable);
        }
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
