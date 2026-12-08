# Progress

Verified repository state for `lore-commons`. Only merged, observed outcomes are marked complete.

## Current baseline

- **Repository stage:** Contributor-ready documentation and governance setup (pre-`v0.1`).
- **License verification:** `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` returns `AGPL-3.0` (`LICENSE` carries verbatim FSF AGPL-3.0 text).
- **Owner direction:** Recorded on 2026-12-08 across 12-month north star, first users/contributors, `v0.1` proof bar, and Year-1 out-of-scope boundaries (see [AGENTS.md](AGENTS.md) and [ROADMAP.md](ROADMAP.md)).
- **Application code:** Not merged yet (`LQ-01` is the first implementation quest).

## Milestone status

| Milestone | Status | Notes |
| --- | --- | --- |
| Launch readiness (docs, quests, CI, governance) | In progress | T1 (docs & review-bound governance) and T2 (Tanduna quest catalog & CI) |
| Milestone 1 — Foundation & Immutable Sources (`LQ-01`..`LQ-04`) | Planned | Begins immediately after launch readiness merges |
| Milestone 2 — Citations, Notes & Local Search (`LQ-05`..`LQ-07`) | Planned | Depends on Milestone 1 |
| Milestone 3 — Portable Bundles, Health & Desktop UI (`LQ-08`..`LQ-10`) | Planned | Depends on Milestone 2 |
| Milestone 4 — Optional Suggestion Boundary | Planned | Post-`v0.1` |

## Recent verified checks

- `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` → `AGPL-3.0` (2026-12-08)
- `python3 -m unittest tests/test_check_docs.py` → tracked in T1 PR proof note.
