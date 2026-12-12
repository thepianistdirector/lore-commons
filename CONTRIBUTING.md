# Contributing to Lore Commons

Welcome! Lore Commons is an open-source, local-first research workbench built under `AGPL-3.0-only`. Contributors can participate through **[Tanduna](https://tanduna.com/projects/lore-commons)** or directly through **GitHub issues and pull requests**.

## Finding a task

1. Browse open GitHub issues labeled **`quest`** (start with **`good first issue`** if you are new to the codebase) or read the quest catalog in [`tanduna/quests.json`](tanduna/quests.json) and the plan in [ROADMAP.md](ROADMAP.md).
2. Read [ROADMAP.md](ROADMAP.md) for the milestone context, [PROGRESS.md](PROGRESS.md) for what is already merged, and [skills/lore-commons-contribution/SKILL.md](skills/lore-commons-contribution/SKILL.md) for core evidence invariants.
3. Check the task's dependencies before starting: do not build on unmerged prerequisites unless you explicitly coordinate in the issue.

## Pull request workflow

1. Claim the quest on Tanduna or comment on its GitHub `quest` issue to avoid duplicate effort.
2. Create a focused branch from `main` for one bounded task. Keep unrelated cleanups in separate PRs.
3. Write or update tests covering the acceptance criteria first so you can verify failure before the change and pass after.
4. Run the repository checks listed in the task and [README.md](README.md). Record the exact commands run and outputs observed.
5. Open a pull request referencing the issue/quest, summarizing the change, validation results, and any known limitations.

## Working with coding agents

Coding agents are welcome for design, implementation, tests, documentation, and review. Follow [AGENTS.md](AGENTS.md) and [AGENT-WORK.md](AGENT-WORK.md):

- Current OpenAI work requires exactly `gpt-6.3-astra` at high effort or higher. Verify effort separately because the family map records IDs only. Keep historical evidence under its original model and revision. Never relabel an earlier run.
- Agent-built pull requests must include a `Built-by: <model-id>` line in the PR body (matching `.github/review-models.json`) and pass cross-family `review-bound` verification. Human contributor PRs without a `Built-by:` line require the maintainer to confirm the head commit with a `<!-- human-pr-ok <head_sha> -->` comment (editing or deleting it immediately revokes the status).
- Distinguish what was generated from what was verified in CI or runtime.
- Report exact commands run and outcomes observed; never claim checks that did not execute.
- Never commit secrets, credentials, local machine paths, private prompts, or unlicensed third-party material.

## Quality bar

- Preserve logical `source_id` vs immutable `source_version_id` separation and never silently retarget unresolved citations.
- Keep user-authored Markdown notes authoritative and derived indexes rebuildable.
- Treat unsupported, corrupt, or interrupted inputs as explicit failure states rather than silent partial successes.
- Keep keyboard navigation and accessibility in scope for all UI changes.
- Do not add production dependencies without clear justification, license compatibility with `AGPL-3.0-only`, and maintainer review.

## Licensing

By submitting a contribution, you agree that it may be distributed under **`AGPL-3.0-only`**. Third-party code, fonts, or sample documents must include explicit provenance and compatible licensing.
