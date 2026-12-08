# Progress

Verified repository state for `lore-commons`. Only merged, observed outcomes are marked complete.

## Current baseline

- **Repository stage:** Contributor-ready documentation and governance setup (pre-`v0.1`).
- **License verification:** `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` returns `AGPL-3.0` (`LICENSE` carries verbatim FSF AGPL-3.0 text).
- **Owner direction:** Recorded on 2026-12-08 across the 12-month ambitious vision, first users/contributors, `v0.1` proof bar, and Year-1 out-of-scope boundaries (see [AGENTS.md](AGENTS.md) and [ROADMAP.md](ROADMAP.md)).
- **Application code:** Not merged yet (`LQ-01` is the first implementation quest).

## Quarterly milestone status

| Milestone | Target | Status | Notes |
| --- | --- | --- | --- |
| Launch readiness (docs, quests, CI, governance) | Pre-launch | In progress | T1 (docs & review-bound governance) and T2 (Tanduna quest catalog & CI) |
| Q1 (`v0.1`) — The Unbreakable Local Workbench (`LQ-01`..`LQ-10`) | Months 1–3 | Planned | Begins immediately after launch readiness merges |
| Q2 (`v0.3`) — Scale, Version Diffing & Proof-Grade Dossiers (`LQ-11`..`LQ-12`+) | Months 4–6 | Planned | Depends on Q1 core |
| Q3 (`v0.6`) — Evidence Graphs, Synthesis & Extension Ecosystem | Months 7–9 | Planned | Depends on Q2 |
| Q4 (`v1.0`) — Verifiable Research Standard & Audited Suggestion Boundary | Months 10–12 | Planned | Depends on Q3 |

## Recent verified checks

- `gh api repos/thepianistdirector/lore-commons/license --jq .license.spdx_id` → `AGPL-3.0` (2026-12-08)
- `python3 -m unittest tests/test_check_docs.py` → tracked in T1 PR proof note.
