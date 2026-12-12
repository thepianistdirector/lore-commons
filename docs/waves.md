# From a disputed sentence to an independent archive

Six proposed two-week demonstrations, beginning at adoption. Each proves one reader action with the smallest available fixture. The [36 published briefs](quests.md) keep their IDs, dependencies, budgets, paths and gates. These demonstrations can exercise a prototype before a dependent engine task is ready. They confer no completion credit. For the full native release, use the [release criteria](../ROADMAP.md#first-release-v01-proof-bar).

## Wave 1 · Keep the exact edition

A reporter saves a pier notice and a dissenting log. Begin with two different files containing the same sentence. Record logical IDs separately from the hashes. Kill a writer during revision, reopen, and require the original bytes and a clean SQLite integrity check. A second opener must leave the active writer’s staging file alone.

**Review** LQ-02 in the store only. Run `cargo test -p lore-store`. No parsing or UI work.

## Wave 2 · Open the right occurrence

Cite the second occurrence of a repeated UTF-8 passage. Test combining marks and CRLF. A keyboard action must open that occurrence with context. Change one byte in the archived copy and require a refusal, even if another paragraph still matches.

**Review** LQ-03 and LQ-04 feed LQ-05. Run `cargo test -p lore-core -p lore-store citation` after the importers merge. No fuzzy repair.

## Wave 3 · Challenge a conclusion

A suggested draft says the gate opened at 09:00. Search both accounts, open the 09:12 observation and reject the unsupported inference. The note and citation bytes must remain identical after rejection. A person can still write a different interpretation. Repeat with a translation and record its author separately.

**Review** LQ-06, LQ-07 and Q1-58 cover authoritative notes, search and editing. Run `cargo test -p lore-store search`. Test the suggestion separately in the example. No assistant writes to the store.

## Wave 4 · Separate movement from loss

Move the quotation, then alter it, then remove it. Compare the pinned passage with each new edition. A valid older citation is version-bound. An absent source or invalid anchor cannot resolve. A matching string elsewhere is a candidate the reader can inspect.

**Review** LQ-09 and LQ-12. Run `cargo test -p lore-core -p lore-store version_diff`. Compare note hashes before and after inspection. No automatic rebinding.

## Wave 5 · Record a decision and recover

Keep one citation pinned and move the other by hand. Record the old anchor, the decision time and the new anchor. Return a proposed edit based on yesterday’s notebook. Require a stale warning. Reject it, then preview a fresh proposal, accept it and restore the manual draft.

**Review** Q1-72 and Q1-81. Run `cargo test -p lore-store note_history` and the published desktop tests after prerequisites land. Never rewrite history.

## Wave 6 · Remove the original app

An archivist receives the notebook and checks it offline with an independent reader. Reopen the exact passage, both interpretations and earlier decisions. Inspect a second export where one source cannot travel. Require a visible gap without leaking its words. A modified export must fail verification.

**Review** LQ-08, Q1-51, LQ-11 and Q1-71. Run `cargo test -p lore-cli` after the verifier exists. The example JSON, the planned workspace bundle and the static dossier are distinct artifacts.

## Try the reader parts today

[Start the draft reader](../README.md#break-and-repair-the-citation). Compare the two clocks and reject the sample inference. Save a copy before moving a citation and another afterwards. Use the [offline instructions](https://github.com/thepianistdirector/lore-commons/blob/12de9b9ba9a96347afa96d2b45019890cb0788a9/examples/pier/README.md) to trace the correction across those files. Have a second reader respond to a selection. A withheld log should remain visible as an unchecked gap in their discussion. These examples use two short texts. The native importers, persistent desktop workbench, packaged verifier and versioned bundle remain targets.

## One authority model across clients

A reader can call `library.search`, `passage.open`, `claim.challenge` and `correction.trace` through a local module, CLI or an MCP adapter. The first API is callable in-process. A later hosted API needs separate authorization. An embedded assistant can propose a change against a fingerprint. A human sees a diff before any save. A read capability never grants write access.

Target clients include Codex, Claude Code, Antigravity and T3 Code. Test each client independently. Keep client sign-in local. On-device analysis should work without an account. Remote inference requires a supported provider route, explicit selection of data, price disclosure and separate permission. Never relay a consumer token, infer an API entitlement or switch providers silently.

For disconnected work, export a selected, versioned JSON record, editable Markdown and permitted originals. A recipient can return a proposal without MCP. Treat any quoted text in the note itself as potentially restricted. Test with a unique withheld string and inspect every exported file. A fingerprint can still identify sensitive material.

## What counts as progress

Time a first-time reader from the claim to the correct edition and occurrence. Record the median, misses and sample size. Count silent retargets across the mutation corpus and false confirmations on intentionally unsupported claims. Target zero for both. For corrections, count eligible downstream copies, deliveries, explicit disagreements and acknowledgments separately. An offline recipient with no receipt stays unknown.
