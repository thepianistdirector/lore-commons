# Lore Commons

![Lore Commons: a note card tied by a thread to one highlighted line in a sealed document](docs/assets/tanduna/cover.png)

> Prove where every claim in your notes came from.

**Lore Commons is being built so you can prove where every claim in your notes came from.** You will keep your documents and notes in a folder on your own computer. When you quote or cite a document, the citation stays tied to the exact words, in the exact copy of the file you read. One click reopens that passage with the text around it, even years later and with no internet connection. If a document later changes or disappears, Lore Commons tells you plainly instead of quietly pointing somewhere else. None of this works yet: see Status below.

Lore Commons is free, open-source software (`AGPL-3.0-only`) for journalists, researchers, lawyers, analysts and students whose work has to survive fact-checking. It is designed to run on your own computer and never need an account, a cloud service or an AI model.

[Project on Tanduna](https://tanduna.com/projects/lore-commons) · [Roadmap](ROADMAP.md) · [Progress](PROGRESS.md) · [Contributing](CONTRIBUTING.md)

## Status

**Today:** the foundation only. There is a tested engine skeleton (`crates/lore-core`, `crates/lore-store`) and a desktop frontend skeleton (`apps/desktop`, React + TypeScript + Vite with Tauri 2 configuration; the native app host arrives with quest `Q1-34`). You cannot yet import a document, cite it or write a note. There are no releases. See [PROGRESS.md](PROGRESS.md) for verified status and [BLOCKERS.md](BLOCKERS.md) for open owner-level items.

**Next 3 months:** the first release, planned as 40 small quests in 8 waves:

- **Weeks 1-2: A workspace that survives a crash.** A researcher's workspace folder can be created, closed and reopened, and its database and stored files stay intact even if the app is killed mid-write.
- **Weeks 3-4: Markdown sources come in exactly as written.** Importing a Markdown file keeps its exact bytes as a fingerprinted version, records its headings with exact positions, and reports clearly when a file cannot be read.
- **Weeks 5-6: PDFs come in with honest warnings.** Text PDFs keep their page-by-page text, and encrypted, scanned or broken PDFs say exactly what could not be read instead of pretending.
- **Weeks 7-8: A citation always points at one exact passage.** A citation is pinned to one exact passage in one exact version of a source, reopens it with its neighbouring text, and says precisely why when it cannot.
- **Week 9: Notes link to evidence and to each other.** Notes keep the same identity through edits and renames, their citations and links are saved explicitly, and backlinks can always be rebuilt from the notes.
- **Week 10: Find anything, offline.** One local search box finds passages in sources and notes, labels which is which, and never shows text that has since changed.
- **Week 11: A workspace you can hand to someone.** A whole workspace exports to one checkable bundle file that reopens safely elsewhere, and a health report shows which citations still hold.
- **Weeks 12-13: The desktop app does the whole loop.** A researcher can do the full loop in the desktop app with the keyboard alone: open a workspace, import, read, cite, write, search, check and export.

**Later:** a command-line checker and side-by-side version comparison (months 4-6), an evidence map (months 7-9) and version 1.0 with a published file format (months 10-12). In 3 years, newsrooms and research teams check every citation before publishing; in 5 years, any published claim can carry its evidence. The full plan is in [ROADMAP.md](ROADMAP.md).

<p>
  <img src="docs/assets/tanduna/workbench.png" alt="Illustration of the planned desktop app: a document library, a page with one highlighted passage, and a note with a citation" width="49%">
  <img src="docs/assets/tanduna/citation-trace.png" alt="Illustration of a note card tied to one exact line in one of three versions of a document" width="49%">
</p>

*Illustrations of what we are building, not screenshots of working software. See [docs/assets/tanduna/IMAGES.md](docs/assets/tanduna/IMAGES.md).*

## How to run

Requirements: a stable Rust toolchain, Node.js 22, pnpm (version pinned in `apps/desktop/package.json`), and Python 3. These are the commands GitHub Actions CI runs on `ubuntu-latest`:

```bash
# Rust workspace (lore-core, lore-store)
cargo test --workspace --locked

# Desktop frontend shell
pnpm --dir apps/desktop install --frozen-lockfile
pnpm --dir apps/desktop run typecheck
pnpm --dir apps/desktop run build

# Repository docs, governance, and quest catalog checks
python3 scripts/validate_quests.py
python3 scripts/check_docs.py
python3 -m unittest discover -s tests
```

## How to contribute

Pick a quest from the first-quarter plan on **[Tanduna](https://tanduna.com/projects/lore-commons)** (`Q1-01` to `Q1-40`, published in waves) or from the catalog in [`tanduna/quests.json`](tanduna/quests.json). Each quest says why it matters, what to build, how to check it, which files it may touch and which quests must be merged first. The earlier roadmap quests `LQ-02`..`LQ-12` remain as overviews; claim the smaller `Q1-` quests instead.

1. Start with a quest whose dependencies are merged. `Q1-01`, `Q1-05`, `Q1-06`, `Q1-08`, `Q1-16` and `Q1-22` have no open prerequisites; `Q1-05` and `Q1-22` are good first quests.
2. Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and the public contribution skill [skills/lore-commons-contribution/SKILL.md](skills/lore-commons-contribution/SKILL.md).
3. Work on a focused branch with failing-first tests for the quest's acceptance criteria.
4. Run the quest's required commands, record the exact outputs, and open a pull request whose body names the quest (for example `Quest: Q1-01`).

Code, tests, documentation, accessibility audits, and original CC0 sample research material are all welcome.

## License

Repository documentation and source code are licensed under **`AGPL-3.0-only`**. Imported user documents retain their own rights and are not relicensed by this repository. See [LICENSE](LICENSE).
