# Lore Commons roadmap

## 12-month north star

Where did that claim come from? A reader should be able to open the precise passage in the version a writer used, check the surrounding words and inspect conflicting evidence offline. A revised file deserves a warning and a human decision. A matching digest can confirm the bytes. Only the reader can judge the claim.

[Try the pier example](README.md#quickstart) · [Verified progress](PROGRESS.md) · [36 quest briefs](docs/quests.md) · [Tanduna](https://tanduna.com/projects/lore-commons)

## First users and contributors

Independent researchers, journalists and legal or technical analysts need evidence they can show an editor. Rust contributors protect original bytes and stable IDs. TypeScript contributors make every step usable from the keyboard. A first-time reviewer can check whether both sides of the pier example remain visible.

### What must be true to hit this

Keep original source versions immutable. Preserve authored Markdown even when a citation fails. Rebuild search and backlinks from saved records. Keep the default Tauri 2, Rust, SQLite and React workbench offline. Every milestone below is a target. Record measured results separately with a fixture, command, build and machine.

## First release (v0.1) proof bar

Before calling `v0.1` ready (end of Q1), one person on a local machine with zero accounts, servers, telemetry, or AI models must meet this target (`owner: 2026-12-08-lore-commons-lore-commons-v01-proof-d52741`).

1. Create or open a local workspace directory persisted in SQLite with SHA-256 immutable source blobs.
2. Import lawful PDF and Markdown sources, preserving original bytes, version identity, and explicit limitation banners for encrypted, scanned-only, or malformed files.
3. Write Markdown notes with stable IDs and insert typed citations that reopen the exact source context (PDF page/text range or Markdown heading/span) with adjacent passages visible.
4. Inspect a read-only citation-health report flagging `current`, `version_bound`, `missing_source`, and `unresolved` citations without rewriting a single character of user prose.
5. Search across all sources and notes locally via SQLite FTS5 with explicit `source` vs `note` origin labels and zero stale-index results.
6. Export a versioned `.lorebundle` archive and reopen it cleanly on another machine, rebuilding all derived indexes automatically.

## Out of scope

Explicitly excluded for Year 1 so the local evidence engine reaches uncompromising reliability (`owner: 2026-12-08-lore-commons-lore-commons-out-of-scope-a32a13`).

- Cloud accounts, hosted sync servers, or telemetry.
- Real-time collaborative editing.
- Web scraping or live browser clippers.
- Heavy OCR pipelines for scanned-only PDFs (scanned-only files must surface an explicit limitation state instead).
- Any AI agent or background automation that edits user notes, alters citations, or fabricates evidence claims.

## Milestones

Start with [six two-week reader demonstrations](docs/waves.md). Each brings a specific failure into view early. The table below groups engineering work by dependency, including later quarters.

The [active briefs](docs/quests.md) replace the six-wave, 57-task calendar as a reading order. The published plan split changed and some prerequisites cross publications. These demonstrations keep the original IDs and avoid duplicate work. The initial release target remains Dec 8 through Mar 1. Later demos depend on evidence from those six, even where a legacy wave date is earlier.

### Q1 (Months 1–3) · Reopen a disputed claim offline

Dec 2026–Feb 2027. A reporter takes a posted time and a conflicting observation through a keyboard-only desktop session. The March 1 demonstration is the v0.1 target.

- Kill a writer during import, reopen the folder and compare immutable originals. Show an explicit limitation for a scan.
- Cite a Markdown span and a PDF passage. Reopen both with context. Remove one source and show a reason without changing note bytes.
- Search by source and note, rebuild indexes, export the original CC0 sample and reopen a .lorebundle on another machine. Compare IDs and links.
- Reject a wrong suggestion about the opening time. Preserve the writer’s argument, the dissenting log and both edition anchors through manual repair.

| Demo | Review in order |
| --- | --- |
| Keep the original through a crash | LQ-02 |
| Read two kinds of evidence | LQ-03, LQ-04 |
| Reopen the right sentence | LQ-05, LQ-06 |
| Find both accounts offline | LQ-07 |
| Hand off a checkable workspace | LQ-08, Q1-51, LQ-09 |
| Finish one keyboard walkthrough | LQ-10, Q1-58, Q1-59, Q1-60, Q1-62, Q1-63, Q1-64 |
| Audit revised evidence | LQ-11, LQ-12, Q1-72, Q1-71, Q1-79, Q1-81 |
| Read more local formats | Q1-66, Q1-67, Q1-68, Q1-69, Q1-70, Q1-65, Q1-73, Q1-74 |
| Inspect gaps at scale | Q1-61, Q1-75, Q1-76, Q1-77, Q1-78, Q1-80 |

### Q2 (Months 4–6) · Decide what survives a revision

Mar–May 2027. An editor checks a revised investigation without the author present. Target v0.3.

- Run lore verify offline on workspaces and bundles. Compare JSON twice and require a failing exit after tampering.
- Compare two versions. Keep one citation pinned, move another by hand and audit both earlier anchors. Export a static dossier with checked footnotes.
- Import text, saved HTML, EPUB and BibTeX or CSL metadata without network access. Preserve declared limitations.
- Target under 100 ms for local search at 10,000 sources and 50,000 notes. Record hardware, median and p95 separately from the 2,000-source CI guard of 500 ms median.
- Use two independent clients to find the same translated passage. Distinguish a moved quote from edited evidence and a changed interpretation.

### Q3 (Months 7–9) · Find the gaps in a draft

Jun–Aug 2027. A reviewer sees which assertions rest on one source, where the author recorded disagreement and which passages remain uncited. Target v0.6.

- Rebuild coverage and compare exact cited ranges and user-marked contradictions. Filter by tag, version and status offline.
- Run the verifier in an editorial pipeline. Publish lore-core and test an independent local importer and exporter against the same anchor fixtures.
- Switch agents halfway through a correction across two translated dossiers. Finish offline with a selective export. Block a stale proposal and keep the restricted original local.

### Q4 (Months 10–12) · Check the file after an upgrade

Sep–Nov 2027. A reader opens old work in a signed v1.0 desktop app, checks its provenance and can decline every suggestion.

- Test signed macOS, Windows and Linux upgrades against every earlier supported format. Publish .lorebundle v1, a compatibility policy and signed dossier examples.
- Reopen an older pier bundle after a source edit. Require zero desktop and CLI differences by citation ID, status and reason before and after manual repair. Preserve prior anchors, original source hashes and the dissenting log.
- Audit WCAG 2.1 AA, keyboard and screen readers. Observe zero network traffic in the default workflow.
- Only if enabled, show read-only local suggestions tied to verified passages. Reject a fabricated anchor and prove unused suggestions leave prose and citations unchanged.
- Verify 10,000 documents offline across signed upgrades. Have an independent contributor implement a reader from the specification and recover a disputed passage without the original app.

**Upgrade fixture** · Import 09:30 beside 09:00 in a copy of the archived bundle (LQ-08). Compare desktop health (LQ-09, Q1-59) with `lore verify --json` (LQ-11). Move only the notice citation (LQ-12, Q1-72) and compare again. Reopen the export. Verify the dated decision and the unchanged 09:12 observation.

## Beyond the first year

**2036** · An engineering table quoted by a city report is corrected years later. A reader follows that change through two languages, a newspaper and a local AI index after the original app disappears. Show which arguments still stand, which need review and which cannot be checked without permission. Each archive can disagree and preserve its reasoning.

By 2029 two newsrooms and a library exchange a dossier using independent software. Each reopens the same passage and can return a correction. By 2031 a second archive can recover a report after its site disappears and deliver a correction to a derivative publication without copying restricted text.

**3 years** · A newsroom can exchange a dossier between tools and check it on a phone. Round-trip attribution and exact locations through a reference manager and a mobile reader. Benchmark a million-document collection and report OCR confidence separately from verified text.

**5 years** · A published footnote travels with evidence that outlives its authoring tool. Compare independent readers in multiple languages on a public conformance suite. Have an archive reopen a freely licensed collection using the open standard without Lore Commons.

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
