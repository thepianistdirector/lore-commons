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
- Include exactly one `Built-by: <model-id>` line for agent work. Preserve the actual identity even when that blocks integration. A matching line alone grants no authority.
- Distinguish what was generated from what was verified in CI or runtime.
- Report exact commands run and outcomes observed; never claim checks that did not execute.
- Never commit secrets, credentials, local machine paths, private prompts, or unlicensed third-party material.

### Before an audit

Run the [read-only preflight](scripts/review-preflight.cjs) with Node.js 22 and an already authorized GitHub CLI from a trusted checkout of the default branch. Supply the PR number, then the exact builder and two independent reviewers in `model:effort` form as shown in [AGENTS.md](AGENTS.md). If unavailable or unsuccessful, stop. The check verifies the deployed policy files, readable receipt path and a completed evaluation for the current PR, head and merge base. A failure status for missing evidence can demonstrate that the consumer ran. It cannot authorize integration.

### Owner evidence

The default-branch workflow runs after PR CI and on owner comment creation, editing or deletion. It loads only the trusted consumer and model map. Keep exactly one current owner issue comment beginning with `<!-- review-bound v2 -->` on its own line followed by a JSON object without a code fence. Edit that comment to replace the record or delete it to revoke it. Keep historical evidence under its original identity. Older records without effort cannot supply current approvals.

- Bind every record to the numeric `pr`, full `head_sha`, actual merge base `base_sha`, `route` and a non-sensitive `evidence_id` of 16–64 lowercase hex digits. Keep reports, personal data and private links out of comments.
- For `APPROVE`, include `author_model`, `author_effort`, integer `round` (1–3) and two current `reviews`. Each records `reviewer_model`, `reviewer_effort`, `verdict` and `findings`. Both must approve with empty findings, each from a different family independent of the builder. Use exact deployed IDs and separately evidenced `high` or `xhigh` effort.
- For `BUILDER_FIXED`, retain those current checks at round 3. Add three ordered `rounds` with each round number, reviewed head and merge base, builder model and effort, and both actual reviews. Record the technical verdict (`APPROVE`, `CHANGES` or `NEEDS_EVIDENCE`) and supplementary result (`CLEAR` or `FINDINGS`) separately. Give each negative result its finding IDs. A correction requires a finding in the third round. Supplementary results never count as votes. The `correction` must cover every finding, describe the `change` and record one `command` with `before` and `after` runs. Each needs its `sha`, `result` and sanitized `output` showing `FAIL` at the third reviewed head and `PASS` at the corrected head. The owner verifies the actual evidence. The workflow checks structure, revisions and ancestry without executing submitted commands.
- For genuine human work only, use `HUMAN` with just the common fields and a separate owner comment containing `<!-- human-pr-ok <head_sha> -->`. Edit or delete either to invalidate the confirmation. Never reclassify agent work.

See the [offline test fixtures](tests/review-policy.test.cjs) for record shapes. Never post test data. Recheck the exact PR, head, merge base and current consumer run before integration, especially after retargeting. A commit status alone cannot distinguish two PRs sharing a head. Ordinary CI and independent reviews remain required.

## Quality bar

- Preserve logical `source_id` vs immutable `source_version_id` separation and never silently retarget unresolved citations.
- Keep user-authored Markdown notes authoritative and derived indexes rebuildable.
- Treat unsupported, corrupt, or interrupted inputs as explicit failure states rather than silent partial successes.
- Keep keyboard navigation and accessibility in scope for all UI changes.
- Do not add production dependencies without clear justification, license compatibility with `AGPL-3.0-only`, and maintainer review.

## Licensing

By submitting a contribution, you agree that it may be distributed under **`AGPL-3.0-only`**. Third-party code, fonts, or sample documents must include explicit provenance and compatible licensing.
