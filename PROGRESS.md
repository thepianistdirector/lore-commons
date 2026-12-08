# Progress

Verified repository state for `lore-commons`. Only merged, observed outcomes are marked complete.

## Current baseline

- **Repository stage:** Q1 foundation (pre-`v0.1`): contributor docs, governance, quest catalog, and CI, and the `LQ-01` build skeleton merged.
- **License verification:** `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` returns `AGPL-3.0` (`LICENSE` carries verbatim FSF AGPL-3.0 text).
- **Owner direction:** Recorded on 2026-12-08 across the 12-month ambitious vision, first users/contributors, `v0.1` proof bar, and Year-1 out-of-scope boundaries (see [AGENTS.md](AGENTS.md) and [ROADMAP.md](ROADMAP.md)).
- **Application code:** `LQ-01` skeleton only: Rust workspace (`lore-core` identity/anchor types with unit tests, `lore-store` workspace layout) and the `apps/desktop` React + TypeScript + Vite shell with Tauri 2 configuration. The Tauri Rust host crate lands with `LQ-10`. No storage, importers, citations, search, or bundles yet.
- **Tanduna page:** Synced on 2026-12-08: the project story carries this roadmap, the GitHub repository is connected, and quests `LQ-02`..`LQ-12` exist as Tanduna task drafts with acceptance criteria, allowed paths, commands, model requirements and planning requirements, grouped into an 8-wave plan. They are not published to collaborators yet: the plan's publication review is waiting on a Tanduna-side repository observation (see [BLOCKERS.md](BLOCKERS.md)). Until then, contribute through GitHub issues labeled `quest`.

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
