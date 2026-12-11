// SPDX-License-Identifier: AGPL-3.0-only
use lore_core::{ContentDigest, SourceId};
use lore_store::WorkspaceStore;
use std::{
    fs,
    io::{BufRead, BufReader, Write},
    process::{Child, Command, Stdio},
    time::Duration,
};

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
        db.import(&source, &input(n)).unwrap();
        println!("writer started");
        std::io::stdout().flush().unwrap();
        loop {
            n += 1;
            db.import(&source, &input(n)).unwrap();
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
        assert!(lines.any(|l| l.unwrap().contains("writer started")));
        seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1);
        std::thread::sleep(Duration::from_micros(seed % 10_000));
        writer.0.kill().unwrap();
        assert!(!writer.0.wait().unwrap().success());
        let db = WorkspaceStore::open(root.path()).unwrap();
        let versions = db.versions(&source).unwrap();
        assert!(versions.len() >= (iteration + 1) as usize);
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
