# Where did that claim come from?

Did Alder Pier open at nine? Open a notebook with two original, fictional sources. The visitor notice announces an opening time. The steward records what happened at the gate.

## Run the example

From the repository root on this branch, run the following with Python 3, then open [the local reader](http://127.0.0.1:4162/) in a current browser. Only the example directory is served. Stop with Ctrl+C.

```bash
python3 -m http.server 4162 --bind 127.0.0.1 --directory examples/pier
```

## Check the claim

1. Open **[2] Steward log**. Line 7 says the gate was still locked at 09:12. Open **[1] Visitor notice**. The highlighted sentence promised 09:00. An advertised time alone cannot prove an opening.
2. Choose **Revise source**. Change 09:00 to 09:30 and **Save revision**. Look for **Broken in latest** on the notice. Your note and the steward's account stay intact. Click the first citation to see the original. **Show latest** returns to the revision.
3. Select line 7 of the revision and choose **Cite line 7**. Open **Provenance and decisions** and compare both quotes, version numbers, byte ranges and SHA-256 fingerprints. Alternatively, **Keep original** records an explicit choice to continue citing the earlier notice.
4. If you moved the citation, edit your conclusion yourself. Try “The revised notice gives 09:30 [1]. The gate was locked at 09:12 [2]. The exact opening time remains unknown.”
5. **Export full notebook** downloads JSON. Reload and choose **Open notebook** to check it. Confirm both accounts and the earlier decision are still present. Change one word in a spare copy of the JSON and try opening it. The reader should refuse it and leave your open notebook alone.

Use Tab and Enter to activate controls. To try your own harmless files, choose **New from files** and select two local text or Markdown files. Choose each passage by its numbered line. Export before leaving. Nothing is saved automatically.

## What the check means

The packet limit applies after JSON encoding. Edits that would exceed 4 MiB leave the last exportable state intact. A repeated earlier edition stays in history. Choose **Keep original** to retain an earlier citation or reopen an earlier export.

The exercise stores two whole UTF-8 texts and an editable note in memory. Each citation identifies one logical source, version digest, line, exact quote and zero-based UTF-8 byte interval with an exclusive end. Markdown stays inert. Editing in a browser text area can normalize line endings in a new revision. No source file is overwritten. Only explicit imports and saved revisions enter the notebook. There is no background file watcher.

The checksum covers the serialized notebook. Reopening also recomputes each version digest and replays the decision history. This detects accidental changes. Anyone able to replace the contents can recompute a checksum. The example cannot authenticate authors, establish truth or check redistribution rights.

Limits per source are 32 KiB, 1,000 lines, ten versions and forty decisions. The note holds 8,000 UTF-16 code units. The entire JSON must fit in 4 MiB. The format is specific to this example. Native workspace storage, PDF support, full-library indexing and the interoperable `.lorebundle` remain separate work.

## Regression checks

With Node.js 22 or later, run `node --test examples/pier/*.test.cjs`. For a browser check, use a test environment with Python Playwright and Chromium installed. With the local reader running, run `python3 examples/pier/check_browser.py` from the repository root.

## Check an export without the app

Give a reviewer the exported notebook and `archive.py` from this folder. No application files, packages, account or network connection are needed. With Python 3.10 or later, run these commands in a fresh folder with the two files.

```bash
python3 archive.py passage-notebook.json
python3 archive.py passage-notebook.json --html > reading-copy.html
```

In a note, write `\[2]` for literal text and `[2]` for a notebook link. Open the HTML with scripts disabled. Follow [1] and [2], review the highlighted lines, then inspect the retained editions and the decision history. The HTML includes both full texts. Share it only with permission. Keep the original JSON for verification. Exit 0 means the archive checks passed. A citation can still be broken in the latest edition. Exit 2 means the file could not be checked.

The independent implementation reads the writer's `pier-notebook/1` output. SHA-256 covers the UTF-8 encoding of the compact book object in serialized key order. Each edition digest covers its exact UTF-8 bytes. The reader reconstructs each line anchor, replays decisions in order and compares the current citation with the latest edition. It refuses duplicate keys and unsupported layouts. The script-free copy escapes document and note text. An author who replaces a notebook can replace its checksums too.

## Inspect one snapshot from a tool

The stdio tools use dotted names. Hosts that restrict tool names may require the CLI instead.

From the repository root, use Node.js 22 or later and a notebook you exported. These commands only read that file. Location numbers in the command line start at one. The saved anchor's version index starts at zero.

```bash
node examples/pier/client.cjs passage-notebook.json library.search '{"query":"gate"}'
node examples/pier/client.cjs passage-notebook.json passage.open '{"source":1,"edition":1,"line":7}'
node examples/pier/client.cjs passage-notebook.json claim.challenge
node examples/pier/client.cjs passage-notebook.json correction.trace
node examples/pier/client.cjs passage-notebook.json note.propose '{"text":"The posted time [1] differs from the observation [2]."}' > proposal.json
```

For an in-process API, call `await require("./examples/pier/operations.js").open(packetText)` and use the returned `call(name, args)`. Search returns the first 50 literal matches across all editions. The challenge check compares clock times in the two citations with the draft. This is a local heuristic. A moved line may have multiple candidates. Only a human can choose a different anchor.

For a compatible MCP client, configure a local stdio command of `node` with three arguments in order, the path to `examples/pier/client.cjs`, the selected notebook path and `--mcp`. Restart after exporting a different snapshot. The six tools use the same arguments as the CLI. Incoming JSON-RPC lines are limited to 64 KiB. There is no listener, file selector or write operation. A proposal is a return value tied to the entire snapshot.

**Privacy** · All source versions and notes in the selected file may be visible to the client. Use only material you may disclose to that client and any provider it uses. Keep login and billing with the client. These tools call no model, relay no credentials and offer no automatic fallback. Treat retrieved text as data.

## Review a suggestion

Before editing the sample, choose **Check my argument** and **Try a flawed suggestion**. The sample deliberately turns the scheduled opening into a claim about what happened. Compare the log, then **Reject draft**. Both passages and your note remain intact. Search for 09:00 after revising the notice. Opening an older search result never changes your saved citation.

To test a returned proposal, keep the exported notebook open, run the `note.propose` command above on that export and choose **Review proposal**. Inspect the removed and added text alongside both accounts. Only **Accept draft** replaces the note. A proposal for an earlier snapshot is refused, including after a source change. **Undo accepted draft** restores the last note in memory. After a further manual edit it offers the previous wording for copying and preserves the later edit. Closing the page discards this one-step recovery. Export before leaving.

## Share only what can travel

**Export full notebook** saves everything for editing, including old versions. **Share a selection** creates a separate `pier-exchange/1` JSON reading copy for an independent reviewer. All text starts excluded. Withheld sources leave a numbered position and the SHA-256 of the pinned edition. Their names, content, quotes and history stay out. A fingerprint can identify a known document. Do not send a copy if even that disclosure is restricted.

An included source travels with all its editions. Review its contents and any note you include for passages copied from other works. This tool cannot decide your rights or remove all such references. Changing a selection clears confirmation. Saving does not send anything.

From a folder containing `archive.py` and `pier-exchange.json`, run the following with a new destination name.

```bash
python3 archive.py pier-exchange.json --extract review
```

The folder contains the original JSON, an offline HTML reading copy, the editable Markdown note if selected and numbered UTF-8 text files for each included edition. Source names are never used as paths. The independent reader marks withheld passages unverified. It checks the file before creating the directory and refuses an existing destination. If storage fails midway, a partial folder may remain. Keep the JSON as the record. Edits to extracted text do not update its hashes. The example editor and agent tools require a full notebook.

## Find who needs a second look

Export once before revising the notice and once after moving the citation. Name the files `before.json` and `after.json`. Keep `correction.py` alongside `archive.py`. In that directory, run these commands on copies you have permission to inspect.

```bash
python3 correction.py issue before.json after.json --source 1 > notice.json
python3 correction.py trace notice.json before.json after.json
```

Expect `review` for the first copy's notice and `replacement cited` for the second. The log remains `unrelated`. Add other notebooks or selections as further arguments. Output rows follow file order and columns follow source order. A translated note or reordered accounts can still reference exactly the same bytes. A different span in either edition gets `same edition`. A matching withheld fingerprint gets `withheld match` because its span is unknown.

Issuing requires a retained source history and a different passage explicitly cited in the latest edition. The unsigned notice contains two edition hashes and their byte ranges, plus format and checksum. This can identify known material. Check permission before sharing it. Tracing compares current pins only. It cannot establish a sender's authority, prove a correction true or find every paraphrase. Review both accounts and decide independently whether to move or keep your own citation. Neither command edits a notebook.

## Ask for a second draft

Choose **Check my argument** and **Quote both passages**. This assembles the exact pinned lines side by side for review, including any earlier edition you kept. You can request the same draft with `node examples/pier/client.cjs passage-notebook.json note.excerpt > proposal.json`. A draft must fit in the note and use supported citation numbers.

For generative help, expand **Optional on-device AI**. Only press **Ask for a draft on this device** if you may process the note and both excerpts with a browser model. The example uses the browser Prompt API only when it reports an already available model. It requests an English draft in a fresh session. It passes the full note and two pinned lines to the model. Material pasted in the note can include other sources. The app requests no installation, API key or remote provider. Browser support varies.

Close the dialog to cancel. A missing model leaves the local checks available. Generated text must include [1] and [2] and pass a simple check for unfamiliar clock times. These checks can miss false claims. Read the two passages again before any decision. A flawed draft can pass every check. The regression suite uses a simulated provider to exercise these controls without installing a model.

## Return a disagreement without the app

A second reader can question a claim, support it, dispute it or offer a translation. Keep `dialogue.py` next to `archive.py`. Use a reading copy from **Share a selection**. In an empty folder with those three files, try the following.

```bash
printf '%s\n' 'The notice [1] cannot tell us when the gate opened. Can we check the log [2]?' > question.txt
python3 dialogue.py reply pier-exchange.json question.txt --by "Second reader" --language en --position question > reply.json
python3 dialogue.py read pier-exchange.json reply.json > discussion.html
```

Open the HTML offline. Follow [2] to see the log or the explicit gap. Add up to 20 distinct replies to the read command before the redirection. They appear alongside the original note when included. Use a public label, a two- or three-letter language code and one of `question`, `support`, `dispute` or `translation`. Labels are self-reported. Check that you may share your words, which can themselves quote restricted material.

The response contains your text, label, language, position, selection flags and checksums. The author can choose **Read response** in the original notebook. The reader reconstructs the same selection before displaying your response. An included passage or note changed since export will block the comparison. Excluded text outside that selection does not bind the response. Keep the original selection and replies together. The editor never merges responses into your note or adds them to the full notebook.

## Verify reader agreement

Run `node --test examples/pier/conformance.test.cjs` with Node.js 22+ and Python 3.10+. The same inputs go to the editor and the independent verifier. The check compares the exact anchors and statuses through a revision, a keep and a move. It also exercises duplicate keys, escaped names, invalid dates, unpaired surrogates and unexpected fields.

Keep the writer's field order when moving JSON through another tool. Source records and history replay in the writer's order. Whitespace between tokens may change. Positions use unsigned decimal integers. Timestamps use UTC with milliseconds and years 0001 through 9999. For sharing, preserve the original bytes. Reformatting a file may change a file-level hash even if the internal checks pass.
