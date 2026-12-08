# Lore Commons Roadmap

Lore Commons is being built from zero to **end epistemic rot in serious research**. Every item below is ordered by technical dependency and quarterly product outcome — nothing is marked complete until its acceptance criteria are merged and verified on `main`.

## The roadmap in plain words

### Next 3 months (Dec 8, 2026 to Mar 1, 2027)

**By March 1 the first release does the whole loop.** You can keep documents and notes in a folder on your computer, cite exact passages, search everything offline, see which citations still hold, hand the workspace to someone as one checkable file, and do all of it in the desktop app with the keyboard alone. The quarter runs in six two-week waves:

- **Wave 1 · Dec 8–21: Your workspace survives a crash.** A researcher's workspace folder can be created, closed and reopened, stays intact if the app is killed mid-write, and every pull request is checked for licences.
- **Wave 2 · Dec 22–Jan 4: Markdown and PDF text come in exactly as written.** Markdown files are imported byte for byte as fingerprinted versions, PDF page text can be extracted, and crash and property tests guard the stored files.
- **Wave 3 · Jan 5–18: PDFs warn honestly; citations get a saved form.** PDFs are imported with honest warnings for what could not be read, citations have a stable saved form bound to one version, and notes keep their identity.
- **Wave 4 · Jan 19–Feb 1: A citation reopens its passage, or says why.** A citation reopens its exact passage with neighbouring text or names the reason it cannot, backlinks rebuild from notes, and the bundle format is written down.
- **Wave 5 · Feb 2–15: Find anything offline; hand your work to someone.** One local search box finds sources and notes, a workspace exports to one checkable file that reopens safely, and the desktop window talks to the engine.
- **Wave 6 · Feb 16–Mar 1: The desktop app does the whole loop.** A researcher can open, import, read, cite, write, search, check and export in the desktop app with the keyboard alone, guided by a first-workspace walkthrough.

The quarter is planned as 57 small quests, each sized for one focused pull request. On Tanduna they are published as two plans: the first 40 (`Q1-01`..`Q1-40`) and 17 newer ones (`Q1-41`..`Q1-57`: tests, guides, benchmarks, accessibility and packaging). The calendar below is the intended grouping. It is recorded, with every Tanduna task id and the corrections still to apply to published quests, in [tanduna/quarter-plan.json](tanduna/quarter-plan.json), and will be applied on Tanduna when published quests can be re-planned.

| Wave | What is true once it is done | Quests |
| --- | --- | --- |
| Wave 1 · Dec 8–21: Your workspace survives a crash | A researcher's workspace folder can be created, closed and reopened, stays intact if the app is killed mid-write, and every pull request is checked for licences. | `Q1-01`, `Q1-02`, `Q1-03`, `Q1-04`, `Q1-05`, `Q1-06`, `Q1-08`, `Q1-11`, `Q1-41`, `Q1-42` |
| Wave 2 · Dec 22–Jan 4: Markdown and PDF text come in exactly as written | Markdown files are imported byte for byte as fingerprinted versions, PDF page text can be extracted, and crash and property tests guard the stored files. | `Q1-07`, `Q1-09`, `Q1-10`, `Q1-12`, `Q1-13`, `Q1-43`, `Q1-44`, `Q1-45`, `Q1-46` |
| Wave 3 · Jan 5–18: PDFs warn honestly; citations get a saved form | PDFs are imported with honest warnings for what could not be read, citations have a stable saved form bound to one version, and notes keep their identity. | `Q1-14`, `Q1-15`, `Q1-16`, `Q1-17`, `Q1-21`, `Q1-22`, `Q1-47`, `Q1-48`, `Q1-49` |
| Wave 4 · Jan 19–Feb 1: A citation reopens its passage, or says why | A citation reopens its exact passage with neighbouring text or names the reason it cannot, backlinks rebuild from notes, and the bundle format is written down. | `Q1-18`, `Q1-19`, `Q1-20`, `Q1-23`, `Q1-24`, `Q1-25`, `Q1-29`, `Q1-50`, `Q1-51` |
| Wave 5 · Feb 2–15: Find anything offline; hand your work to someone | One local search box finds sources and notes, a workspace exports to one checkable file that reopens safely, and the desktop window talks to the engine. | `Q1-26`, `Q1-27`, `Q1-28`, `Q1-30`, `Q1-31`, `Q1-32`, `Q1-34`, `Q1-52`, `Q1-53`, `Q1-54` |
| Wave 6 · Feb 16–Mar 1: The desktop app does the whole loop | A researcher can open, import, read, cite, write, search, check and export in the desktop app with the keyboard alone, guided by a first-workspace walkthrough. | `Q1-33`, `Q1-35`, `Q1-36`, `Q1-37`, `Q1-38`, `Q1-39`, `Q1-40`, `Q1-57`, `Q1-55`, `Q1-56` |

<details>
<summary>All first-quarter quests</summary>

- `Q1-01` (M, W1): Create and open a workspace folder backed by SQLite
- `Q1-02` (M, W1): Versioned database migrations that refuse unknown future versions
- `Q1-03` (M, W1): Store source files as immutable, fingerprinted blobs
- `Q1-04` (S, W1): Recover cleanly from crashes and detect a damaged database
- `Q1-05` (S, W1): Write the plain-language guide to identifiers and the workspace folder
- `Q1-06` (S, W1): Set up desktop UI tests with an accessibility checker
- `Q1-08` (M, W1): Parse Markdown headings with exact byte and line positions
- `Q1-11` (S, W1): Build a Markdown test corpus of tricky but realistic files
- `Q1-41` (S, W1): Add pull-request and issue templates that name the quest
- `Q1-42` (S, W1): Check every dependency's licence on each pull request
- `Q1-07` (M, W2): Record sources and their immutable versions
- `Q1-09` (M, W2): Import a Markdown file as a fingerprinted source version
- `Q1-10` (S, W2): Report Markdown files that cannot be fully imported
- `Q1-12` (M, W2): Extract page-by-page text from PDFs
- `Q1-13` (S, W2): Generate PDF test files in code instead of downloading them
- `Q1-43` (S, W2): Property tests that stored files never change
- `Q1-44` (S, W2): Property tests for Markdown heading positions
- `Q1-45` (M, W2): Kill the app mid-write and prove the workspace survives
- `Q1-46` (S, W2): Write a plain-language FAQ about what Lore Commons does and does not do
- `Q1-14` (M, W3): Import a PDF as a fingerprinted source version
- `Q1-15` (M, W3): Say exactly what could not be read in encrypted, scanned or broken PDFs
- `Q1-16` (S, W3): Give citation anchors a stable, checkable saved form
- `Q1-17` (M, W3): Save citations bound to one exact source version
- `Q1-21` (M, W3): Save notes with identities that survive edits and renames
- `Q1-22` (S, W3): Define how notes write citations and links to other notes
- `Q1-47` (S, W3): Explain how citations work, for researchers
- `Q1-48` (S, W3): Write the accessibility checklist for every desktop screen
- `Q1-49` (M, W3): Measure how fast documents are imported
- `Q1-18` (M, W4): Reopen a Markdown citation with its surrounding text
- `Q1-19` (M, W4): Reopen a PDF citation on its page with neighbouring text
- `Q1-20` (M, W4): Explain why a citation cannot be reopened, and never guess
- `Q1-23` (M, W4): Save each note's citations and links when the note is saved
- `Q1-24` (S, W4): Rebuild backlinks for sources and notes from saved links
- `Q1-25` (M, W4): Index source passages for local full-text search
- `Q1-29` (S, W4): Write the first version of the portable bundle format
- `Q1-50` (S, W4): Round-trip tests for the saved citation format
- `Q1-51` (S, W4): Write the bundle format specification for other tools
- `Q1-26` (M, W5): Keep the search index current as notes and sources change
- `Q1-27` (M, W5): Search sources and notes with clearly labelled results
- `Q1-28` (S, W5): Rebuild every derived index from the researcher's own data
- `Q1-30` (M, W5): Export a workspace to one .lorebundle file
- `Q1-31` (M, W5): Reopen a bundle safely, refusing tampered or unsafe archives
- `Q1-32` (M, W5): Report the health of every citation without changing anything
- `Q1-34` (M, W5): Connect the desktop window to the Rust engine
- `Q1-52` (M, W5): Prove a workspace with 2,000 documents stays fast
- `Q1-53` (S, W5): Add high-contrast and dark themes to the desktop app
- `Q1-54` (M, W5): Refuse every hostile bundle file in a test collection
- `Q1-33` (M, W6): Ship a small sample research packet that walks through everything offline
- `Q1-35` (M, W6): Show the workspace library with clear warnings for limited files
- `Q1-36` (M, W6): Read a source and see the cited passage highlighted in context
- `Q1-37` (M, W6): Write notes and cite a selected passage with the keyboard
- `Q1-38` (M, W6): Search and citation health in the desktop app
- `Q1-39` (S, W6): Export and reopen bundles from the desktop app
- `Q1-40` (S, W6): Prove the full v0.1 loop end to end and write the release checklist
- `Q1-57` (S, W6): Show every keyboard shortcut inside the app
- `Q1-55` (S, W6): Write the first-workspace guide using the sample packet
- `Q1-56` (M, W6): Build an unsigned Linux desktop package on demand

</details>

### The next 12 months

**Months 1-3, Dec 2026 to Feb 2027 (first release).** You can keep documents and notes in a folder on your computer, cite exact passages, search everything offline, see which citations still hold, and send the whole workspace to someone as one file they can check. Today none of that exists.

**Months 4-6, Mar to May 2027.** You can verify any workspace or shared file from the command line, which makes Lore Commons usable in an editorial or research pipeline. When a document you cited is revised, you see the old and new versions side by side and decide, citation by citation, whether to keep the old version or move to the new one. Workspaces with ten thousand documents stay fast, and you can bring in web pages you saved, e-books, plain text and reference-manager libraries.

**Months 7-9, Jun to Aug 2027.** You can see a map of your evidence: which claims rest on a single source, where sources disagree, and which important passages you have not cited. Others can write importers and exporters that plug in safely, and you can query your citations by status, tag or version.

**Months 10-12, Sep to Nov 2027 (version 1.0).** You get a polished, signed app for Mac, Windows and Linux, a published file format with a promise that your files will always open, full keyboard and screen-reader support, and an optional assistant that may suggest links or counter-evidence but can only point at passages that really exist, and never changes a note without your approval.

### In 3 years

Lore Commons is how serious evidence travels. Newsrooms, legal teams, research groups and fact-checkers check every citation in a draft before it is published, as routinely as running a spell-checker. Small teams share workspaces without any cloud service, with a clear record of who added which source and when. The shared-file format is read by other tools, such as reference managers, writing apps and publishing systems, so a citation made in Lore Commons can be checked anywhere. Scanned documents are readable with text recognition that states its own confidence. Workspaces hold a million documents, and a phone app lets anyone open a shared file and check a claim on the spot.

### In 5 years

Any published claim can carry its evidence with it. A reader of an article, a report or a court filing clicks a footnote and sees the exact passage in the exact version the author used, checked on their own device, with nothing to trust but the file itself. Libraries and archives keep research files in the open format for the long term, and there is a public commons of freely licensed, checkable research files that anyone can build on. The format has independent implementations in several programming languages and is maintained as an open standard, so the record of what was known, and from where, outlives any single company or app.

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

**Launch quests:** `LQ-01` (done) and `LQ-02` through `LQ-10`, split into the first-quarter quests `Q1-01` through `Q1-57` above.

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
