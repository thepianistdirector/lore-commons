// SPDX-License-Identifier: AGPL-3.0-only
use lore_core::{ContentDigest, SourceId, SourceVersionId};
use lore_store::{StoreError, WorkspaceStore};
use rusqlite::Connection;
use std::{
    fs,
    io::{BufRead, BufReader, Write},
    process::{Child, Command, Stdio},
    time::Duration,
};
use tempfile::tempdir;

fn input(n: u64) -> Vec<u8> {
    n.to_le_bytes().repeat(8192)
}

#[test]
fn kill_writer_and_reopen() {
    let source = SourceId::new("log").unwrap();
    if let Some(dir) = std::env::var_os("LORE_TEST_CHILD_WORKSPACE") {
        let mut db = WorkspaceStore::open(dir).unwrap();
        let mut n: u64 = std::env::var("LORE_TEST_SEQUENCE")
            .unwrap()
            .parse()
            .unwrap();
        loop {
            let id = db.import(&source, &input(n)).unwrap();
            println!("ack {n} {}", id.as_str());
            std::io::stdout().flush().unwrap();
            n += 1;
        }
    }
    // Do not leave a child writing if an assertion fails.
    struct Writer(Child);
    impl Drop for Writer {
        fn drop(&mut self) {
            let _ = self.0.kill();
            let _ = self.0.wait();
        }
    }
    let root = tempfile::tempdir().unwrap();
    let mut seed = 41u64;
    let mut acknowledged = Vec::new();
    for iteration in 0..50 {
        let start = iteration * 1_000_000u64;
        let mut writer = Writer(
            Command::new(std::env::current_exe().unwrap())
                .args(["--exact", "kill_writer_and_reopen", "--nocapture"])
                .env("LORE_TEST_CHILD_WORKSPACE", root.path())
                .env("LORE_TEST_SEQUENCE", start.to_string())
                .stdout(Stdio::piped())
                .spawn()
                .unwrap(),
        );
        let mut lines = BufReader::new(writer.0.stdout.take().unwrap()).lines();
        let first = lines
            .find_map(|l| l.unwrap().split_once("ack ").map(|(_, ack)| ack.to_owned()))
            .unwrap();
        seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1);
        std::thread::sleep(Duration::from_micros(seed % 10_000));
        writer.0.kill().unwrap();
        assert!(!writer.0.wait().unwrap().success());
        let db = WorkspaceStore::open(root.path()).unwrap();
        let versions = db.versions(&source).unwrap();
        for ack in std::iter::once(first).chain(
            lines
                .map_while(Result::ok)
                .filter_map(|line| line.strip_prefix("ack ").map(str::to_owned)),
        ) {
            let (n, id) = ack.split_once(' ').unwrap();
            let digest = ContentDigest::from_bytes(&input(n.parse().unwrap()));
            let expected = SourceVersionId::from_source_and_digest(&source, &digest);
            assert_eq!(expected.as_str(), id);
            acknowledged.push((expected, digest));
        }
        for (id, digest) in &acknowledged {
            assert!(versions.contains(id));
            assert_eq!(&ContentDigest::from_bytes(&db.read(id).unwrap()), digest);
        }
        let last = db.read(versions.last().unwrap()).unwrap();
        assert!(u64::from_le_bytes(last[..8].try_into().unwrap()) >= start);
        let sql = rusqlite::Connection::open(root.path().join("lore.db")).unwrap();
        let check: String = sql
            .query_row("PRAGMA integrity_check", [], |r| r.get(0))
            .unwrap();
        assert_eq!(check, "ok");
        assert_eq!(
            fs::read_dir(root.path().join("staging")).unwrap().count(),
            0
        );
        for shard in fs::read_dir(root.path().join("blobs")).unwrap() {
            for blob in fs::read_dir(shard.unwrap().path()).unwrap() {
                let path = blob.unwrap().path();
                let bytes = fs::read(&path).unwrap();
                assert_eq!(bytes.len(), input(0).len());
                assert_eq!(
                    ContentDigest::from_bytes(&bytes).as_str(),
                    path.file_name().unwrap().to_str().unwrap()
                );
            }
        }
    }
}

#[test]
fn workspace_open_leaves_future_wal_and_missing_lock_untouched() {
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

    if let Some(path) = std::env::var_os("LORE_TEST_FUTURE_DB") {
        let sql = Connection::open(path).unwrap();
        sql.execute_batch("PRAGMA wal_autocheckpoint=0; PRAGMA user_version=99;")
            .unwrap();
        // Exit without dropping SQLite. The schema change exists only in the WAL.
        std::process::exit(0);
    }
    for missing in [false, true] {
        let root = tempdir().unwrap();
        let path = root.path().join("lore.db");
        drop(WorkspaceStore::open(root.path()).unwrap());
        let db = fs::read(&path).unwrap();
        assert!(std::process::Command::new(std::env::current_exe().unwrap())
            .args([
                "--exact",
                "workspace_open_leaves_future_wal_and_missing_lock_untouched"
            ])
            .env("LORE_TEST_FUTURE_DB", &path)
            .status()
            .unwrap()
            .success());
        assert_eq!(fs::read(&path).unwrap(), db);
        assert!(root.path().join("lore.db-wal").metadata().unwrap().len() > 32);
        if missing {
            fs::remove_file(root.path().join(".lore.lock")).unwrap();
        }
        let before = directory_bytes(root.path());
        assert!(matches!(
            WorkspaceStore::open(root.path()),
            Err(StoreError::NewerSchema(99))
        ));
        let after = directory_bytes(root.path());
        assert!(
            before == after,
            "refusal changed the database, lock or sidecars"
        );
    }
}
