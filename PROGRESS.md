# Progress

## Checked on 11 December 2026

[Baseline e1fb9e5](https://github.com/thepianistdirector/lore-commons/commit/e1fb9e5d06f0f84faf012548515dcbea341ed7b1) includes [LQ-01](https://github.com/thepianistdirector/lore-commons/pull/4) and planning through [#19](https://github.com/thepianistdirector/lore-commons/pull/19). The five Rust tests at that revision cover domain values and workspace paths. The frontend typechecks and builds. No native host, persistence pipeline or v0.1 release was present there.

The [public project](https://tanduna.com/projects/lore-commons) showed 36 current quests in 12 waves, zero completed, no claims and 19 available. The page already displays project images and a roadmap. Its six-wave story still describes an earlier plan. Of the original 57 Q1 items, only Q1-51 remains active. The 11 launch quests and Q1-58 through Q1-81 account for the other 35. Start with [LQ-02](https://github.com/thepianistdirector/lore-commons/issues/5). Verify live status before work.

[Ordered briefs](docs/quests.md) reconcile the different plans. A proposed dependency is a review precaution until confirmed on the board. A green local test or draft does not count as a completion. Require merged evidence for every check and verify release artifacts separately.

## Draft evidence

On 12 December the [board](https://tanduna.com/projects/lore-commons/quests) showed one active claim and 18 available tasks among the 36 published open quests. The updated project story describes six exercises. Check the written prerequisites even if a quest appears available.

At [`0cb00fcb`](https://github.com/thepianistdirector/lore-commons/commit/0cb00fcbdefd9101ae5920cd4bd10a574ac0a4f4), the local Linux workspace suite passed 22 tests. The store checks that every version identifier agrees with its source and digest before opening the original database. Changing just an identifier now stops the open even when SQLite reports a healthy database.

The [storage revision `f3eca543`](https://github.com/thepianistdirector/lore-commons/commit/f3eca5435786409898d132127344a0de23f00dc4) passed all five Gauntlet checks and the [three ordinary CI jobs](https://github.com/thepianistdirector/lore-commons/actions/runs/48934063082). The local Linux workspace suite passed 20 tests, including nine stops during creation and 50 interrupted imports. Opening a database needs a private temporary copy for compatibility checks. A killed process may leave that copy on the temporary volume.

Earlier on 12 December, [#21 at e54337f4](https://github.com/thepianistdirector/lore-commons/commit/e54337f4ff849f17fc69a595023798ecbc6964e5) held the LQ-02 claim and passed Gauntlet. A local Linux run of `cargo test --workspace --locked` passed 19 tests, including five creation interruption points and 50 interrupted imports. Physical power loss on macOS remains untested.

The [storage draft](https://github.com/thepianistdirector/lore-commons/pull/21) exercises SQLite, immutable blobs and interrupted writes. The [standalone reader draft](https://github.com/thepianistdirector/lore-commons/pull/23) demonstrates exact lines, revision decisions and JSON round trips. These are independent experiments. Neither is a release or a completed Tanduna quest. Check the current heads, CI, eligible authorship and independent reviews before integration.

### A reader exercise across eight changes

Tested [reader snapshot `12de9b9b`](https://github.com/thepianistdirector/lore-commons/commit/12de9b9ba9a96347afa96d2b45019890cb0788a9). The drafts below build on #23 in order. Each targets the previous branch. The snapshot runs locally and has no release or board credit.

| Reader action | Draft |
| --- | --- |
| Follow an exact passage in script-free HTML | [#24](https://github.com/thepianistdirector/lore-commons/pull/24) |
| Run the same checks from code, CLI or MCP | [#25](https://github.com/thepianistdirector/lore-commons/pull/25) |
| Compare revisions, reject a suggestion and protect a later edit | [#26](https://github.com/thepianistdirector/lore-commons/pull/26) |
| Withhold a source and extract an editable reading copy | [#27](https://github.com/thepianistdirector/lore-commons/pull/27) |
| Trace a correction by digest and byte interval | [#28](https://github.com/thepianistdirector/lore-commons/pull/28) |
| Review exact excerpts or ask an installed browser model | [#29](https://github.com/thepianistdirector/lore-commons/pull/29) |
| Keep an independent response alongside the selection | [#30](https://github.com/thepianistdirector/lore-commons/pull/30) |
| Check both readers against ambiguous and multilingual records | [#31](https://github.com/thepianistdirector/lore-commons/pull/31) |

### Local check output

These excerpts come from separate Linux checkouts of each linked draft. Run `node --test examples/pier/*.test.cjs` with Node 22 or later. Run [the Chromium check](https://github.com/thepianistdirector/lore-commons/blob/12de9b9ba9a96347afa96d2b45019890cb0788a9/examples/pier/check_browser.py) with Python Playwright and the matching local server. Each observed run used its own loopback port. The last column records a separate Python MCP SDK session over stdio that searched, reopened a passage, checked a claim and returned a proposal. The browser model was unavailable. Generation tests used simulated providers.

| Draft | Commit | Node test output | Chromium output | MCP client output |
| --- | --- | --- | --- | --- |
| #23 | [`ca5100ddf`](https://github.com/thepianistdirector/lore-commons/commit/ca5100ddfbac678619ee69ce9985c53f0b5ad0c1) | ℹ pass 10 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | No adapter yet |
| #24 | [`1e31e8034`](https://github.com/thepianistdirector/lore-commons/commit/1e31e80340053cb5b86034711a65b60ea12e485d) | ℹ pass 15 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | No adapter yet |
| #25 | [`aca2a80fd`](https://github.com/thepianistdirector/lore-commons/commit/aca2a80fd342691f3621a4491218338d16a440a6) | ℹ pass 24 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #26 | [`95393f792`](https://github.com/thepianistdirector/lore-commons/commit/95393f792df219ede4181293b2482268c9ee920b) | ℹ pass 24 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #27 | [`c81f57364`](https://github.com/thepianistdirector/lore-commons/commit/c81f57364ebb81d939a474a49ed61b5a46d28319) | ℹ pass 29 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #28 | [`f9f75f95f`](https://github.com/thepianistdirector/lore-commons/commit/f9f75f95faf5d6bb1809a04979762f7118994b04) | ℹ pass 32 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #29 | [`721edb507`](https://github.com/thepianistdirector/lore-commons/commit/721edb507d6cd8e155948f86b7e79cf9fd4735d7) | ℹ pass 39 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #30 | [`c516d2152`](https://github.com/thepianistdirector/lore-commons/commit/c516d2152a5be102336d5440754640b42f5425c0) | ℹ pass 43 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #31 | [`12de9b9ba`](https://github.com/thepianistdirector/lore-commons/commit/12de9b9ba9a96347afa96d2b45019890cb0788a9) | ℹ pass 48 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |

The reader exercise in the quickstart uses the final commit in this table. In a clean checkout with Python Playwright and Chromium, run `python3 examples/pier/check_browser.py` while the documented local server is running. The recovery case makes an older note too large to restore after another edition is added. Check that its text is available to copy and both the current note and the new edition reopen unchanged.

The [previous reader snapshot](https://github.com/thepianistdirector/lore-commons/commit/c10b6849850a930191b0c8c966b99ac558ba60d5) passed 42 Node tests, the two Chromium widths and an MCP SDK round trip. The [earlier table](https://github.com/thepianistdirector/lore-commons/blob/0b5bfc7b73cddd080195847c68a5bb3a1bd8d942/PROGRESS.md#local-check-output) preserves the corresponding revisions of the eight preceding drafts.

Earlier checks belong to their original commits. [`2851b48d`](https://github.com/thepianistdirector/lore-commons/commit/2851b48de61abebad35a05031c9b529fc4cbf9fa) passed 24 Node tests and [`ae6e9203`](https://github.com/thepianistdirector/lore-commons/commit/ae6e920382d6288ae8ce3f72585c30ee97074271) passed 37. Both ran at 375 and 1280 pixels and returned a proposal through the Python MCP SDK. Neither run exercised a live model.

Run these checks explicitly. The repository CI workflow covers Python documentation and quest checks, Rust and the desktop build. It does not run the example's Node or browser suite. Verify head and integration revisions separately. See [integration blockers](BLOCKERS.md).

## Archive from 8 December 2026

The following is a historical record. Its task selection, pending edits and claims about platform capabilities are superseded. Do not apply the archived edits.

## Earlier baseline

- **Repository stage:** Q1 foundation (pre-`v0.1`): contributor docs, governance, quest catalog, and CI, and the `LQ-01` build skeleton merged.
- **License verification:** `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` returns `AGPL-3.0` (`LICENSE` carries verbatim FSF AGPL-3.0 text).
- **Owner direction:** Recorded on 2026-12-08 across the 12-month ambitious vision, first users/contributors, `v0.1` proof bar, and Year-1 out-of-scope boundaries (see [AGENTS.md](AGENTS.md) and [ROADMAP.md](ROADMAP.md)).
- **Application code:** `LQ-01` skeleton only: Rust workspace (`lore-core` identity/anchor types with unit tests, `lore-store` workspace layout) and the `apps/desktop` React + TypeScript + Vite shell with Tauri 2 configuration. The Tauri Rust host crate lands with `LQ-10`. No storage, importers, citations, search, or bundles yet.
- **Tanduna page:** Synced on 2026-12-08. The project story carries a plain-language description and the 3-month, 12-month, 3-year and 5-year roadmap. The first 40 quarter quests (`Q1-01`..`Q1-40`) were published first, as one plan in 8 shorter waves (publication `tpub_62edac1a4b73716f49bac414bbfd9a15`, review passed with advisory notes only, plan approved). Each quest has acceptance criteria, allowed paths, commands and model requirements. The earlier coarse plan (`LQ-02`..`LQ-12`, publication `tpub_28c5d4004e2096ca4820c510b379dc9a`) stays published as an overview; claim the `Q1-` quests instead.
- **Quarter calendar:** Updated on 2026-12-08. The quarter (Dec 8, 2026 to Mar 1, 2027) is planned as 57 quests in six two-week waves. 17 new quests (`Q1-41`..`Q1-57`: tests, guides, benchmarks, accessibility and packaging) are published as a second plan (publication `tpub_885b3453aa1e6dc3e6650956a56a0cb1`, review passed with advisory notes only, plan approved); the 40 earlier quests were not copied. [tanduna/quarter-plan.json](tanduna/quarter-plan.json) records the intended six-wave grouping with every Tanduna task id and 27 pending edits to published quests, to apply when Tanduna can edit and re-plan published quests. [tanduna/roadmap.json](tanduna/roadmap.json) holds the long-term roadmap for Tanduna's roadmap upload, which is not available yet.
- **Project images:** In [docs/assets/tanduna/](docs/assets/tanduna/IMAGES.md), listed in `images.json` for Tanduna's image upload from the repository, which is not available yet; no image is on the Tanduna page.

## Notes for the published first-quarter quests

Published quests cannot be edited, so these clarifications from the plan review apply to them. The `pending_edits` in [tanduna/quarter-plan.json](tanduna/quarter-plan.json) also apply, and win where they differ:

- `LQ-01` is already merged on `main`; quests that list it as a prerequisite can start now.
- `Q1-02` registers migrations in an ordered list in `crates/lore-store/src/migrations.rs` (one `include_str!` per file). Any later quest that adds a file under `crates/lore-store/migrations/` may also edit `migrations.rs` to append its entry, and nothing else in that file.
- `Q1-12` should pick a PDF library (or add a dev-dependency) that can also write PDFs, because `Q1-13` and `Q1-33` build PDF fixtures and cannot edit `Cargo.toml`.
- `Q1-04` must not delete another writer's staged file. Take an exclusive lock on the workspace when opening it (`std::fs::File::try_lock` on a lock file in the workspace folder) and clean `staging/` only while holding that lock; a second opener gets `WorkspaceInUse` and deletes nothing. Add a test where a second open, made while the first holder has a staged file, leaves that file in place.
- `Q1-35` should also wait for `Q1-10` and `Q1-15`, which produce the Markdown and PDF limitation reasons its library screen shows.
- `Q1-16` and `Q1-29` need no manifest change: `serde` and `serde_json` are already `lore-core` dependencies.
- `Q1-26` should reuse the `Q1-25` search table for notes; if it needs a new table, say so in the pull request and ask a maintainer to widen the scope.
- `Q1-05` is documentation-only: its test-first step is the docs check, not a new unit test.
- `Q1-36`, `Q1-37`, `Q1-38` and `Q1-39`: run `pnpm --dir apps/desktop install --frozen-lockfile` first, and `Q1-36` also runs `pnpm --dir apps/desktop run build` to show the PDF.js worker in the output.
- `Q1-40`: the proof bar is in [ROADMAP.md](ROADMAP.md) (`First release (v0.1) proof bar`), and its end-to-end test runs the real engine, not a faked one.

## Quarterly milestone status

| Milestone | Target | Status | Notes |
| --- | --- | --- | --- |
| Launch readiness (docs, quests, CI, governance) | Pre-launch | Merged | PR #2 (docs & review-bound governance), PR #3 (quest catalog, validator & CI) |
| Q1 (`v0.1`) — The Unbreakable Local Workbench (`LQ-01`..`LQ-10`) | Months 1–3 | In progress | `LQ-01` skeleton merged; `LQ-02` is the next open quest |
| Q2 (`v0.3`) — Scale, Version Diffing & Proof-Grade Dossiers (`LQ-11`..`LQ-12`+) | Months 4–6 | Planned | Depends on Q1 core |
| Q3 (`v0.6`) — Evidence Graphs, Synthesis & Extension Ecosystem | Months 7–9 | Planned | Depends on Q2 |
| Q4 (`v1.0`) — Verifiable Research Standard & Audited Suggestion Boundary | Months 10–12 | Planned | Depends on Q3 |

## Recent verified checks

- `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` → `AGPL-3.0` (2026-12-08)
- GitHub Actions `ci` on `ubuntu-latest` runs `validate` (quest catalog, docs, Python tests), `rust` (`cargo test --workspace --locked`), and `desktop` (pnpm typecheck and build); results are recorded on each PR.
