# Pick a demonstration

[Reader demonstrations](waves.md) · [Roadmap](../ROADMAP.md) · [Contributing](../CONTRIBUTING.md) · [Live board](https://tanduna.com/projects/lore-commons/quests)

On 11 December 2026 the board counted 12 waves across four publications. This reading order groups their 36 active tasks by what a reader can test. The titles, acceptance criteria and revisions below were checked again on 12 December. Dates and IDs on the board stay intact. The original 40 were cancelled, one of the next 17 survives (Q1-51), and all 11 launch and 24 later quests remain open. Keep the [old calendar](../tanduna/quarter-plan.json) and [catalogue](../tanduna/quests.json) for history only.

**Before starting**, follow the title link. Recheck the revision, claim, pinned skill, permitted models, allowed paths and acceptance workflow. Use the current main after prerequisites merge. The first check is a suggested failing test or manual check. All published criteria, commands, path limits and review gates still apply. Record the test count and output. A zero-match filter is a blocker. Use the size shown by the live Gauntlet and explain any overage in a Size justification section. Lockfiles and generated files are excluded from that count.

**Shared exclusions** apply to every brief. Leave `LICENSE`, `.github/workflows/review-bound.yml` and `.github/review-models.json` alone. The published network policy is restricted. Use only permitted paths and local checks. For a Tanduna submission, confirm the claim and link the exact quest URL on its own `Quest:` line. Check the [repository allowlist](../.github/review-models.json) on the default branch and the current quest terms separately. On 12 December 2026, LQ-02 revision 4 listed GPT-6.2 Astra, Opus 5.5 and Gemini 4 Neon at High or higher. [Policy draft #32](https://github.com/thepianistdirector/lore-commons/pull/32) proposes GPT-6.3 Astra for new OpenAI work. If the two requirements disagree, stop and ask a maintainer. Preserve the original builder and review records.

**After** includes published prerequisites plus necessary cross-plan work. The written briefs contain cross-plan requirements missing from the board. The few additional ordering suggestions below anticipate integration checks, including LQ-11 for Q1-75 and LQ-07 for searchable imports. They do not change published requirements. Only LQ-02 has everything it needs at the baseline. The desktop host, editor and search controls have separate owners. LQ-08 owns the format implementation and Q1-51 documents it. LQ-12 records decisions and Q1-72 presents them. Reuse those contracts instead of duplicating them.

## 1. Keep the original through a crash

### [LQ-02](https://tanduna.com/projects/lore-commons/quests/tsk_e0721f5ddc5ad6e1d496360e9627cc30) · Keep a research workspace in one folder that survives crashes, upgrades and power loss

**Budget** 2000 lines. Use WAL and foreign keys. Sync and rename staged blobs under a single writer lock.

**After** LQ-01 (merged)

**First check** Kill a writer during a staged import and reopen the folder. Check the original bytes and the SQLite integrity result.

**Exclude** Parsers and note storage.

**Scope** `crates/lore-core/src/**`, `crates/lore-store/migrations/**`, `crates/lore-store/src/**`, `crates/lore-store/tests/**`, `crates/lore-core/Cargo.toml`, `crates/lore-store/Cargo.toml`, `Cargo.lock`

**Acceptance** · revision 4

- Creating a workspace in an empty directory and reopening it preserves workspace metadata and schema version (tests named `workspace_open*`).
- A workspace whose schema version is newer than the app supports is refused with a typed error, and the database file's bytes are unchanged afterwards.
- Storing the same bytes twice yields the same SHA-256 path and never rewrites the existing blob; property tests run at least 1,000 generated inputs.
- Importing identical bytes for an existing source returns the existing `source_version_id`; different bytes add a new version and leave earlier versions untouched.
- Opening a workspace removes leftover temp files and reports a truncated or corrupted database as damaged instead of using it.
- A test kills a child writer process at random points at least 50 times; every reopen succeeds with no partial blob and a database that passes `PRAGMA integrity_check`.

```bash
cargo test -p lore-store
python3 scripts/check_docs.py
```

## 2. Read two kinds of evidence

### [LQ-03](https://tanduna.com/projects/lore-commons/quests/tsk_9e49441e78a587a81f0ef65c7d6089e5) · Import Markdown documents byte for byte, with every section mapped and every limit stated

**Budget** 1500 lines.

**After** LQ-02

**First check** Start with repeated headings, CRLF and a multibyte word. Slice the original byte buffer at every reported boundary.

**Exclude** PDF parsing and citation policy.

**Scope** `crates/lore-core/src/markdown/**`, `crates/lore-store/migrations/**`, `crates/lore-store/src/import/**`, `crates/lore-store/tests/**`, `crates/lore-core/Cargo.toml`, `Cargo.lock`, `crates/lore-core/src/lib.rs`, `crates/lore-store/src/lib.rs`, `crates/lore-store/Cargo.toml`

**Acceptance** · revision 4

- Importing a Markdown file records filename, media type `text/markdown`, `source_id`, `source_version_id`, SHA-256, import time and extraction status.
- Re-importing identical bytes returns the existing version; modified bytes for the same source create a new `source_version_id` and leave earlier versions untouched.
- For every fixture in the corpus (at least 12 files) and for at least 500 generated documents, slicing the original bytes with each heading's byte range returns that heading's exact text, and line ranges match.
- Oversized, non-UTF-8 or unreadable files produce an explicit limitation record and are never reported as fully imported.
- All new tests match the filter `markdown_import` and pass with `cargo test -p lore-core -p lore-store markdown_import`.

```bash
cargo test -p lore-core -p lore-store markdown_import
python3 scripts/check_docs.py
```

### [LQ-04](https://tanduna.com/projects/lore-commons/quests/tsk_f7e32b5e668796b5a7d92a64d4445d48) · Import PDFs with page-by-page text, and say exactly what could not be read

**Budget** 1500 lines.

**After** LQ-02

**First check** Generate a two-page PDF with text on only the second page. Require a limitation on the first.

**Exclude** OCR and page rendering.

**Scope** `crates/lore-core/src/pdf/**`, `crates/lore-store/migrations/**`, `crates/lore-store/src/import/**`, `crates/lore-store/tests/**`, `crates/lore-core/Cargo.toml`, `Cargo.lock`, `crates/lore-core/src/lib.rs`, `crates/lore-store/src/lib.rs`, `crates/lore-store/Cargo.toml`

**Acceptance** · revision 4

- Importing a generated multi-page text PDF stores its original bytes and records the page count and each page's text with offsets; the text of page N in the store matches the text drawn on page N by the generator.
- Re-importing an unchanged PDF returns the existing version; changed bytes create a new `source_version_id` and leave earlier versions untouched.
- Encrypted, image-only, partially image-only (with page numbers), oversized and truncated PDFs each get their own limitation code and never report complete extraction.
- Every PDF used by the tests is generated in test code; `git ls-files '*.pdf'` lists no committed PDF.
- All new tests match the filter `pdf_import` and pass with `cargo test -p lore-core -p lore-store pdf_import`.

```bash
cargo test -p lore-core -p lore-store pdf_import
python3 scripts/check_docs.py
```

## 3. Reopen the right sentence

### [LQ-05](https://tanduna.com/projects/lore-commons/quests/tsk_89e06229eae87bb41167373ec2d438de) · Cite one exact passage in one exact version, and reopen it with its context or the reason it cannot

**Budget** 1800 lines.

**After** LQ-03, LQ-04

**First check** Save two identical quotes at different offsets. Corrupt the first span and require an explicit failure even when the second still matches.

**Exclude** Fuzzy recovery and note rewriting.

**Scope** `crates/lore-core/src/citation/**`, `crates/lore-store/migrations/**`, `crates/lore-store/src/citation/**`, `crates/lore-store/tests/**`, `crates/lore-core/src/lib.rs`, `crates/lore-store/src/lib.rs`

**Acceptance** · revision 4

- PDF anchors (page plus optional range) and Markdown anchors (heading occurrence plus byte and line span) are each bound to exactly one `source_version_id`; saving a citation against a version that does not exist is refused.
- At least 256 generated anchors per kind encode and decode byte-identically, and changing any single byte of the saved form never decodes to an anchor equal to the original.
- Resolving a valid Markdown anchor returns the exact cited bytes plus bounded neighbouring text; resolving a valid PDF anchor returns the page number, the cited range and nearby text. Tests cover first, middle and last anchors.
- Missing blob, corrupt version, out-of-bounds span, superseded version and unknown anchor kind each return their own unresolved reason code, and no test can make a resolver return a different passage than the one saved.
- All new tests match the filter `citation` and pass with `cargo test -p lore-core -p lore-store citation`.

```bash
cargo test -p lore-core -p lore-store citation
python3 scripts/check_docs.py
```

### [LQ-06](https://tanduna.com/projects/lore-commons/quests/tsk_d0749529abf391018690710a771b7962) · Write notes in plain Markdown that cite sources and link to each other, with backlinks that rebuild themselves

**Budget** 1400 lines.

**After** LQ-05

**First check** Rename a linked note, then interrupt a save. Compare prose and links before rebuilding backlinks.

**Exclude** Search ranking and edit history.

**Scope** `crates/lore-core/src/note/**`, `crates/lore-store/migrations/**`, `crates/lore-store/src/note/**`, `crates/lore-store/tests/**`, `crates/lore-core/src/lib.rs`, `crates/lore-store/src/lib.rs`

**Acceptance** · revision 4

- Creating, editing and renaming a note keeps its `note_id`, and every incoming and outgoing reference still resolves after the rename.
- Saving a note stores its text byte for byte and records each citation (anchor ID plus readable label) and each note link in the same transaction; a save that fails part-way leaves neither the text nor the links changed.
- The parser reports exact byte spans for every citation and link token in a corpus of at least 10 notes, including malformed tokens, which are reported and never rewritten.
- Backlinks for sources and notes are derived only from saved records; dropping and rebuilding them produces identical rows.
- All new tests match the filter `note` and pass with `cargo test -p lore-core -p lore-store note`.

```bash
cargo test -p lore-core -p lore-store note
python3 scripts/check_docs.py
```

## 4. Find both accounts offline

### [LQ-07](https://tanduna.com/projects/lore-commons/quests/tsk_e18a03d1f0fe1257a59dbb87defb51ad) · Search every source and note offline, with results that never show stale text

**Budget** 1400 lines.

**After** LQ-03, LQ-06

**First check** Remove a unique word from a note and query before and after rebuilding FTS5. Require identical results.

**Exclude** Evidence scoring and automatic links.

**Scope** `crates/lore-store/migrations/**`, `crates/lore-store/src/search/**`, `crates/lore-store/src/import/**`, `crates/lore-store/src/note/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `crates/lore-store/Cargo.toml`, `Cargo.lock`

**Acceptance** · revision 4

- Every search result is labelled `source` (with `source_version_id` and anchor) or `note` (with `note_id`) and carries a snippet.
- After a note edit removes a word, searching for that word no longer returns the note, in the same transaction as the save; a failed save leaves the index unchanged.
- Importing a new source version makes its text searchable and labels results with the new version.
- Dropping every derived index and calling rebuild produces identical search results and backlinks for a fixed test workspace.
- Search tests make no network calls, and all new tests match the filter `search` and pass with `cargo test -p lore-store search`.

```bash
cargo test -p lore-store search
python3 scripts/check_docs.py
```

## 5. Hand off a checkable workspace

### [LQ-08](https://tanduna.com/projects/lore-commons/quests/tsk_cd0e22a639ebf516516f2f8049c2679a) · Hand a whole workspace to someone as one self-checking .lorebundle file, and refuse every unsafe one

**Budget** 1600 lines.

**After** LQ-06, LQ-07

**First check** Round-trip two conflicting citations and one absent source. Compare IDs, anchors and unresolved state after reopen.

**Exclude** Granting redistribution rights or inventing missing bytes.

**Scope** `crates/lore-core/src/bundle/**`, `crates/lore-store/src/bundle/**`, `crates/lore-store/tests/**`, `crates/lore-core/Cargo.toml`, `crates/lore-store/Cargo.toml`, `Cargo.lock`, `crates/lore-core/src/lib.rs`, `crates/lore-store/src/lib.rs`

**Acceptance** · revision 4

- The exported manifest has a format version, a SHA-256 for every entry, relative paths only, sources, versions, notes, citations and links, an embedded or metadata-only flag per source, and the redistribution statement.
- Exporting the same workspace twice produces byte-identical bundles.
- Exporting a test workspace and reopening it in an empty target preserves every ID, citation anchor, note link and unresolved state, and search and backlinks return the same results as in the original.
- Each of the eight hostile bundles built in test code is refused with its own reason code (`path_traversal`, `absolute_path`, `symlink`, `duplicate_entry`, `size_mismatch`, `compression_bomb`, `hash_mismatch`, `unknown_version`), and after every refusal the target directory is unchanged and nothing is written outside it.
- All new tests match the filter `bundle` and pass with `cargo test -p lore-core -p lore-store bundle`.

```bash
cargo test -p lore-core -p lore-store bundle
python3 scripts/check_docs.py
```

### [Q1-51](https://tanduna.com/projects/lore-commons/quests/tsk_85897611b89a589163171d9fcda8635c) · Publish the .lorebundle v0 specification so any tool can read and check a researcher's shared file

**Budget** 300 lines. The text says M but the Gauntlet shows S. Use its 300-line limit.

**After** LQ-08

**First check** Make a field checklist from the merged manifest. Decode the example against it and match each refusal code.

**Exclude** A second spec or format changes.

**Scope** `docs/lorebundle-v0.md`, `README.md`, `ROADMAP.md`

**Acceptance** · revision 4

- Every manifest field defined in `crates/lore-core/src/bundle/` (from LQ-08) appears in `docs/lorebundle-v0.md` with its type and meaning, as shown by the field-by-field list in the PR body.
- The `Refusals` section lists all eight cases with the reason codes `path_traversal`, `absolute_path`, `symlink`, `duplicate_entry`, `size_mismatch`, `compression_bomb`, `hash_mismatch`, `unknown_version`, matching the codes LQ-08 implements.
- The specification includes one complete example manifest, and `git ls-files | grep -i lorebundle` shows no second specification file.
- The README and `ROADMAP.md` link the specification, and `python3 scripts/check_docs.py` passes.

```bash
python3 scripts/check_docs.py
```

### [LQ-09](https://tanduna.com/projects/lore-commons/quests/tsk_0dc8fa2071323dc8d9f863d9cd1da630) · Check every citation before publishing, and learn the whole loop from a sample investigation

**Budget** 600 lines.

**After** LQ-05, LQ-08

**First check** Record hashes for a conflicting pair of notes. Inspect a missing version and compare hashes after the report.

**Exclude** Automatic fixes and third-party documents.

**Scope** `crates/lore-store/src/health/**`, `samples/research-packet/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`

**Acceptance** · revision 4

- The health report classifies each citation of a test workspace as `current`, `version_bound`, `missing_source` or `unresolved`, with a diagnostic, and the expected class of every citation is asserted.
- Running the report leaves every note's bytes and every citation row unchanged (checked by hashing before and after).
- Every file in `samples/research-packet/` is original to this repository and marked CC0 in the packet README; the PDF is generated by a script in the packet.
- A test whose name contains `citation_health` runs the packet through import, citation, health check and bundle round-trip and passes offline with `cargo test -p lore-store citation_health`.

```bash
cargo test -p lore-store citation_health
python3 scripts/check_docs.py
```

## 6. Finish one keyboard walkthrough

### [LQ-10](https://tanduna.com/projects/lore-commons/quests/tsk_4018ce04a36e4deb6169057f6f5470eb) · Open a workspace in the desktop app, see the library, and read any source with the cited passage highlighted

**Budget** 2500 lines. Reserve the editor and search controls for the follow-up tasks despite the broader saved deliverable.

**After** LQ-07, LQ-08, LQ-09

**First check** Focus the library with the keyboard and open a limited PDF. Verify the warning is announced and the cited region is visible.

**Exclude** Editor, health and bundle controls belong to Q1-58 and Q1-59. Keep the host and reader here.

**Scope** `apps/desktop/src/**`, `apps/desktop/src-tauri/**`, `apps/desktop/tests/**`, `apps/desktop/package.json`, `apps/desktop/pnpm-lock.yaml`, `Cargo.toml`, `Cargo.lock`, `apps/desktop/vite.config.ts`, `.github/workflows/ci.yml`

**Acceptance** · revision 5

- From the app a user can create or open a workspace and import a PDF and a Markdown file; Tauri command tests cover open, import and list.
- The library lists every source with its version count, and a file with a limitation shows a banner naming the limitation, announced to screen readers.
- Opening a citation target shows the Markdown section or the PDF page with the cited passage highlighted and neighbouring text visible; PDF.js is served from the app bundle, and no test observes a network request.
- `pnpm --dir apps/desktop run test` runs in the CI `desktop` job, fails on any console error or network call, and the accessibility checker reports no violations on the library and reader screens.
- Every action in the library and reader is reachable with the keyboard alone, covered by tests that drive the UI with key events only.

```bash
pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && pnpm --dir apps/desktop run build
python3 scripts/check_docs.py
```

### [Q1-58](https://tanduna.com/projects/lore-commons/quests/tsk_4a2f67a56e1a3dabbc7049154ff8405c) · Write notes in the desktop app and cite a selected passage without leaving the keyboard

**Budget** 1200 lines.

**After** LQ-06, LQ-10

**First check** Select the second repeated phrase and insert a citation at the cursor. Compare the rest of the note byte for byte.

**Exclude** Search, health and bundle controls.

**Scope** `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- A user can create, rename, edit and save a note in the app, and the saved bytes equal what was typed.
- Selecting a passage in the reader and pressing the cite shortcut inserts a citation bound to that passage's anchor and `source_version_id`; a test proves every byte outside the inserted token is unchanged.
- Activating a citation in a note opens the reader with the cited passage highlighted.
- The `?` overlay lists every shortcut registered by the app (a test registers them all and finds each), traps focus while open and returns it on close.
- Tests drive the editor with key events only, the accessibility checker reports no violations, and no test observes a network call or console error.

```bash
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-59](https://tanduna.com/projects/lore-commons/quests/tsk_c0cccd5e6f1d29122ab7123b00c7fe2c) · Search, check citation health, and share bundles from the desktop app

**Budget** 1200 lines.

**After** LQ-07, LQ-08, LQ-09, LQ-10

**First check** Drive a labelled search result into the reader. Try an unsafe bundle and check the active workspace is unchanged.

**Exclude** Editing notes or implementing a second bundle codec.

**Scope** `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- Searching shows results labelled `source` or `note` with snippets; activating a result with the keyboard opens the reader or note at the right place.
- The health panel lists every citation of a test workspace under its status with a reason, and note bytes are unchanged after opening and using the panel.
- Exporting a bundle from the app and opening it in a new workspace from the app shows the same sources and notes; opening a hostile bundle shows its reason code in plain words and leaves the workspace unchanged.
- Tests drive every screen with key events only, the accessibility checker reports no violations, and no test observes a network call or console error.

```bash
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-60](https://tanduna.com/projects/lore-commons/quests/tsk_0cf7f331fbdb488c2a54d454194f407f) · Make the desktop app comfortable for screen-reader, low-vision and keyboard-only researchers

**Budget** 600 lines.

**After** Q1-58, Q1-59

**First check** Start with keyboard focus on the reader and switch contrast preferences. Measure focus contrast and record a screen reader pass.

**Exclude** A redesign of the evidence model.

**Scope** `apps/desktop/src/**`, `apps/desktop/tests/**`, `docs/accessibility.md`, `CONTRIBUTING.md`

**Acceptance** · revision 2

- Every text and background pair in every theme has a contrast ratio of at least 4.5:1 (3:1 for large text and focus indicators), checked by a test over the theme tokens.
- Changing the system colour-scheme or contrast preference switches the theme without a reload (tested by mocking `matchMedia`), and reduced-motion disables animations.
- The accessibility checker reports no violations on the library, reader, editor, search, health and bundle screens in every theme.
- `docs/accessibility.md` exists with the checklist and is linked from `CONTRIBUTING.md`; `python3 scripts/check_docs.py` passes.

```bash
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test
python3 scripts/check_docs.py
```

### [Q1-62](https://tanduna.com/projects/lore-commons/quests/tsk_912b3a5f6126448a4e53715ce3b81383) · Write the guide that takes a new researcher from download to a first verified citation in ten minutes

**Budget** 600 lines.

**After** Q1-58, Q1-59, LQ-09

**First check** Time a clean run from the sample packet to a reopened quote and record the first ambiguous instruction.

**Exclude** Promises about unmerged functionality.

**Scope** `docs/guide/**`, `README.md`, `CONTRIBUTING.md`, `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/**`

**Acceptance** · revision 2

- `docs/guide/getting-started.md`, `citations.md`, `workspace.md` and `faq.md` exist, and the README links the guide.
- The PR body records the author following the getting-started guide on the sample packet from a clean workspace, reaching a verified citation, with the time it took and any step that needed a fix.
- Every feature the guide describes exists on `main` at the time of merge; nothing planned is described as available.
- The PR template asks for the quest ID, the checks run with output, and a `Size justification` section when over budget; the bug template asks for steps and app version and tells reporters not to attach private documents.
- `python3 scripts/check_docs.py` passes.

```bash
python3 scripts/check_docs.py
```

### [Q1-63](https://tanduna.com/projects/lore-commons/quests/tsk_6b52f36cde27ee740e447708d06dcaa8) · Let testers install the desktop app on Linux, macOS and Windows, with every shipped licence checked

**Budget** 600 lines.

**After** LQ-10

**First check** Check that packaging is manual and read-only. Verify the checksums from a permitted fork run before reporting platform coverage.

**Exclude** Release publication and signing.

**Scope** `.github/workflows/package.yml`, `.github/workflows/ci.yml`, `deny.toml`, `THIRD_PARTY_NOTICES.md`, `docs/building.md`, `apps/desktop/src-tauri/tauri.conf.json`, `apps/desktop/package.json`, `apps/desktop/pnpm-lock.yaml`, `scripts/**`

**Acceptance** · revision 3

- `package.yml` has no trigger other than `workflow_dispatch`, requests only `contents: read`, and a fork run linked in the PR produces Linux, macOS and Windows packages plus `SHA256SUMS`.
- `cargo deny check licenses` passes with `deny.toml` and runs in CI on every PR; the JavaScript licence check runs in the same CI job and fails on a disallowed licence.
- `THIRD_PARTY_NOTICES.md` lists every shipped Rust and JavaScript dependency with its licence and is included in the app bundle.
- `docs/building.md` explains running the workflow, checking checksums and opening an unsigned build on each system; `python3 scripts/check_docs.py` passes.

```bash
cargo deny check licenses
python3 scripts/check_docs.py
```

### [Q1-64](https://tanduna.com/projects/lore-commons/quests/tsk_4adb1ee02496435988473f38f5013d9b) · Prove the first release works end to end on a clean machine, offline and keyboard only

**Budget** 600 lines.

**After** Q1-58, Q1-59, Q1-60, Q1-63

**First check** Follow the clean-install checklist with the network disabled. Record a blocker for any step that requires the mouse.

**Exclude** Shipping a release or substituting a fake engine.

**Scope** `apps/desktop/tests/**`, `docs/v0.1-checklist.md`, `README.md`

**Acceptance** · revision 2

- An end-to-end test completes open, import (PDF and Markdown), read, note, cite, reopen, search, health check, export and reopen with key events only, and fails on any network call or console error.
- `docs/v0.1-checklist.md` lists every release item with an evidence link and status, and any failing item is marked as a blocker.
- The README status section describes only features that exist on `main`.
- The PR body includes a screen recording of the keyboard-only walkthrough on a packaged build; `pnpm --dir apps/desktop run test` and `python3 scripts/check_docs.py` pass.

```bash
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run test
python3 scripts/check_docs.py
```

## 7. Audit revised evidence

### [LQ-11](https://tanduna.com/projects/lore-commons/quests/tsk_5f99d7b5b710ac9bc969adccfc9dfb1a) · Check any workspace or shared bundle from the command line with `lore verify`

**Budget** 600 lines.

**After** LQ-08, LQ-09

**Q4 integration proof** Compare the same saved states with Q1-59 before and after a Q1-72 decision. LQ-11 stays read-only. This comparison adds no prerequisite to the CLI quest.

**First check** Change one byte in a disposable copy. Check the exit status, deterministic JSON and unchanged input hashes.

**Exclude** Writing repairs or assuming version-bound means current.

**Scope** `Cargo.toml`, `crates/lore-cli/**`, `Cargo.lock`

**Acceptance** · revision 4

- `lore verify <workspace-or-bundle>` checks blob digests, the schema or format version and every citation anchor, and the hash of every file under the target is the same before and after the run.
- `--json` prints a report with counts for `current`, `version_bound`, `missing_source` and `unresolved` and one entry per problem; the same input gives byte-identical JSON on repeated runs.
- The exit code is `0` for a clean workspace, non-zero for a tampered blob and for an unresolved citation, and `0` for version-bound citations only when `--allow-version-bound` is passed.
- Integration tests cover a clean workspace, a tampered blob, a missing source, a clean `.lorebundle` and a tampered `.lorebundle`, and pass with `cargo test -p lore-cli`.

```bash
cargo test -p lore-cli
python3 scripts/check_docs.py
```

### [LQ-12](https://tanduna.com/projects/lore-commons/quests/tsk_1fc9338f435f129ef5e506b3d07fbcad) · When a cited document is revised, show what changed under each citation and let the researcher decide

**Budget** 1200 lines.

**After** LQ-05, LQ-09

**First check** Move one quote and remove another in a revision. Verify both anchors stay pinned until a dated decision.

**Exclude** Desktop comparison controls and silent rebinding.

**Scope** `crates/lore-core/src/diff/**`, `crates/lore-store/migrations/**`, `crates/lore-store/src/citation/**`, `crates/lore-store/tests/**`, `crates/lore-core/src/lib.rs`, `crates/lore-store/src/lib.rs`

**Acceptance** · revision 5

- For pairs of versions built in tests, every cited passage is classified correctly as `unchanged`, `shifted`, `modified` or `removed`, for both Markdown and PDF sources.
- Recording `keep_pinned` or `rebind_to_version` stores the decision with a timestamp; a rebind adds a new anchor to the new version and keeps the original anchor and the old version's bytes unchanged.
- No code path changes an anchor without a recorded decision: tests import shifted, edited and deleted revisions and assert every existing anchor is byte-identical afterwards.
- Affected citations without a decision report `version_bound` or `unresolved`, and all new tests match the filter `version_diff` and pass with `cargo test -p lore-core -p lore-store version_diff`.

```bash
cargo test -p lore-core -p lore-store version_diff
python3 scripts/check_docs.py
```

### [Q1-72](https://tanduna.com/projects/lore-commons/quests/tsk_d8d80c96091f94caf6c9ee7ba42cfb2d) · Compare two versions of a document side by side and decide, citation by citation, whether to keep or move

**Budget** 1200 lines.

**After** LQ-12, LQ-10

**First check** Tab between versions and choose Keep for one citation and Move for another. Compare IDs and decision history.

**Exclude** A second diff engine.

**Scope** `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- Opening the compare view for a source with two versions shows both side by side with changed passages marked, for a Markdown and a PDF source.
- Every citation affected by the new version is listed with its classification; selecting it scrolls both sides to the passage.
- Keep pinned and Move to new version record the decision through LQ-12's API; no citation changes before a decision, checked by comparing anchors before and after opening the view.
- All actions work with the keyboard alone, the accessibility checker reports no violations, and no test observes a network call or console error.

```bash
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-71](https://tanduna.com/projects/lore-commons/quests/tsk_d45af31ab2e7f7e2440d60788890a974) · Export notes as a self-contained research dossier an editor can audit offline

**Budget** 1200 lines.

**After** LQ-09, LQ-11

**First check** Export a note containing literal HTML. Disable scripts, follow its footnote and tamper with a file before verification.

**Exclude** Remote resources and automatic publishing.

**Scope** `crates/lore-store/src/dossier/**`, `crates/lore-store/src/lib.rs`, `crates/lore-store/tests/**`, `crates/lore-store/Cargo.toml`, `crates/lore-cli/**`, `Cargo.lock`

**Acceptance** · revision 3

- Exporting the sample packet's notes produces static HTML pages where every citation is a footnote linking to a page that shows the exact cited passage highlighted with context, readable with JavaScript disabled.
- The dossier contains no reference to a remote URL, and note text containing HTML is escaped (tested with a hostile note).
- `SHA256SUMS` verifies with `sha256sum -c`, `lore verify` accepts the dossier, and changing one byte of any file makes both fail.
- Exporting the same notes twice produces byte-identical dossiers, and all new tests match the filter `dossier` and pass.

```bash
cargo test -p lore-store -p lore-cli dossier
python3 scripts/check_docs.py
```

### [Q1-79](https://tanduna.com/projects/lore-commons/quests/tsk_9cf77ca63acf8ec1968271796a1ff5a9) · Let an editor review a shared bundle read-only, without importing it into their own workspace

**Budget** 600 lines.

**After** Q1-59

**First check** Try a write through a review session, then simulate an interrupted close and verify private scratch cleanup.

**Exclude** Importing into the active workspace.

**Scope** `crates/lore-store/src/bundle/**`, `crates/lore-store/tests/**`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 2

- Opening a bundle for review runs every refusal check first and opens its contents read-only in a private temporary directory; any write attempt through the store is refused.
- Closing review mode removes the temporary directory; after a simulated crash, the next launch removes it.
- In review mode the reader, citations, search and health panel work, and editing, importing and tagging are disabled and announced as such.
- The exported review summary lists citation counts by status and every problem; store tests match the filter `bundle_review` and pass, and desktop tests pass with key events only.

```bash
cargo test -p lore-store bundle_review
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-81](https://tanduna.com/projects/lore-commons/quests/tsk_1c6aed2e4fae7d10be710354bbbab8b6) · Keep every saved version of a note, so a researcher can show what a note said when it was published

**Budget** 600 lines.

**After** Q1-58, LQ-06, LQ-08

**First check** Save two conflicting revisions. Restore the first and verify that a third revision preserves both predecessors.

**Exclude** Rewriting history or opting into redistribution.

**Scope** `crates/lore-store/src/note/**`, `crates/lore-store/src/bundle/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 2

- Every note save appends a revision with the previous text, its citation set and a timestamp; no store API edits or deletes a revision.
- Comparing two revisions shows the text diff and the added and removed citations; restoring a revision creates a new save and keeps every revision.
- Bundles exported with history reopen with identical revisions, and bundles exported without history contain none.
- The history panel works with the keyboard alone; store tests match the filter `note_history` and pass, and desktop tests pass.

```bash
cargo test -p lore-store note_history
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

## 8. Read more local formats

### [Q1-66](https://tanduna.com/projects/lore-commons/quests/tsk_74430beb26cba6ea8e77c655ec403e89) · Import plain-text files such as transcripts, logs and court records, and cite them by line

**Budget** 600 lines.

**After** LQ-02, LQ-05, LQ-07

**First check** Cite a pair of UTF-16 lines across a newline and look up the exact range after reopening.

**Exclude** Automatic encoding guesses on ambiguous input.

**Scope** `crates/lore-core/src/text/**`, `crates/lore-core/src/citation/**`, `crates/lore-core/src/lib.rs`, `crates/lore-core/Cargo.toml`, `crates/lore-store/src/import/**`, `crates/lore-store/src/citation/**`, `crates/lore-store/src/search/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `Cargo.lock`

**Acceptance** · revision 3

- Importing `.txt`, `.log` and `.csv` files stores their original bytes, a line index with byte offsets and the media type; identical bytes deduplicate and changed bytes create a new version.
- UTF-8 with and without BOM, UTF-16 LE/BE and Latin-1 fixtures are detected and recorded; an undetectable encoding gets a limitation record.
- A line-range citation resolves to exactly the cited lines plus bounded neighbouring lines, and returns an unresolved reason when the range is out of bounds.
- Plain-text sources appear in search results labelled with their version and line range, and all new tests match the filter `text_import` and pass.

```bash
cargo test -p lore-core -p lore-store text_import
python3 scripts/check_docs.py
```

### [Q1-67](https://tanduna.com/projects/lore-commons/quests/tsk_793d134b3fd086888dedc8e6b0603d24) · Import saved web pages as offline, citable sources that never call the network

**Budget** 1200 lines.

**After** LQ-02, LQ-05, LQ-07

**First check** Use a saved page with an inert remote image and a script-only block. Assert zero connections and an honest limitation.

**Exclude** Live browsing or script execution.

**Scope** `crates/lore-core/src/html/**`, `crates/lore-core/src/citation/**`, `crates/lore-core/src/lib.rs`, `crates/lore-core/Cargo.toml`, `crates/lore-store/src/import/**`, `crates/lore-store/src/citation/**`, `crates/lore-store/src/search/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `Cargo.lock`

**Acceptance** · revision 3

- Importing `.html` and `.mhtml` fixtures stores original bytes and extracts readable text with block structure and offsets; the original URL, title and save date are recorded when present.
- The import makes no network request (a test fails on any socket use), and extracted content contains no script, iframe, form or event handler.
- A web-passage citation resolves to the exact cited text and neighbouring blocks, and returns an unresolved reason when the block path no longer exists.
- A page whose content only exists after running scripts gets the `script_rendered_only` limitation, and all new tests match the filter `html_import` and pass.

```bash
cargo test -p lore-core -p lore-store html_import
python3 scripts/check_docs.py
```

### [Q1-68](https://tanduna.com/projects/lore-commons/quests/tsk_66da45f81b327559931af46b1d2402c1) · Import EPUB books and reports and cite them by chapter and paragraph

**Budget** 1200 lines. If sharing the HTML extractor, wait for Q1-67.

**After** LQ-02, LQ-05, LQ-07

**First check** Create a two-chapter EPUB with repeated paragraphs and verify the second chapter is addressed unambiguously.

**Exclude** DRM removal and fetching missing resources.

**Scope** `crates/lore-core/src/epub/**`, `crates/lore-core/src/html/**`, `crates/lore-core/src/citation/**`, `crates/lore-core/src/lib.rs`, `crates/lore-core/Cargo.toml`, `crates/lore-store/src/import/**`, `crates/lore-store/src/citation/**`, `crates/lore-store/src/search/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `Cargo.lock`

**Acceptance** · revision 3

- Importing generated EPUB 2 and EPUB 3 fixtures stores original bytes, spine order, chapter titles, paragraph text with offsets and package metadata (title, creators, date, identifiers).
- An EPUB citation resolves to the exact cited text with neighbouring paragraphs, and returns an unresolved reason when the spine item or paragraph no longer exists.
- A fixture with DRM-encrypted resources gets the `drm_protected` limitation and no decrypted text; archives with path traversal or oversized entries are refused before extraction.
- EPUB passages appear in search results labelled with chapter and paragraph, and all new tests match the filter `epub_import` and pass.

```bash
cargo test -p lore-core -p lore-store epub_import
python3 scripts/check_docs.py
```

### [Q1-69](https://tanduna.com/projects/lore-commons/quests/tsk_0f3872361ed932212886c1b46b29585c) · Bring in a reference library from Zotero or BibTeX and link each reference to its source

**Budget** 1200 lines.

**After** LQ-02

**First check** Match one reference by digest and leave one attachment absent. Repeat the import and compare keys.

**Exclude** Network enrichment and citation rendering.

**Scope** `crates/lore-core/src/refs/**`, `crates/lore-core/src/lib.rs`, `crates/lore-core/Cargo.toml`, `crates/lore-store/src/refs/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `crates/lore-store/Cargo.toml`, `Cargo.lock`

**Acceptance** · revision 3

- BibTeX fixtures (with `@string` macros, LaTeX escapes and malformed entries) and CSL-JSON fixtures parse into reference records; each malformed entry is reported with a reason and does not stop the import.
- Re-importing an updated library updates changed fields, leaves unchanged references untouched, and never creates a duplicate reference for the same key.
- A reference whose attached file matches a stored version's SHA-256 is linked to that source; references without a match are reported as `no_file`; manual linking and unlinking work.
- The import makes no network request, and all new tests match the filter `reference_import` and pass.

```bash
cargo test -p lore-core -p lore-store reference_import
python3 scripts/check_docs.py
```

### [Q1-70](https://tanduna.com/projects/lore-commons/quests/tsk_5150f7cbf012776372ca096c0cc0e106) · Copy any citation as a formatted reference in APA, Chicago or another CSL style

**Budget** 600 lines.

**After** Q1-69, LQ-10

**First check** Format one page citation in two styles and compare both clipboard representations with fixtures.

**Exclude** Fetching styles or rewriting a note.

**Scope** `crates/lore-core/src/refs/**`, `crates/lore-core/styles/**`, `crates/lore-core/Cargo.toml`, `crates/lore-core/tests/**`, `Cargo.lock`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 2

- For a fixed set of references, formatted APA, Chicago author-date, Chicago notes and MLA output matches expected strings checked into the tests.
- The cited passage's page, section, line range or chapter appears as the locator in the in-text citation.
- A user-supplied valid `.csl` file formats references; an invalid one is refused with the parser's error; bundled styles carry their licence attribution.
- The desktop Copy as reference action puts plain-text and HTML versions on the clipboard, works with the keyboard alone, and all tests pass offline.

```bash
cargo test -p lore-core csl_format
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-65](https://tanduna.com/projects/lore-commons/quests/tsk_83e484f73cb3a55bc1fa5242bc520e3d) · Import a whole folder of evidence at once, with a report on every file

**Budget** 1200 lines.

**After** LQ-03, LQ-04, LQ-10

**First check** Cancel a mixed folder import after one file. Reopen and compare the report with committed rows and blobs.

**Exclude** Following links or a second parser.

**Scope** `crates/lore-store/src/import/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- Importing a generated folder of at least 200 mixed files produces one report row per file with the correct status among `imported`, `already_present`, `new_version`, `limited`, `unsupported` and `failed`.
- Re-importing the same folder after changing three files creates exactly three new versions and reports every other file as `already_present`.
- Cancelling mid-import, and killing the importing process mid-import, both leave every finished file fully imported and no partial blob or orphan row.
- Symlinks inside the folder are not followed and are reported as `unsupported`.
- The desktop Import folder action shows progress and the report, can export it as CSV, and its tests pass with key events only.

```bash
cargo test -p lore-store folder_import
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-73](https://tanduna.com/projects/lore-commons/quests/tsk_2fadb9e50bcfa02770dc411c68318c60) · Fuzz document and bundle readers and turn failures into regression tests

**Budget** 1200 lines. Exercise additional readers as they merge.

**After** LQ-03, LQ-04, LQ-08

**First check** Seed each merged reader with its smallest valid file plus a truncated copy. Replay each failure under a resource bound.

**Exclude** Unrelated readers or unattended publication.

**Scope** `fuzz/**`, `.github/workflows/fuzz.yml`, `crates/lore-core/src/**`, `crates/lore-store/src/**`, `crates/lore-store/tests/**`, `Cargo.toml`, `Cargo.lock`

**Acceptance** · revision 3

- Fuzz targets exist for the Markdown parser, PDF extraction and bundle reader (and for each other reader merged before this quest), each with a generated seed corpus.
- `fuzz.yml` runs every target on a weekly schedule and on manual dispatch, requests only `contents: read`, and uploads crashes as artifacts.
- Every crash found during the quest has a minimised input replayed by a regression test whose name contains `fuzz_regression`, and the fix makes it pass.
- Inputs exceeding time, memory or nesting limits return a limitation instead of panicking, covered by tests; `cargo test -p lore-store fuzz_regression` passes.

```bash
cargo test -p lore-store fuzz_regression
python3 scripts/check_docs.py
```

### [Q1-74](https://tanduna.com/projects/lore-commons/quests/tsk_92c6b68db8890582195ed160f5634031) · Import, search, cite and read documents in Arabic, Hebrew, Chinese, Japanese and Korean

**Budget** 1200 lines.

**After** LQ-07, LQ-10

**First check** Resolve a mixed RTL and combining-mark range and compare exact bytes to the visible selection.

**Exclude** Translation of interface labels.

**Scope** `crates/lore-core/src/**`, `crates/lore-store/src/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `apps/desktop/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- For every document in the multilingual corpus, citing a passage and resolving it returns exactly the cited bytes, including mixed-direction passages and passages with combining marks.
- Searching a two-character Chinese or Japanese word finds the passage that contains it without spaces, and searching an Arabic word finds its passage; results keep their source or note labels.
- The reader renders RTL and mixed-direction passages in the right order and highlights exactly the cited range (UI tests over the rendered DOM ranges).
- All new store tests match the filter `multilingual` and pass, and the desktop tests pass with no network call or console error.

```bash
cargo test -p lore-core -p lore-store multilingual
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test
python3 scripts/check_docs.py
```

## 9. Inspect gaps at scale

### [Q1-61](https://tanduna.com/projects/lore-commons/quests/tsk_1622be10791c76cc9e744e553ec939b2) · Benchmark 10,000 sources and 50,000 notes locally and check 2,000 sources in CI

**Budget** 600 lines.

**After** LQ-07

**First check** Generate the same corpus twice with a fixed seed and compare bytes before timing queries. Record the machine and missed targets.

**Exclude** Public speed claims and changing the published CI threshold.

**Scope** `crates/lore-store/benches/**`, `crates/lore-store/src/search/**`, `crates/lore-store/Cargo.toml`, `Cargo.lock`, `docs/performance.md`, `.github/workflows/ci.yml`

**Acceptance** · revision 4

- `cargo bench -p lore-store --no-run` succeeds, and the benchmarks cover import throughput, search latency (median and p95) and index rebuild at 2,000 and 10,000 sources with 50,000 notes.
- The workspace generator is deterministic: the same seed produces byte-identical workspaces.
- CI builds the benchmarks on every PR touching `crates/lore-store/` and runs the 2,000-source search benchmark, failing when median search latency exceeds 500 ms.
- `docs/performance.md` reports measured numbers next to the targets (search under 100 ms at 10,000 sources on a laptop), the machine description, and states plainly any target that is missed.

```bash
cargo bench -p lore-store --no-run
cargo test -p lore-store search
python3 scripts/check_docs.py
```

### [Q1-75](https://tanduna.com/projects/lore-commons/quests/tsk_e841798198edf835eab9926dc904039c) · Cite a table, chart, signature or stamp by drawing a box on the PDF page

**Budget** 1200 lines.

**After** LQ-05, LQ-09, LQ-10, LQ-11, Q1-58

**First check** Cite one rectangle and check its position at three zoom levels. Reject an out-of-page rectangle.

**Exclude** OCR or inferring the meaning of a figure.

**Scope** `crates/lore-core/src/citation/**`, `crates/lore-store/src/citation/**`, `crates/lore-store/src/health/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-cli/**`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- `pdf_region` anchors are bound to one version, round-trip byte-identically for at least 256 generated anchors, and reject malformed rectangles.
- Resolving a region on an existing page returns the page and rectangle; a rectangle outside the page or a missing page returns its own unresolved reason code.
- The citation-health report and `lore verify` classify region citations like other citations.
- In the reader a region can be drawn and adjusted with the keyboard alone, cited into a note, and reopened with the outline at the same place on the page at 50%, 100% and 200% zoom (UI tests).
- All new engine tests match the filter `pdf_region` and pass, and desktop tests pass with no network call or console error.

```bash
cargo test -p lore-core -p lore-store pdf_region
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-76](https://tanduna.com/projects/lore-commons/quests/tsk_9de4ec1178d68d9ba4da5167762a70fb) · Highlight passages while reading and turn any highlight into a citation later

**Budget** 1200 lines.

**After** LQ-05, LQ-07, LQ-10, Q1-58

**First check** Highlight a repeated line, reopen a bundle and insert the second occurrence into a note. Compare anchors.

**Exclude** Changing uncited prose.

**Scope** `crates/lore-store/src/highlight/**`, `crates/lore-store/src/search/**`, `crates/lore-store/src/bundle/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- Highlights are stored with an anchor bound to one version, an optional comment and a label, survive close and reopen, and are preserved by bundle export and reopen.
- Highlight comments are searchable and results are labelled `highlight`.
- In the reader a highlight can be created, edited and deleted with the keyboard alone, and the highlights panel lists them per source and for the workspace with label filters.
- Cite in note inserts a citation whose anchor equals the highlight's anchor, and no other byte of the note changes.
- All new store tests match the filter `highlight` and pass, and desktop tests pass with no network call or console error.

```bash
cargo test -p lore-store highlight
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-77](https://tanduna.com/projects/lore-commons/quests/tsk_ee7b530a489364e1a0c3156724610fa3) · Organise sources and notes with tags and saved filters

**Budget** 600 lines.

**After** LQ-07, LQ-10

**First check** Tag a note, merge two tags and reopen a saved exclusion filter. Compare results and unchanged note bytes.

**Exclude** Storing tags in authored text.

**Scope** `crates/lore-store/src/tags/**`, `crates/lore-store/src/search/**`, `crates/lore-store/src/bundle/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- Sources and notes can be tagged, and tags can be renamed and merged; tags are preserved by bundle export and reopen.
- Filters combining tags with and, or and not, source type, limitation status, health status and date return exactly the expected items on a test workspace.
- Saved filters survive close and reopen; tagging a note never changes its text bytes.
- The library and search show the filter bar and saved filters, usable with the keyboard alone; store tests match the filter `tags` and pass, and desktop tests pass.

```bash
cargo test -p lore-store tags
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-78](https://tanduna.com/projects/lore-commons/quests/tsk_b63b5a44caabe9a65fcc57f0cc7a296d) · See, for every source, which passages your notes cite and which you have never used

**Budget** 600 lines.

**After** LQ-06, LQ-10

**First check** Cite only the middle of three sections, rebuild coverage and compare exact gaps with the fixture.

**Exclude** Inferring that an uncited passage is false.

**Scope** `crates/lore-store/src/coverage/**`, `crates/lore-store/migrations/**`, `crates/lore-store/tests/**`, `crates/lore-store/src/lib.rs`, `apps/desktop/src/**`, `apps/desktop/src-tauri/src/**`, `apps/desktop/tests/**`

**Acceptance** · revision 3

- For a test workspace, coverage lists exactly the cited ranges per source version with their citing notes, and exactly the uncited sections or pages.
- The workspace panel lists exactly the sources no note cites and the notes whose citations all point to one source.
- Coverage is derived only from saved citations; dropping and rebuilding it produces identical results, and computing it changes no note or citation.
- The reader's coverage strip and the workspace panel work with the keyboard alone; store tests match the filter `coverage` and pass, and desktop tests pass.

```bash
cargo test -p lore-store coverage
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test && cargo test -p lore-desktop
python3 scripts/check_docs.py
```

### [Q1-80](https://tanduna.com/projects/lore-commons/quests/tsk_654b2d6c03ef720605e308a4ccb851c6) · Use the desktop app in Spanish, with every screen ready for more languages

**Budget** 600 lines. Include screenshots of three screens in Spanish.

**After** Q1-58, Q1-59

**First check** Start in Spanish and trigger a limitation banner. Check the catalogue keys and the announced reason against English.

**Exclude** Translation of authored notes or quotes.

**Scope** `apps/desktop/src/**`, `apps/desktop/tests/**`, `apps/desktop/package.json`, `apps/desktop/pnpm-lock.yaml`

**Acceptance** · revision 2

- Every user-visible string in the desktop app comes from a message catalogue; a test fails if a rendered screen contains text that is not in the catalogue.
- English and Spanish catalogues have the same keys (checked by a test), including limitation banners, health statuses and bundle refusal reasons.
- With the system locale set to Spanish the app starts in Spanish, the setting overrides it, and dates and numbers are formatted for the chosen language.
- Desktop tests pass in both languages with no network call or console error, and the accessibility checker reports no violations in Spanish.

```bash
pnpm --dir apps/desktop install --frozen-lockfile && pnpm --dir apps/desktop run typecheck && pnpm --dir apps/desktop run test
python3 scripts/check_docs.py
```
