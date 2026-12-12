# Progress

## Checked on 11 December 2026

[Baseline e1fb9e5](https://github.com/thepianistdirector/lore-commons/commit/e1fb9e5d06f0f84faf012548515dcbea341ed7b1) includes [LQ-01](https://github.com/thepianistdirector/lore-commons/pull/4) and planning through [#19](https://github.com/thepianistdirector/lore-commons/pull/19). The five Rust tests at that revision cover domain values and workspace paths. The frontend typechecks and builds. No native host, persistence pipeline or v0.1 release was present there.

The [public project](https://tanduna.com/projects/lore-commons) showed 36 current quests in 12 waves, zero completed, no claims and 19 available. The page already displays project images and a roadmap. Its six-wave story still describes an earlier plan. Of the original 57 Q1 items, only Q1-51 remains active. The 11 launch quests and Q1-58 through Q1-81 account for the other 35. Start with [LQ-02](https://github.com/thepianistdirector/lore-commons/issues/5). Verify live status before work.

[Ordered briefs](docs/quests.md) reconcile the different plans. A proposed dependency is a review precaution until confirmed on the board. A green local test or draft does not count as a completion. Require merged evidence for every check and verify release artifacts separately.

## Draft evidence

On 12 December, [#21 at e54337f4](https://github.com/thepianistdirector/lore-commons/commit/e54337f4ff849f17fc69a595023798ecbc6964e5) held the LQ-02 claim and passed Gauntlet. A local Linux run of `cargo test --workspace --locked` passed 19 tests, including five creation interruption points and 50 interrupted imports. Physical power loss on macOS remains untested.

The [storage draft](https://github.com/thepianistdirector/lore-commons/pull/21) exercises SQLite, immutable blobs and interrupted writes. The [standalone reader draft](https://github.com/thepianistdirector/lore-commons/pull/23) demonstrates exact lines, revision decisions and JSON round trips. These are independent experiments. Neither is a release or a completed Tanduna quest. Check the current heads, CI, eligible authorship and independent reviews before integration.

### A reader exercise across eight changes

Tested [reader snapshot `ae6e9203`](https://github.com/thepianistdirector/lore-commons/commit/ae6e920382d6288ae8ce3f72585c30ee97074271). The drafts below build on #23 in order. Each targets the previous branch. The snapshot runs locally and has no release or board credit.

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

These excerpts come from separate Linux checkouts of each linked draft. Run `node --test examples/pier/*.test.cjs` with Node 22 or later. Run [the Chromium check](https://github.com/thepianistdirector/lore-commons/blob/ae6e920382d6288ae8ce3f72585c30ee97074271/examples/pier/check_browser.py) with Python Playwright and the matching local server. Each observed run used its own loopback port. The last column records a separate Python MCP SDK session over stdio that searched, reopened a passage, checked a claim and returned a proposal. The browser model was unavailable. Generation tests used simulated providers.

| Draft | Commit | Node test output | Chromium output | MCP client output |
| --- | --- | --- | --- | --- |
| #23 | [`8f4f8e5a0`](https://github.com/thepianistdirector/lore-commons/commit/8f4f8e5a07fe2fb7f4bdf01bc77d7c0fde506bfb) | ℹ pass 8 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | No adapter yet |
| #24 | [`367e8fb12`](https://github.com/thepianistdirector/lore-commons/commit/367e8fb12783cddf3bcda28018e3169db1e7f8c8) | ℹ pass 12 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | No adapter yet |
| #25 | [`b0bd31b34`](https://github.com/thepianistdirector/lore-commons/commit/b0bd31b349142055260b0faf44f96196996fa647) | ℹ pass 18 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #26 | [`2bb3b9c0f`](https://github.com/thepianistdirector/lore-commons/commit/2bb3b9c0f5d723f752d0288162c2fe72ba83b615) | ℹ pass 18 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #27 | [`f02be887a`](https://github.com/thepianistdirector/lore-commons/commit/f02be887a9e9f0f55624a223543dcbff43d632f3) | ℹ pass 22 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #28 | [`eb48bf494`](https://github.com/thepianistdirector/lore-commons/commit/eb48bf494cb507077e24120cdd1044ca5a700acb) | ℹ pass 25 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #29 | [`11554c0cb`](https://github.com/thepianistdirector/lore-commons/commit/11554c0cbaf28853482d4ba242de9e65fd35997e) | ℹ pass 30 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #30 | [`97a183db9`](https://github.com/thepianistdirector/lore-commons/commit/97a183db913feb38b75db1b352266e8c5e83e0b6) | ℹ pass 33 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |
| #31 | [`ae6e92038`](https://github.com/thepianistdirector/lore-commons/commit/ae6e920382d6288ae8ce3f72585c30ee97074271) | ℹ pass 37 · ℹ fail 0 · ℹ skipped 0 | 1280 OK [] · 375 OK [] | SDK round trip passed |

Use the final snapshot for cross-reader verification. The intermediate Python readers do not include every conformance fix.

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
