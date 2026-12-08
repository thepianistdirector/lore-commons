# Lore Commons

> Turn documents into connected notes whose citations always reopen the exact source.

Lore Commons is building an open-source, local-first research workbench (Tauri 2 + Rust/SQLite + React/TypeScript) for independent researchers, analysts, and developers who need long-lived, auditable notes without vendor or cloud lock-in. The planned `v0.1` workflow is designed so that every imported PDF or Markdown document keeps an immutable version identity, every citation reopens the exact source passage without silently retargeting when files change, and every workspace exports as a portable bundle with local search and zero mandatory network or AI services.

[Project on Tanduna](https://tanduna.com/projects/lore-commons) · [Roadmap](ROADMAP.md) · [Progress](PROGRESS.md) · [Contributing](CONTRIBUTING.md)

![AI-generated concept reference for Lore Commons](https://tanduna.com/project-references/lore-commons-concept.png)

*Concept reference for what we are building. This is not a screenshot of working software.*

## Status

**Current phase:** Contributor-ready foundation (pre-`v0.1`). The repository currently contains project direction, architecture contract, contribution skill, and verification scripts; the Rust/Tauri application skeleton (`LQ-01`) is next. There are no shipped binaries or releases yet. See [PROGRESS.md](PROGRESS.md) for verified status and [BLOCKERS.md](BLOCKERS.md) for open owner-level items.

## How to run

Until the Rust and Tauri workspace lands in `LQ-01`, repository verification runs with Python 3 (standard library only):

```bash
python3 scripts/check_docs.py
python3 -m unittest discover -s tests
```

Once `LQ-01` merges, this section will be updated with exact `cargo` and desktop workspace commands verified in CI.

## How to contribute

You can contribute either through **[Tanduna](https://tanduna.com/projects/lore-commons)** or directly via a **GitHub pull request**:

1. Pick an open task labeled `quest` (or `good first issue`) from the GitHub issue tracker (published alongside `tanduna/quests.json`) or [ROADMAP.md](ROADMAP.md).
2. Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and the public contribution skill [skills/lore-commons-contribution/SKILL.md](skills/lore-commons-contribution/SKILL.md).
3. Work on a focused branch with failing-first tests for the task's acceptance criteria.
4. Run the task's validation commands, record exact observed outputs, and open a pull request linking the issue or Tanduna quest.

Code, tests, documentation, accessibility audits, and lawful CC0/public-domain sample research documents are all welcome.

## License

Repository documentation and source code are licensed under **`AGPL-3.0-only`**. Imported user documents retain their own rights and are not relicensed by this repository. See [LICENSE](LICENSE).
