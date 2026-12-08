# Blockers

Items that require owner action or an external unlock. Entries are listed newest first and removed once resolved.

## 2026-12-08 — Tanduna MCP publishing not yet available in this thread
Task/PR: Launch readiness (`tanduna/quests.json` & project sync)   Branch: `main`
Blocked on: Tanduna MCP tools (`tanduna.*`) are not yet exposed in this environment; waiting for notice from Lucas's root thread once `tanduna.com` MCP access is live.
Options: Wait for MCP notice while keeping quests canonical in `tanduna/quests.json` and mirrored to GitHub issues (zero cost, reversible) / Manually publish via web UI (requires owner credentials).   Recommendation: Keep `tanduna/quests.json` and GitHub `quest` issues up to date now, then publish via `tanduna.*` MCP as soon as enabled.
Evidence: `tool_search("tanduna")` returned `[]` on 2026-12-08.
