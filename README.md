# Lore Commons

> Turn documents into connected notes whose citations verify like code and always reopen the exact source.

Lore Commons is building the open-source, local-first research workbench (`AGPL-3.0-only`, Tauri 2 + Rust/SQLite + React/TypeScript) designed to end epistemic rot for independent researchers, investigative journalists, legal/technical analysts, and developers: every imported PDF or Markdown document is planned to keep an immutable SHA-256 version identity, every citation binds to an exact source passage that reopens in one click without silently retargeting when files change, and every workspace travels as a portable `.lorebundle` dossier auditable offline via `lore verify` with zero mandatory cloud accounts, telemetry, or AI services.

[Project on Tanduna](https://tanduna.com/projects/lore-commons) · [12-Month Roadmap](ROADMAP.md) · [Progress](PROGRESS.md) · [Contributing](CONTRIBUTING.md)

![AI-generated concept reference for Lore Commons](https://tanduna.com/project-references/lore-commons-concept.png)

*Concept reference for what we are building. This is not a screenshot of working software.*

## Status

**Current phase:** Contributor-ready foundation (pre-`v0.1`, Q1). The repository currently contains the 12-month roadmap, owner-approved architecture contract, contribution skill, and verification scripts; the Rust/Tauri application skeleton (`LQ-01`) is next. There are no shipped binaries or releases yet. See [PROGRESS.md](PROGRESS.md) for verified status and [BLOCKERS.md](BLOCKERS.md) for open owner-level items.

## How to run

Until the Rust and Tauri workspace lands in `LQ-01`, repository verification runs with Python 3 (standard library only):

```bash
python3 scripts/check_docs.py
python3 -m unittest discover -s tests
```

Once `LQ-01` merges, this section will be updated with exact `cargo` and desktop workspace commands verified in CI.

## How to contribute

You can contribute either through **[Tanduna](https://tanduna.com/projects/lore-commons)** or directly via a **GitHub pull request**:

1. Pick an open task labeled `quest` (or `good first issue`) from the GitHub issue tracker (published alongside `tanduna/quests.json`) or the [12-Month Roadmap](ROADMAP.md).
2. Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and the public contribution skill [skills/lore-commons-contribution/SKILL.md](skills/lore-commons-contribution/SKILL.md).
3. Work on a focused branch with failing-first tests for the task's acceptance criteria.
4. Run the task's validation commands, record exact observed outputs, and open a pull request linking the issue or Tanduna quest.

Code, tests, documentation, accessibility audits, and lawful CC0/public-domain sample research dossiers are all welcome.

## License

Repository documentation and source code are licensed under **`AGPL-3.0-only`**. Imported user documents retain their own rights and are not relicensed by this repository. See [LICENSE](LICENSE).
