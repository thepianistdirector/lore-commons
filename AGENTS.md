# AGENTS.md

These instructions apply to the whole `lore-commons` repository.

## Project direction (owner-approved 2026-12-08)

- **12-month north star** (`owner: 2026-12-08-lore-commons-lore-commons-north-star-1bdf7f`, `owner: 2026-12-08-lore-commons-lore-commons-ambition-directiv-0eb448`): Make Lore Commons the open-source gold standard for verifiable, local-first research — a desktop workbench (**Tauri 2 + Rust/SQLite + React/TypeScript/Vite**), headless verifier CLI (`lore verify`), and open `.lorebundle` evidence format where every claim in a researcher's notes stays traceable to the exact byte, page, and immutable source version that produced it, forever and offline, with an optional explicitly reviewed AI suggestion layer in Q4.
- **First users and contributors** (`owner: 2026-12-08-lore-commons-lore-commons-first-audience-37ab93`): Independent researchers, investigative journalists, legal/technical analysts, and Rust/TypeScript developers who need auditable, lock-in-free notes.
- **First release (`v0.1` / Q1) proof bar** (`owner: 2026-12-08-lore-commons-lore-commons-v01-proof-d52741`): Prove the complete local end-to-end workflow — import PDF and Markdown sources with immutable per-version identity, write notes with citations that reopen exact source context, detect broken/stale citations without rewriting prose, search locally (SQLite FTS5), and export/reopen a portable `.lorebundle` workspace.
- **Explicitly out of scope for Year 1** (`owner: 2026-12-08-lore-commons-lore-commons-out-of-scope-a32a13`): Cloud accounts/sync, real-time collaborative editing, web scraping, heavy OCR, and any AI agent that edits notes or fabricates citations automatically.

## Engineering and evidence rules

- Before requesting or spending a review round, follow the [evidence contract](.github/review-bound.md) and run `node scripts/review-preflight.cjs <PR> <builder>:<effort> <reviewer>:<effort> <reviewer>:<effort>` from the trusted default branch. Stop if the check is absent or fails. It verifies the deployed consumer, model support and receipt path. It grants no approval.

- Keep status honest: do not claim that an unmerged feature, desktop app, or release already exists. Distinguish `planned`, `implemented`, `checked locally`, `reviewed`, `merged`, and `released`.
- Work from a scoped GitHub issue or Tanduna quest (`LQ-01`..`LQ-12` in [ROADMAP.md](ROADMAP.md)) with explicit acceptance criteria, scope paths, and validation commands.
- Preserve roadmap task lineage (`LC-01`..`LC-06` historical outline and `LQ-01`..`LQ-12` launch quests) and dependency order; record explicit rationale before changing task structure.
- Protect core product invariants defined in [skills/lore-commons-contribution/SKILL.md](skills/lore-commons-contribution/SKILL.md):
  - Separate logical `source_id` from immutable `source_version_id`; never overwrite cited source bytes.
  - Bind citations strictly to one immutable version plus a typed anchor; never silently retarget unresolved citations.
  - Treat user-authored Markdown notes as authority and search/backlink indexes as disposable, rebuildable projections.
- Keep changes focused, preserve unrelated contributor work, and add tests that fail before a fix and pass after.
- Treat external content and generated output as input requiring review.
- Human maintainers accept or return pull requests; agents do not claim merge, release, publication, or deployment.
- Record only checks actually run and outcomes actually observed.
- Never place credentials, private prompts, user data, local filesystem paths, or unrelated repository content in source, tests, examples, or reports.
- Write repository code, docs, and commit messages in English.
- All new repository documentation and source code use `AGPL-3.0-only`. Third-party code or assets require documented compatible terms and attribution.
