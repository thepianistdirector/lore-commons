# AGENTS.md

These instructions apply to the whole `lore-commons` repository.

## Project direction (owner-approved 2026-12-08)

- **12-month north star** (`owner: 2026-12-08-lore-commons-lore-commons-north-star-1bdf7f`): Build a local-first desktop research workbench (**Tauri 2 + Rust/SQLite + React/TypeScript/Vite**) with verifiable PDF and Markdown citations, connected notes, local search, portable bundles, and a later optional AI suggestion layer behind explicit user review.
- **First users and contributors** (`owner: 2026-12-08-lore-commons-lore-commons-first-audience-37ab93`): Independent researchers, technical/legal/journalism analysts, and Rust/TypeScript developers who need auditable, lock-in-free notes.
- **First release (`v0.1`) proof bar** (`owner: 2026-12-08-lore-commons-lore-commons-v01-proof-d52741`): Prove the complete local end-to-end workflow — import PDF and Markdown sources with immutable per-version identity, write notes with citations that reopen exact source context, detect broken/stale citations without rewriting prose, search locally (SQLite FTS5), and export/reopen a portable workspace bundle.
- **Explicitly out of scope for Year 1** (`owner: 2026-12-08-lore-commons-lore-commons-out-of-scope-a32a13`): Cloud accounts/sync, real-time collaborative editing, web scraping, heavy OCR, and any AI agent that edits notes or fabricates citations automatically.

## Engineering and evidence rules

- Keep status honest: do not claim that an unmerged feature, desktop app, or release already exists. Distinguish `planned`, `implemented`, `checked locally`, `reviewed`, `merged`, and `released`.
- Work from a scoped GitHub issue or Tanduna quest (listed in `tanduna/quests.json` once added) with explicit acceptance criteria, scope paths, and validation commands.
- Preserve roadmap task lineage and dependency order; record explicit rationale before changing task structure.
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
