# Blockers

Items that require owner action or an external unlock. Entries are listed newest first and removed once resolved.

## 2026-12-08 — Tanduna MCP unavailable (Cloudflare 1102)
Task/PR: Launch readiness (Tanduna sync)   Branch: `main`
Blocked on: `tanduna_projects_search` and `tanduna_projects_get` (slug `lore-commons`) both returned Cloudflare error 1102 "Worker exceeded resource limits" (non-retryable, owner action required) at 14:18Z. The project page, roadmap, and quests cannot be read or published.
Options: Tanduna maintainers fix the worker, then publish from `tanduna/quests.json` / Publish manually through the web UI.   Recommendation: Fix the worker, then load `tanduna/quests.json` (12 quests, `LQ-01` done).
Evidence: Cloudflare ray ids `a66c6632bdce2019`, `a66c665e7d7d2019`.

## 2026-12-08 — Live Tanduna quest publishing pending platform MCP access
Task/PR: Launch readiness (Tanduna sync)   Branch: `main`
Blocked on: Automated publishing of the project and quest catalog to `tanduna.com` requires Tanduna MCP access to be enabled for this project.
Options: Keep quests canonical in `tanduna/quests.json` and mirrored to GitHub `quest` issues until live publishing is enabled / Publish manually through the web UI.   Recommendation: Keep `tanduna/quests.json` and GitHub issues synced now and run automated Tanduna publishing once access is active.
Evidence: Live Tanduna publishing integration is not yet active as of 2026-12-08.
