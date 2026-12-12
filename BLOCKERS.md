# Blockers

Items that require owner action or an external unlock. Entries are listed newest first and removed once resolved.

## Draft integration

- [Review workflow](https://github.com/thepianistdirector/lore-commons/actions/runs/48937069800) reported `startup_failure` before creating a job. The cause is unconfirmed. Check the current run and require working review-bound. The ordinary CI jobs do not replace it.
- Check the actual builder against the allowlist. The example drafts identify a builder outside it. Require eligible authorship and independent Opus 5.5 and Gemini 4 Neon approvals bound to the current head and merge base. A draft or self-review supplies neither approval.
- [Storage draft #21](https://github.com/thepianistdirector/lore-commons/pull/21) failed the claim check at `146662a7`. The LQ-02 Gauntlet passed at `e54337f4` and again at [`f3eca543`](https://github.com/thepianistdirector/lore-commons/commit/f3eca5435786409898d132127344a0de23f00dc4). The identity checks in [`0cb00fcb`](https://github.com/thepianistdirector/lore-commons/commit/0cb00fcbdefd9101ae5920cd4bd10a574ac0a4f4) also passed Gauntlet. Independent review of this revision and integration are still pending.
- The board and [proposed reading order](docs/quests.md) differ. Keep the live IDs, revisions, scopes and dependencies authoritative until individually reviewed changes have been approved and verified on the board.
