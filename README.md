# Lore Commons

**Where did that claim come from?** If you write reports, investigate stories or check someone else's research, you need the exact passage you read, even after the file changes. Lore Commons is building a local notebook for that job.

[Try two sources](#quickstart) · [First contribution](#how-to-contribute) · [Roadmap](ROADMAP.md) · [Live quests on Tanduna](https://tanduna.com/projects/lore-commons/quests)

## Quickstart

**Did Alder Pier open at nine?** Try this reading exercise here, without installing anything.

1. Open the [visitor notice](docs/pier/notice.md#east-gate). It promises 09:00. Could you publish “The gate opened at nine”?
2. Check the [steward log](docs/pier/log.md#east-gate). The same gate was still locked at 09:12.
3. Keep both citations. Write a note you could defend to an editor.

> The [posted opening time was 09:00](docs/pier/notice.md#east-gate). The [steward found the gate locked at 09:12](docs/pier/log.md#east-gate). The exact opening time is unknown.

[Change the notice and check your note](docs/pier/README.md). A link can still open after the sentence behind it has changed.

## Status

The repository starts with Rust identity, digest, anchor and layout tests and a React frontend with Tauri 2 configuration. The example above uses ordinary Markdown links. There is no packaged desktop release, PDF workflow, integrated search or portable `.lorebundle` yet. See [verified progress](PROGRESS.md) and [open blockers](BLOCKERS.md).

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

Start with [workspace recovery, LQ-02](https://github.com/thepianistdirector/lore-commons/issues/5). Check for an active writer first. A useful small test puts a staged file under one writer's lock and proves a second opener leaves it alone. Prefer documentation? Follow the pier exercise and flag the first step where you cannot identify the cited version.

Read [the contribution guide](CONTRIBUTING.md) and [the ordered briefs](docs/quests.md) before picking a task. Check the live claim and prerequisites even if the board says Ready.

## License

[AGPL-3.0-only](LICENSE) covers repository code and documentation. Imported work retains its own rights. Only share material you have permission to redistribute.
