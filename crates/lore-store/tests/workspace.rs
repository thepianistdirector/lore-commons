// SPDX-License-Identifier: AGPL-3.0-only
use lore_core::{ContentDigest, SourceId};
use lore_store::{StoreError, WorkspaceLayout, WorkspaceStore, WORKSPACE_SCHEMA_VERSION};
use rusqlite::Connection;
use std::fs;
use tempfile::tempdir;

#[test]
fn workspace_open_preserves_versions_and_identity() {
    let root = tempdir().unwrap();
    let mut db = WorkspaceStore::open(root.path()).unwrap();
    let id = db.id().to_owned();
    let source = SourceId::new("notice").unwrap();
    let first = db.import(&source, b"09:00").unwrap();
    let second = db.import(&source, b"09:30").unwrap();
    assert_ne!(first, second);
    assert_eq!(first, db.import(&source, b"09:00").unwrap());
    let other = SourceId::new("other").unwrap();
    assert_ne!(first, db.import(&other, b"09:00").unwrap());
    drop(db);
    let reopened = WorkspaceStore::open(root.path()).unwrap();
    assert_eq!(reopened.id(), id);
    assert_eq!(
        reopened.versions(&source).unwrap(),
        [first.clone(), second.clone()]
    );
    assert_eq!(reopened.read(&first).unwrap(), b"09:00");
    assert_eq!(reopened.read(&second).unwrap(), b"09:30");
    let sql = Connection::open(root.path().join("lore.db")).unwrap();
    assert_eq!(
        sql.query_row("PRAGMA user_version", [], |r| r.get::<_, u32>(0))
            .unwrap(),
        WORKSPACE_SCHEMA_VERSION
    );
}

#[test]
fn workspace_open_refuses_future_and_damaged_files_without_reset() {
    let root = tempdir().unwrap();
    let path = root.path().join("lore.db");
    WorkspaceStore::open(root.path()).unwrap();
    Connection::open(&path)
        .unwrap()
        .execute_batch("PRAGMA user_version=99")
        .unwrap();
    let before = fs::read(&path).unwrap();
    assert!(matches!(
        WorkspaceStore::open(root.path()),
        Err(StoreError::NewerSchema(99))
    ));
    assert_eq!(fs::read(&path).unwrap(), before);
    for bad in [&before[..4096], &before[..70], b"broken database", b""] {
        fs::write(&path, bad).unwrap();
        assert!(matches!(
            WorkspaceStore::open(root.path()),
            Err(StoreError::Damaged)
        ));
        assert_eq!(fs::read(&path).unwrap(), bad);
    }
}

#[test]
fn workspace_open_only_cleans_owned_staging_under_lock() {
    let root = tempdir().unwrap();
    let db = WorkspaceStore::open(root.path()).unwrap();
    let staged = root.path().join("staging/lore-blob.tmp");
    let unrelated = staged.with_file_name("notes.tmp");
    fs::write(&staged, "pending").unwrap();
    fs::write(&unrelated, "keep").unwrap();
    assert!(matches!(
        WorkspaceStore::open(root.path()),
        Err(StoreError::WorkspaceInUse)
    ));
    assert!(staged.exists());
    drop(db);
    WorkspaceStore::open(root.path()).unwrap();
    assert!(!staged.exists());
    assert!(unrelated.exists());
}

#[test]
fn generated_blobs_are_never_replaced() {
    let root = tempdir().unwrap();
    let db = WorkspaceStore::open(root.path()).unwrap();
    let layout = WorkspaceLayout::new(root.path());
    // Reproducible generated cases with independent lengths and contents.
    let mut seed = 173u64;
    let mut next = || {
        seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1);
        (seed >> 32) as usize
    };
    for _ in 0..1000 {
        let len = next() % 4096;
        let bytes: Vec<u8> = (0..len).map(|_| next() as u8).collect();
        let digest = db.store_blob(&bytes).unwrap();
        assert_eq!(digest, ContentDigest::from_bytes(&bytes));
        let path = layout.blob_path(&digest);
        let file = fs::File::open(&path).unwrap();
        file.set_modified(std::time::UNIX_EPOCH).unwrap();
        let before = file.metadata().unwrap().modified().unwrap();
        assert_eq!(db.store_blob(&bytes).unwrap(), digest);
        assert_eq!(fs::metadata(&path).unwrap().modified().unwrap(), before);
        assert_eq!(fs::read(path).unwrap(), bytes);
    }
}

#[test]
fn never_trust_or_replace_corrupt_bytes() {
    let root = tempdir().unwrap();
    let mut db = WorkspaceStore::open(root.path()).unwrap();
    let source = SourceId::new("notice").unwrap();
    let version = db.import(&source, b"original").unwrap();
    let path = WorkspaceLayout::new(root.path()).blob_path(&ContentDigest::from_bytes(b"original"));
    fs::write(&path, "changed!").unwrap();
    assert!(matches!(db.read(&version), Err(StoreError::Damaged)));
    assert!(db.import(&source, b"original").is_err());
    assert_eq!(fs::read(&path).unwrap(), b"changed!");
}

#[cfg(unix)]
#[test]
fn refuse_redirected_storage() {
    let root = tempdir().unwrap();
    let outside = tempdir().unwrap();
    let db = WorkspaceStore::open(root.path()).unwrap();
    let target = WorkspaceLayout::new(root.path()).blob_path(&ContentDigest::from_bytes(b"x"));
    std::os::unix::fs::symlink(outside.path(), target.parent().unwrap()).unwrap();
    assert!(db.store_blob(b"x").is_err());
    assert_eq!(fs::read_dir(outside.path()).unwrap().count(), 0);
}

#[test]
fn workspace_open_leaves_unrelated_files_alone() {
    let root = tempdir().unwrap();
    let file = root.path().join(".lore-init");
    fs::write(&file, b"unrelated").unwrap();
    assert!(WorkspaceStore::open(root.path()).is_err());
    assert_eq!(fs::read(file).unwrap(), b"unrelated");
}

#[test]
fn failed_insert_rolls_back_the_logical_source() {
    let root = tempdir().unwrap();
    let mut db = WorkspaceStore::open(root.path()).unwrap();
    let sql = Connection::open(root.path().join("lore.db")).unwrap();
    sql.execute_batch(
        "CREATE TRIGGER fail BEFORE INSERT ON source_versions
        BEGIN SELECT RAISE(ABORT, 'injected'); END;",
    )
    .unwrap();
    let source = SourceId::new("log").unwrap();
    assert!(db.import(&source, b"unchanged").is_err());
    assert!(!sql
        .prepare("SELECT * FROM sources")
        .unwrap()
        .exists([])
        .unwrap());
    sql.execute_batch("DROP TRIGGER fail").unwrap();
    let version = db.import(&source, b"unchanged").unwrap();
    assert_eq!(db.read(&version).unwrap(), b"unchanged");
}

#[test]
fn workspace_open_uses_wal_across_reopens() {
    let root = tempdir().unwrap();
    for _ in 0..2 {
        let _store = WorkspaceStore::open(root.path()).unwrap();
        let sql = Connection::open(root.path().join("lore.db")).unwrap();
        let mode: String = sql
            .query_row("PRAGMA journal_mode", [], |r| r.get(0))
            .unwrap();
        assert_eq!(mode, "wal");
    }
}

fn directory_bytes(
    root: &std::path::Path,
) -> std::collections::BTreeMap<std::ffi::OsString, Vec<u8>> {
    fs::read_dir(root)
        .unwrap()
        .map(|e| e.unwrap())
        .filter(|e| e.path().is_file())
        .map(|e| (e.file_name(), fs::read(e.path()).unwrap()))
        .collect()
}

#[test]
fn workspace_open_does_not_adopt_lookalike_lock_and_staging() {
    let root = tempdir().unwrap();
    for name in [".lore.lock", ".lore-init", ".lore-init-journal"] {
        fs::write(root.path().join(name), b"unrelated").unwrap();
    }
    let before = directory_bytes(root.path());
    let refused = WorkspaceStore::open(root.path()).is_err();
    assert!(directory_bytes(root.path()) == before);
    assert!(refused);
}

#[test]
fn workspace_open_distinguishes_nonempty_from_damaged() {
    let root = tempdir().unwrap();
    fs::write(root.path().join(".DS_Store"), b"metadata").unwrap();
    assert!(matches!(
        WorkspaceStore::open(root.path()),
        Err(StoreError::NotEmpty)
    ));
    assert_eq!(directory_bytes(root.path()).len(), 1);
}

#[test]
fn workspace_open_rejects_unowned_or_ambiguous_partial_locks() {
    for marker in [b"".as_slice(), b"Lore Com", b"unrelated"] {
        let root = tempdir().unwrap();
        fs::write(root.path().join(".lore.lock"), marker).unwrap();
        let before = directory_bytes(root.path());
        assert!(matches!(
            WorkspaceStore::open(root.path()),
            Err(StoreError::NotEmpty)
        ));
        assert_eq!(directory_bytes(root.path()), before);

        fs::create_dir(root.path().join(".lore-creating-v1")).unwrap();
        fs::write(root.path().join(".lore-init"), b"unrelated").unwrap();
        let before = directory_bytes(root.path());
        assert!(WorkspaceStore::open(root.path()).is_err());
        assert_eq!(directory_bytes(root.path()), before);
    }
}

#[test]
fn workspace_open_refuses_inconsistent_version_identities_without_changes() {
    for edit in [
        "UPDATE source_versions SET id='wrong-version'",
        "UPDATE source_versions SET sha256=replace(hex(zeroblob(32)), '0', 'z')",
        "UPDATE source_versions SET sha256=hex(zeroblob(32))",
        "UPDATE sources SET id=' '; UPDATE source_versions SET source_id=' '",
    ] {
        let root = tempdir().unwrap();
        let mut store = WorkspaceStore::open(root.path()).unwrap();
        store
            .import(&SourceId::new("notice").unwrap(), b"09:00")
            .unwrap();
        drop(store);
        let conn = Connection::open(root.path().join("lore.db")).unwrap();
        conn.execute_batch(&format!(
            "BEGIN; PRAGMA defer_foreign_keys=ON; {edit}; COMMIT;"
        ))
        .unwrap();
        let integrity: String = conn
            .query_row("PRAGMA integrity_check", [], |row| row.get(0))
            .unwrap();
        assert_eq!(integrity, "ok");
        assert!(!conn
            .prepare("PRAGMA foreign_key_check")
            .unwrap()
            .exists([])
            .unwrap());
        drop(conn);
        let before = directory_bytes(root.path());
        assert!(
            matches!(WorkspaceStore::open(root.path()), Err(StoreError::Damaged)),
            "{edit}"
        );
        assert_eq!(directory_bytes(root.path()), before);
    }
}

#[test]
fn workspace_open_preserves_metadata_added_during_interrupted_creation() {
    let root = tempdir().unwrap();
    fs::create_dir(root.path().join(".lore-creating-v1")).unwrap();
    fs::write(root.path().join(".lore.lock"), b"Lore").unwrap();
    fs::write(root.path().join(".DS_Store"), b"unrelated").unwrap();
    let before = directory_bytes(root.path());
    assert!(matches!(
        WorkspaceStore::open(root.path()),
        Err(StoreError::NotEmpty)
    ));
    assert_eq!(directory_bytes(root.path()), before);
}
