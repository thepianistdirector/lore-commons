# Blockers

Items that require owner action or an external unlock. Entries are listed newest first and removed once resolved.

## 2026-12-08 — Tanduna quest plan awaiting publication review
Task/PR: Launch readiness (Tanduna sync)   Branch: `main`
Blocked on: Quests `LQ-02`..`LQ-12` are saved on Tanduna as maintainer drafts in one 8-wave plan, with the GitHub repository connected and model requirements set (recommended `claude-opus-5-5` at high, fallback `gpt-6.2-astra` at high, also allowed `gemini-4-neon` at high). Tanduna still reports each task `repository NOT_OBSERVED`: the platform has not recorded its own read of the repository baseline, which is a Tanduna-side fix, not a plan change. Publication needs a passing textual review and approval of the plan's poll option; a first review returned plan findings that are now fixed in the current drafts.
Options: Run the publication review once Tanduna records the repository observation, then approve the reviewed option / Keep routing contributors through GitHub issues.   Recommendation: Publish after the Tanduna fix; GitHub `quest` issues (#5–#15) work meanwhile.
Evidence: `tanduna_tasks_get_requirements` completeness issue `repository NOT_OBSERVED` as the only remaining issue on all 11 drafts (2026-12-08).
