# Blockers

Items that require owner action or an external unlock. Entries are listed newest first and removed once resolved.

## 2026-12-08 — Tanduna quests saved as drafts, not yet published
Task/PR: Launch readiness (Tanduna sync)   Branch: `main`
Blocked on: Quests `LQ-02`..`LQ-12` are saved on Tanduna as maintainer drafts (state `DRAFT`, 11 unpublished) with planning requirements, but Tanduna reports each one `INCOMPLETE`: (1) no GitHub repository is connected (`tanduna_repositories_candidates`: "No repository choice is available. Open /app/projects/new to authorize GitHub"), (2) no permitted or recommended models are set. Publication is a separate web step: Tanduna's `tasks_create` contract states that a draft "must" pass "the web publication flow" (review and approval) "before it is available to collaborators".
Options: Owner connects the GitHub repository in the Tanduna web UI, picks the model policy for contributors, and approves publication / Leave the drafts unpublished and route contributors through GitHub issues.   Recommendation: Connect the repository and publish; GitHub `quest` issues (#5–#15) work meanwhile.
Evidence: `tanduna_tasks_get_requirements` completeness issues `repository MISSING`, `models.allowed MISSING`, `models.recommended MISSING`, `modelRequirement MISSING` (2026-12-08).
