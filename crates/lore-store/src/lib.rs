// SPDX-License-Identifier: AGPL-3.0-only
mod store;
pub use store::{StoreError, WorkspaceStore};

use std::path::{Path, PathBuf};

use lore_core::ContentDigest;

/// Current on-disk workspace schema version (SQLite migrations implemented in LQ-02).
pub const WORKSPACE_SCHEMA_VERSION: u32 = 1;

/// Canonical layout for a local Lore Commons workspace directory.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WorkspaceLayout {
    root: PathBuf,
}

impl WorkspaceLayout {
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Self { root: root.into() }
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    pub fn database_path(&self) -> PathBuf {
        self.root.join("lore.db")
    }

    pub fn blobs_dir(&self) -> PathBuf {
        self.root.join("blobs")
    }

    pub fn staging_dir(&self) -> PathBuf {
        self.root.join("staging")
    }

    /// Deterministic content-addressed relative path (`blobs/<2-hex>/<64-hex>`)
    /// for an immutable source blob.
    pub fn blob_path(&self, digest: &ContentDigest) -> PathBuf {
        let hex = digest.as_str();
        self.blobs_dir().join(&hex[..2]).join(hex)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn derives_content_addressed_blob_path_under_workspace_root() {
        let layout = WorkspaceLayout::new(PathBuf::from("example-workspace"));
        let digest = ContentDigest::from_bytes(b"immutable source bytes");
        let blob = layout.blob_path(&digest);

        assert_eq!(layout.database_path(), PathBuf::from("example-workspace/lore.db"));
        assert_eq!(layout.staging_dir(), PathBuf::from("example-workspace/staging"));
        assert!(blob.starts_with(layout.blobs_dir()));
        assert_eq!(
            blob.file_name().and_then(|s| s.to_str()),
            Some(digest.as_str())
        );
    }
}
