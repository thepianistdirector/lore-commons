# Lore Commons Roadmap

Lore Commons is being built from zero to **end epistemic rot in serious research**. Every item below is ordered by technical dependency and quarterly product outcome — nothing is marked complete until its acceptance criteria are merged and verified on `main`.

## 12-month north star

### What changes for users

Today, serious research breaks the moment you start writing notes. Investigative journalists, legal analysts, scientists, policy researchers, and engineers read hundreds of PDFs, filings, contracts, and technical specs — then summarize them in note tools or AI chats where **every claim detaches from its source the instant it is typed**. Months later, a document is revised, an editor or opposing counsel challenges a quote, a cloud vendor dies, or a model hallucinates a footnote — and nobody can prove which exact version of which document supported the sentence.

**With Lore Commons, every claim in a researcher's body of work is verifiable like compiled code.** One click on any citation reopens the exact highlighted passage inside the immutable source version that produced it — offline, on your own hardware, five years later. Running `lore verify` on a workspace or portable `.lorebundle` dossier checks every citation anchor and SHA-256 source digest deterministically and tells you — honestly, without ever rewriting your prose — which claims are verified, which pin an older version, and which evidence went missing.

### The 12-month target

By Month 12, Lore Commons becomes the **`AGPL-3.0-only` open-source gold standard for verifiable local-first research**: a fast desktop workbench (**Tauri 2 + Rust/SQLite + React/TypeScript/Vite**), a headless verification CLI (`lore verify`), and an open `.lorebundle` dossier format capable of managing **10,000+ documents and 50,000+ notes** completely offline with sub-100ms search, side-by-side source-version diffing, evidence graphs, signed auditable dossier exports, and an opt-in local AI suggestion tray where every proposed claim must pass mechanical anchor verification before a human can accept it (`owner: 2026-12-08-lore-commons-lore-commons-north-star-1bdf7f`, `owner: 2026-12-08-lore-commons-lore-commons-ambition-directiv-0eb448`).

### What must be true to hit this

1. **One deterministic Rust engine (`lore-core` + `lore-store`)** powers both the Tauri desktop app and the headless `lore` CLI — zero duplicated domain logic, zero hidden state.
2. **Compiler-grade evidence invariants from Day 1:** immutable SHA-256 blobs, strict version-bound typed anchors, transactional SQLite migrations, and hostility-tested bundle verification (corrupt, truncated, mutated, and path-traversal fixtures).
3. **Performance and accessibility are gated continuously:** large-corpus search/indexing benchmarks and keyboard-first WCAG 2.1 AA flows land with the features, not at Month 11.
4. **Small, high-leverage quests (`LQ-01`..`LQ-12` and beyond)** let outside contributors ship reviewable vertical slices without fighting framework sprawl.

## First users and contributors

- **First users:** Independent researchers, investigative journalists, legal/policy/technical analysts, and practitioners whose reputation depends on notes that survive hostile fact-checking without cloud or vendor lock-in.
- **First contributors:** Rust systems engineers, TypeScript/React/PDF.js builders, accessibility/QA testers, and authors of lawful public-domain/CC0 sample investigative dossiers (`owner: 2026-12-08-lore-commons-lore-commons-first-audience-37ab93`).

## First release (v0.1) proof bar

Before calling `v0.1` ready (end of Q1), one person on a local machine with zero accounts, servers, telemetry, or AI models must be able to (`owner: 2026-12-08-lore-commons-lore-commons-v01-proof-d52741`):

1. Create or open a local workspace directory persisted in SQLite with SHA-256 immutable source blobs.
2. Import lawful PDF and Markdown sources, preserving original bytes, version identity, and explicit limitation banners for encrypted, scanned-only, or malformed files.
3. Write Markdown notes with stable IDs and insert typed citations that reopen the exact source context (PDF page/text range or Markdown heading/span) with adjacent passages visible.
4. Inspect a read-only citation-health report flagging `current`, `version_bound`, `missing_source`, and `unresolved` citations without rewriting a single character of user prose.
5. Search across all sources and notes locally via SQLite FTS5 with explicit `source` vs `note` origin labels and zero stale-index results.
6. Export a versioned `.lorebundle` archive and reopen it cleanly on another machine, rebuilding all derived indexes automatically.

## Out of scope

Explicitly excluded for Year 1 so the local evidence engine reaches uncompromising reliability (`owner: 2026-12-08-lore-commons-lore-commons-out-of-scope-a32a13`):

- Cloud accounts, hosted sync servers, or telemetry.
- Real-time collaborative editing.
- Web scraping or live browser clippers.
- Heavy OCR pipelines for scanned-only PDFs (scanned-only files must surface an explicit limitation state instead).
- Any AI agent or background automation that edits user notes, alters citations, or fabricates evidence claims.

## Milestones

### Q1 (Months 1–3) — `v0.1`: The Unbreakable Local Workbench

**What a user can do:** Run Lore Commons offline on macOS, Linux, or Windows; ingest PDF and Markdown sources with immutable per-version identity; write connected Markdown notes with one-click exact-passage citations; inspect citation health; search locally via SQLite FTS5; and export/reopen a portable `.lorebundle` workspace with a bundled CC0 sample research dossier.

**Observable outcomes:**
- Buildable Rust workspace (`crates/lore-core`, `crates/lore-store`) + Tauri 2 / React / TypeScript / Vite desktop app (`apps/desktop`) verified in CI.
- Transactional SQLite storage with versioned migrations, content-addressed immutable blobs, and crash/interruption recovery tests.
- Bounded Markdown and PDF importers with explicit partial/unsupported limitation states.
- Typed citation anchor engine, authoritative note + derived backlink projection, offline FTS5 search, versioned `.lorebundle` export/reopen, citation-health inspector, lawful sample packet, and keyboard-accessible desktop workbench UI.

**Launch quests:** `LQ-01`, `LQ-02`, `LQ-03`, `LQ-04`, `LQ-05`, `LQ-06`, `LQ-07`, `LQ-08`, `LQ-09`, `LQ-10`.

### Q2 (Months 4–6) — `v0.3`: Scale, Source-Version Diffing & Proof-Grade Dossiers

**What a user can do:** Manage **10,000+ documents and 50,000+ notes** with sub-100ms local search; import local HTML snapshots, EPUBs, plain text/CSV/code files, and BibTeX/CSL metadata; when a revised document arrives, review a **side-by-side source-version diff** to explicitly keep affected citations pinned to the old version or rebind them to the new one (never silent retargeting); and export **self-contained, verifiable Research Dossiers** (static HTML/Markdown/PDF + SHA-256 manifest) that an editor, peer reviewer, or opposing counsel can audit offline.

**Observable outcomes:**
- Headless `lore verify` CLI (`crates/lore-cli`) auditing any local workspace or `.lorebundle` with machine-readable JSON exit codes (`0` verified, non-zero on missing/corrupt/unresolved citations).
- Side-by-side source-version diff & human-guided citation re-verification flow (keep pinned or rebind) preserving full version history.
- Additional local-only immutable importers (local HTML snapshot, EPUB, plain text/code) + BibTeX/CSL citation interoperability.
- Deterministic static Research Dossier exporter with embedded anchor jump links and manifest digest check.
- Automated large-corpus benchmark suite proving sub-100ms FTS5 queries at 10k sources / 50k notes.

**Launch quests:** `LQ-11` (`lore verify` headless CLI & bundle verifier), `LQ-12` (source-version diff & guided citation re-verification engine), plus Q2 follow-on quests opened once Q1 merges, including the desktop side-by-side diff view built on `LQ-12`.

### Q3 (Months 7–9) — `v0.6`: Evidence Graphs, Synthesis & Open Extension Ecosystem

**What a user can do:** Inspect an interactive **Evidence Graph & Coverage Matrix** showing which claims depend on a single source, where sources contradict one another, and which sections of key documents remain uncited; automate fact-checking in editorial or research CI pipelines via `lore verify` and public Rust crate `lore-core`; and install community-authored local format importers/exporters constrained by the citation-authority contract.

**Observable outcomes:**
- Interactive Evidence Graph & Source Coverage / Contradiction Matrix derived deterministically from authoritative links and citations.
- Published `lore-core` library API and documented local importer/exporter extension contract with conformance test harness.
- Advanced query language over citations, tags, version status, and uncited passages, all running offline on SQLite.

### Q4 (Months 10–12) — `v1.0`: The Verifiable Research Standard & Audited Suggestion Boundary

**What a user can do:** Rely on a hardened `v1.0` cross-platform desktop release and open `.lorebundle` v1 specification with long-term migration guarantees and WCAG 2.1 AA keyboard accessibility; and optionally enable a **quarantined, user-triggered AI Suggestion Tray** (local model or user-supplied adapter) that proposes candidate cross-links, counter-evidence pointers, or draft summaries where **every suggested claim is mechanically verified against an existing local source anchor** and never enters a note without explicit human acceptance.

**Observable outcomes:**
- Signed cross-platform `v1.0` releases (macOS, Linux, Windows) with forward/backward migration compatibility tests and documented `.lorebundle` v1 specification.
- Full WCAG 2.1 AA keyboard-first accessibility audit and zero-network privacy verification in default mode.
- Opt-in Suggestion Boundary (`crates/lore-suggest`) enforcing read-only workspace access, mechanical anchor verification on every proposal, zero silent prose mutation, and clear provenance labeling.

## Historical outline lineage

The initial six-task outline (`LC-01` through `LC-06`) is preserved intact without reassigning those IDs. Launch quests use distinct `LQ-01` through `LQ-12` identifiers so each task fits one reviewable PR while keeping external references to `LC-01`..`LC-06` unambiguous:

| Historical ID | Original scope | Launch quests |
| --- | --- | --- |
| `LC-01` | Local source library (PDF + Markdown) | `LQ-01` (skeleton), `LQ-02` (workspace store), `LQ-03` (Markdown importer), `LQ-04` (PDF importer) |
| `LC-02` | Citations reopening exact context | `LQ-05` (typed anchors & exact-context resolver) |
| `LC-03` | Source-linked notes and backlinks | `LQ-06` (notes, stable IDs & derived backlinks) |
| `LC-04` | Local search across sources and notes | `LQ-07` (local SQLite FTS5 search) |
| `LC-05` | Export and reopen portable workspace | `LQ-08` (versioned `.lorebundle` export & safe reopen) |
| `LC-06` | Citation health and sample workflow | `LQ-09` (citation health & lawful sample packet), `LQ-10` (Tauri 2 desktop UI) |
| Post-`v0.1` Q2 bridge | Compiler-grade verification & version diffing | `LQ-11` (`lore verify` headless CLI), `LQ-12` (source-version diff & guided re-verification) |

## Completion evidence

A milestone or quest is complete only when its acceptance criteria are demonstrated by passing repository checks and merged PRs on `main`. See [PROGRESS.md](PROGRESS.md) for current verified status.
