# Lore Commons Roadmap

Lore Commons is being built from zero toward a verifiable, local-first research workbench. Order reflects dependencies, not delivery dates. No item is marked complete until its acceptance criteria are merged and verified in the repository.

## 12-month north star

Build a local-first desktop research workbench (**Tauri 2 + Rust/SQLite + React/TypeScript/Vite**) where imported PDF and Markdown documents become connected notes whose citations always reopen the exact source version and passage, backed by local full-text search, portable workspace bundles, and — only after the core workflow is solid — an optional, explicitly reviewed AI suggestion layer (`owner: 2026-12-08-lore-commons-lore-commons-north-star-1bdf7f`).

## First users and contributors

- **Users:** Independent researchers, technical/legal/journalism analysts, and practitioners who need long-lived, auditable notes without cloud or vendor lock-in.
- **Contributors:** Rust and TypeScript engineers, documentation writers, QA testers, and creators of lawful public-domain/CC0 sample research packets (`owner: 2026-12-08-lore-commons-lore-commons-first-audience-37ab93`).

## First release (v0.1) proof bar

Before calling `v0.1` ready, a single user on a local machine with zero accounts, servers, telemetry, or AI models must be able to (`owner: 2026-12-08-lore-commons-lore-commons-v01-proof-d52741`):

1. Create or open a local workspace directory persisted in SQLite with immutable source blobs.
2. Import lawful PDF and Markdown sources, preserving original bytes, version identity, and explicit limitation states for partial/unsupported files.
3. Write Markdown notes with stable IDs and insert typed citations that reopen the exact source context (PDF page/text range or Markdown heading/span) with adjacent material visible.
4. Detect missing, changed, or unresolved citations in a citation-health view without silently rewriting prose or guessing targets.
5. Search across sources and notes locally via SQLite FTS5 with explicit origin labels and stale-index safety.
6. Export a versioned portable workspace bundle and reopen it cleanly on another local installation, rebuilding derived indexes automatically.

## Out of scope

Explicitly excluded for Year 1 (`owner: 2026-12-08-lore-commons-lore-commons-out-of-scope-a32a13`):

- Cloud accounts, hosted sync, or telemetry.
- Real-time collaborative editing.
- Web scraping or browser clippers.
- Heavy OCR pipelines for scanned-only PDFs (scanned-only documents must surface an explicit limitation instead).
- Any AI agent or background automation that edits user notes, alters citations, or fabricates evidence claims.

## Milestones

### Milestone 1 — Foundation & Immutable Sources (Wave 1)

**Observable outcomes:**
- Buildable Rust workspace (`crates/lore-core`, `crates/lore-store`) and Tauri 2 / React / TypeScript / Vite desktop scaffold (`apps/desktop`) verified in CI.
- Local workspace storage initializes cleanly with versioned SQLite migrations and content-addressed immutable source blobs, surviving close/reopen and recovering cleanly from interrupted writes.
- Bounded Markdown and PDF importers assign separate logical `source_id` and immutable `source_version_id`, deduplicate unchanged re-imports, create new versions on changed bytes, and surface exact limitation states for unsupported/partial files.

**Launch quests:** `LQ-01` (build skeleton), `LQ-02` (SQLite store & immutable blobs), `LQ-03` (Markdown importer), `LQ-04` (PDF importer).

### Milestone 2 — Verifiable Citations, Grounded Notes & Local Search (Wave 2)

**Observable outcomes:**
- Typed citations bind strictly to one immutable `source_version_id` and smallest supported anchor (PDF page/text range; Markdown heading/byte-line span), reopen exact context without hiding surrounding material, and mark broken/changed targets visibly unresolved.
- Markdown notes keep stable IDs across renames, store explicit citation tokens and note links, and derive backlinks solely from recorded links.
- Local SQLite FTS5 search indexes sources and notes with explicit origin labels, updates immediately after edits/re-imports, and rebuilds deterministically from authoritative records.

**Launch quests:** `LQ-05` (citation anchors & resolver), `LQ-06` (source-linked notes & backlinks), `LQ-07` (local FTS5 search).

### Milestone 3 — Portable Knowledge, Citation Health & Desktop v0.1 (Wave 3)

**Observable outcomes:**
- Versioned portable bundles export authoritative records (distinguishing embedded vs metadata-only sources), reject incomplete/incompatible archives before replacing an existing workspace, and rebuild derived indexes on reopen.
- Citation-health inspection classifies `current`, `version_bound`, `missing_source`, and `unresolved` citations without ever mutating notes, paired with a lawful redistributable sample research packet.
- Keyboard-accessible Tauri 2 desktop UI delivers the complete v0.1 end-to-end research workflow with no network or model dependency.

**Launch quests:** `LQ-08` (portable bundle export/reopen), `LQ-09` (citation health & lawful sample packet), `LQ-10` (Tauri 2 desktop workbench UI).

### Milestone 4 — Optional Suggestion Boundary (Post-v0.1 / Wave 4)

**Observable outcomes:**
- Opt-in, user-triggered adapter interface allowing external or local models to propose candidate links or note drafts strictly as reviewable proposals.
- Proposals cannot mutate workspace state, create citations without user acceptance, or weaken citation-health guarantees.

## Historical outline lineage

The initial six-task outline (`LC-01` through `LC-06`) is preserved intact without reassigning those IDs. Launch quests use distinct `LQ-01` through `LQ-10` identifiers so each task fits one reviewable PR while keeping external references to `LC-01`..`LC-06` unambiguous:

| Historical ID | Original scope | Launch quests |
| --- | --- | --- |
| `LC-01` | Local source library (PDF + Markdown) | `LQ-01` (skeleton), `LQ-02` (workspace store), `LQ-03` (Markdown importer), `LQ-04` (PDF importer) |
| `LC-02` | Citations reopening exact context | `LQ-05` (typed anchors & exact-context resolver) |
| `LC-03` | Source-linked notes and backlinks | `LQ-06` (notes, stable IDs & derived backlinks) |
| `LC-04` | Local search across sources and notes | `LQ-07` (local SQLite FTS5 search) |
| `LC-05` | Export and reopen portable workspace | `LQ-08` (versioned bundle export & safe reopen) |
| `LC-06` | Citation health and sample workflow | `LQ-09` (citation health & lawful sample packet), `LQ-10` (Tauri 2 desktop UI) |

## Completion evidence

A milestone or quest is complete only when its acceptance criteria are demonstrated by passing repository checks and merged PRs on `main`. See [PROGRESS.md](PROGRESS.md) for current verified status.
