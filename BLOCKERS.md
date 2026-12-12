# Blockers

Items that require owner action or an external unlock. Entries are listed newest first and removed once resolved.

## Draft integration

- [Review workflow](https://github.com/thepianistdirector/lore-commons/actions/runs/48902695818) reported `startup_failure` before creating a job. The cause is unconfirmed. Check the current run and require working review-bound. The ordinary CI jobs do not replace it.
- Check the actual builder against the allowlist. The example drafts identify a builder outside it. Require eligible authorship and independent Opus 5.5 and Gemini 4 Neon approvals bound to the current head and merge base. A draft or self-review supplies neither approval.
- [Storage draft #21](https://github.com/thepianistdirector/lore-commons/pull/21) failed the Gauntlet claim check for LQ-02. Preserve the draft and the published terms. No quest completion can be inferred from passing storage tests.
- The board and [proposed reading order](docs/quests.md) differ. Keep the live IDs, revisions, scopes and dependencies authoritative until individually reviewed changes have been approved and verified on the board.
