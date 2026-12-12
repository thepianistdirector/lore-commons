# Review evidence for Lore Commons

## Before requesting or spending a review round

Use Node.js 22 and the existing owner GitHub CLI session in a trusted checkout of the deployed default branch. Run `node scripts/review-preflight.cjs <number> <builder>:<effort> <reviewer>:<effort> <reviewer>:<effort>`. Use the single word `external` in the builder slot only for a non-owner human with no model declaration. Stop on a missing check or any failure. Repeat after any change to the PR, its target or the policy.

The command performs reads only. It checks the deployed files, active workflow, owner access to the receipt path, exact participants, open unlocked PR, current head, live target, merge base and description. It verifies the Actions status and its completed run on the deployed revision. Only success or the specific missing-approvals response proves a usable consumer. This check grants no votes. Historical outage evidence cannot fund or substitute for a new round.

## Trust and revision binding

PR conversation comments (`issue_comment` creates, edits and deletions) trigger evaluation on the default branch. An open PR can be evaluated without a push. Completion of `ci` or the permissionless PR edit notification also wakes the consumer. Only default-branch code and the registry at the event commit run with status authority. The consumer reads GitHub and writes a single `review-bound` commit status. A notification, description, manual status or candidate registry cannot supply an approval.

The reader resolves the target branch by name, computes the merge base, and checks the head is unique among open PRs. It rechecks the branches, owner comments and PR before reporting success. Verify the current status binding again before integration. Ordinary CI, Gauntlet and repository protections apply separately.

Use literal model IDs from [the registry](review-models.json) with `high` or `xhigh` effort. A medium-specific ID cannot qualify. Current OpenAI work requires `gpt-6.3-astra`. Prior identities remain historical. Agent PRs require exactly one `Built-by: <model-id>` and one `Built-by-effort: <effort>` line. Preserve original attribution, even if the original declaration is insufficient.

## Owner comments

Only original, unedited repository-owner comments qualify. Preserve objections and original records. Never copy personal data, private reports, credentials or session links into comments. Use one format per PR. Malformed evidence, mixed formats or uncertain reads block success.

- For separate v1 records, start with `<!-- review-bound v1 -->` on its own line, followed by exactly one fenced `json` object. Use full `head_sha`, actual merge base `base_sha`, `pr_body_sha256` (lowercase SHA-256 of the trimmed UTF-8 description), `author_model`, `author_effort` and integer `round` from 1 through 3. Include `reviewer_model`, `effort`, `verdict` and a `findings` array of stable IDs. For external work omit author effort, set the model to `external` and require the separate owner `<!-- human-pr-ok <head_sha> -->` comment. Ordinary approval requires two distinct independent reviewer families with `APPROVE` and no findings. A later objection withdraws the affected vote.
- The existing [v2 owner receipt](../CONTRIBUTING.md#owner-evidence) remains available for ordinary work. It also requires the current body digest and target SHA. Its correction route still needs both current independent approvals. Neither format can turn a supplementary result into a vote.

## Withdrawals and later rounds

Keep review comments in place. A visible objection withdraws that family’s vote. If the owner deletes a comment or GitHub cannot identify its author, the timeline cannot prove what was removed. Evidence at or before that deletion no longer qualifies. When an edit hides a review or previously observed evidence disappears, the reader also checks the comment IDs and digests recorded in earlier failure statuses on that head. These checks can only invalidate evidence. If GitHub cannot supply the history, verification fails.

For ordinary work, retain the record and obtain fresh independent endorsements under the existing round limits. Removing an objection cannot restore the earlier votes. Do not start another round when the review budget is exhausted.

On a new head, well-formed ordinary v1 records for earlier commits contribute zero votes. With only those records present, the consumer reports `Need two independent cross-family approvals` as a failing status. That response permits the existing preflight checks to proceed. Invalid evidence and outstanding objections on the current head still block preflight.

## Historical evidence only

The historical route adapts the [Build Commons contract at 83ac4e3](https://github.com/thepianistdirector/build-commons/blob/83ac4e327a241276479d77bacda5b25272d54f85/.github/review-bound.md). No remote code is loaded. The trusted `groupedReviews` object pins one candidate, PR #21, with a technical approval and supplemental findings. It cannot use direct clearance. The policy PR is excluded. An empty archive, a digest alone or an unsupported builder declaration cannot qualify.

The owner must verify each private source and its PR row before attesting it. Use separate v1 comments in chronological order with the exact round, reviewed head, base, author, effort, current body digest, actual verdict and finding IDs. Each `review_id` must equal its distinct per-round source digest. The first record is technical Opus 5.5, the second supplemental Astra 6.3. Preserve all findings. Any extra review record, including a withdrawal between the two, blocks the archived route.

End with a separate owner attestation bound to the candidate and the same author, effort, round, base and body. Include `repo`, numeric `pull_number`, live `target_sha`, `mode` of `neon-quota-outage`, full `evidence_sha256` and `quota_evidence_sha256`. Omit `reviewer_model`.

- Direct evidence would require an unchanged pinned head, Opus `APPROVE` and Astra `CLEAR`, both with empty findings and the matching evidence digest. Reference the two numeric comment IDs in `technical` and `supplementary` with `kind` of `grouped_review` and `verdict` of `RECORDED`.
- Corrections require `kind` of `builder_correction` and `verdict` of `BUILDER_FIXED`. Supply three ordered `rounds` with `round`, `head_sha`, `base_sha`, `technical` and `supplementary`. The first two reviewed commits for #21 must match the recorded changes and findings from those rounds. The final Opus approval must cover the sole `reviewed_parent`. The supplemental findings must match the archive. For every distinct finding supply exactly one entry in `fixes` with `id`, `finding`, `correction`, `test`, `before` and `after`. Record different observations for that command on the parent and candidate, starting with `FAIL ` and `PASS ` respectively. Include observed `checks` and the numeric Actions workflow run ID in `check_run_id`. The reader uses a public GitHub API GET without credentials to verify successful PR CI in this repository for the exact candidate. Unavailable evidence fails closed.

The reader checks structure and GitHub facts. It never executes commands from comments or retrieves private reports. See [offline regression fixtures](../tests/review-policy.test.cjs) for shapes. Never submit fixture data as evidence.
