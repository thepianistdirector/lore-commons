-- SPDX-License-Identifier: AGPL-3.0-only
CREATE TABLE workspace (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    id TEXT NOT NULL,
    created_at INTEGER NOT NULL
) STRICT;
INSERT INTO workspace VALUES (1, lower(hex(randomblob(16))), unixepoch());

CREATE TABLE sources (id TEXT PRIMARY KEY) STRICT;
CREATE TABLE source_versions (
    sequence INTEGER PRIMARY KEY,
    id TEXT UNIQUE NOT NULL,
    source_id TEXT NOT NULL REFERENCES sources(id),
    sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
    byte_count INTEGER NOT NULL CHECK (byte_count >= 0),
    imported_at INTEGER NOT NULL DEFAULT (unixepoch()),
    UNIQUE (source_id, sha256)
) STRICT;
