# Lore Commons

**Where did that claim come from?** If you write reports, investigate stories or check someone else's research, you need the exact passage you read, even after the file changes. Lore Commons is building a local notebook for that job. Its long-term test is whether another archive can still check your work and trace a correction after this app disappears.

[Try two sources](#quickstart) · [First contribution](#how-to-contribute) · [Six demonstrations](docs/waves.md) · [Roadmap](ROADMAP.md) · [Live quests on Tanduna](https://tanduna.com/projects/lore-commons/quests)

## Quickstart

**Did Alder Pier open at nine?** Try this reading exercise here, without installing anything.

1. Open the [visitor notice](docs/pier/notice.md#east-gate). It promises 09:00. Could you publish “The gate opened at nine”?
2. Check the [steward log](docs/pier/log.md#east-gate). The same gate was still locked at 09:12.
3. Keep both citations. Write a note you could defend to an editor.

> The [posted opening time was 09:00](docs/pier/notice.md#east-gate). The [steward found the gate locked at 09:12](docs/pier/log.md#east-gate). The exact opening time is unknown.

### Break and repair the citation

The [interactive example](https://github.com/thepianistdirector/lore-commons/blob/12de9b9ba9a96347afa96d2b45019890cb0788a9/examples/pier/README.md) is available in [draft #31](https://github.com/thepianistdirector/lore-commons/pull/31), which includes the earlier reader drafts. To try it separately, use Git and Python 3.10+ in a new folder.

```bash
(
  set -e
  reader=12de9b9ba9a96347afa96d2b45019890cb0788a9
  mkdir lore-reader
  cd lore-reader
  git init -q
  git remote add origin https://github.com/thepianistdirector/lore-commons.git
  git fetch --no-tags --depth=1 origin "$reader"
  git checkout --detach "$reader"
  test "$(git rev-parse HEAD)" = "$reader"
  python3 -m http.server 4162 --bind 127.0.0.1 --directory examples/pier
)
```

Paste the whole block, including the parentheses. It runs in a subshell. If the exact commit is unavailable, stop here and use the two Markdown passages above. Otherwise, open [the reader](http://127.0.0.1:4162/). The [test record](PROGRESS.md#draft-evidence) identifies the checked revision. Stop the server with Ctrl+C when finished.

1. Click **[2] Steward log**. Check the highlighted line. Choose **Check my argument**, **Try a flawed suggestion**, then **Reject draft**. A schedule cannot establish what happened.
2. Open **[1] Visitor notice**. **Revise source**, change 09:00 to 09:30 and **Save revision**. Compare **Broken in latest** with the earlier passage. Keep it or select line 7 and **Cite line 7**. Update the note yourself. Keep 09:12 visible.
3. **Export full notebook** before closing. For a second reader, **Share a selection** lets you withhold a source. Review the note for copied material. The [independent reader](https://github.com/thepianistdirector/lore-commons/blob/12de9b9ba9a96347afa96d2b45019890cb0788a9/examples/pier/archive.py) checks either file offline.

After stopping the server, enter the checkout with `cd lore-reader`. With the full export saved as `passage-notebook.json` in that folder, run `python3 examples/pier/archive.py passage-notebook.json --html > reading-copy.html`. Open the HTML with scripts disabled and follow both references. No MCP client, account or AI model is needed.

Prefer a shell? [Change the notice and check your note](docs/pier/README.md). A link can still open after the sentence behind it has changed.

**Planned upgrade check.** Reopen an older pier dossier after the notice changes. Compare desktop and CLI findings before and after a manual repair. Keep the original notice and the steward’s conflicting account.

## Status

The repository starts with Rust identity, digest, anchor and layout tests and a React frontend with Tauri 2 configuration. The interactive draft holds two UTF-8 texts in memory until export. Its search and JSON format belong to the exercise. There is no packaged desktop release, PDF workflow, integrated search or portable `.lorebundle` yet. See [verified progress](PROGRESS.md) and [open blockers](BLOCKERS.md).

![Illustration of the planned link from one note to one passage in a particular edition](docs/assets/tanduna/citation-trace.png)

*Design illustration. The [image notes](docs/assets/tanduna/IMAGES.md) describe its origin.*

## How to run

From the repository root, use stable Rust, Python 3.12, Node.js 22 and pnpm 12.15.0. Dependency installation needs a connection on a fresh machine.

```bash
cargo test --workspace --locked
pnpm --dir apps/desktop install --frozen-lockfile
pnpm --dir apps/desktop run typecheck
pnpm --dir apps/desktop run build
python3 scripts/validate_quests.py
python3 scripts/check_docs.py
python3 -m unittest discover -s tests
```

To inspect the frontend, run `pnpm --dir apps/desktop run dev` and open the local address printed by Vite. Stop it with Ctrl+C.

## How to contribute

Add a failing case to the [cross-reader tests](https://github.com/thepianistdirector/lore-commons/blob/12de9b9ba9a96347afa96d2b45019890cb0788a9/examples/pier/conformance.test.cjs) for a line that changes between editions. Run `node --test examples/pier/*.test.cjs` with Node.js 22+ and Python 3.10+. Compare the exact byte range in both readers.

For Rust, try reviewing [the workspace recovery draft](https://github.com/thepianistdirector/lore-commons/pull/21) for [LQ-02](https://github.com/thepianistdirector/lore-commons/issues/5). Run `cargo test -p lore-store workspace_open` on that branch. Check what happens with a staged file under one writer’s lock. Can a second opener disturb it? Prefer documentation? Follow the pier exercise and flag the first step where you cannot identify the cited version.

Read [the contribution guide](CONTRIBUTING.md) and [the ordered briefs](docs/quests.md) before picking a task. Check the live claim and prerequisites even if the board says Ready.

## License

[AGPL-3.0-only](LICENSE) covers repository code and documentation. Imported work retains its own rights. Only share material you have permission to redistribute.
