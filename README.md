# Lore Commons

> Turn documents into connected notes whose citations verify like code and always reopen the exact source.

Lore Commons is building an open-source, local-first research workbench (`AGPL-3.0-only`, Tauri 2 + Rust/SQLite + React/TypeScript) designed to end epistemic rot for independent researchers, investigative journalists, legal/technical analysts, and developers. In the planned `v0.1` and 12-month workflow, every imported PDF or Markdown document will keep an immutable SHA-256 version identity, every citation will bind to an exact source passage and reopen in one click without silently retargeting when files change, and every workspace will export as a portable `.lorebundle` dossier auditable offline via `lore verify` with zero mandatory cloud accounts, telemetry, or AI services.

[Project on Tanduna](https://tanduna.com/projects/lore-commons) · [12-Month Roadmap](ROADMAP.md) · [Progress](PROGRESS.md) · [Contributing](CONTRIBUTING.md)

![AI-generated concept reference for Lore Commons](https://tanduna.com/project-references/lore-commons-concept.png)

*Concept reference for what we are building. This is not a screenshot of working software.*

## Status

**Current phase:** Q1 foundation (pre-`v0.1`). The repository holds the 12-month roadmap, the quest catalog ([`tanduna/quests.json`](tanduna/quests.json)), the contribution skill, and the `LQ-01` build skeleton: a Rust workspace (`crates/lore-core` domain identity types, `crates/lore-store` workspace layout) and a React + TypeScript + Vite shell with Tauri 2 configuration in `apps/desktop`. The Tauri Rust host, storage, importers, citations, search, and bundles are not built yet; they land in `LQ-02` through `LQ-10`. There are no shipped binaries or releases. See [PROGRESS.md](PROGRESS.md) for verified status and [BLOCKERS.md](BLOCKERS.md) for open owner-level items.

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

Claim a quest on **[Tanduna](https://tanduna.com/projects/lore-commons)**, where `LQ-02`..`LQ-12` are published as one dependency-ordered plan, or through the matching GitHub issue labeled `quest`. Either way the work lands as a **GitHub pull request**.

1. Pick an open quest from the catalog in [`tanduna/quests.json`](tanduna/quests.json) (each has acceptance criteria, scope paths, a test command, and dependencies), from GitHub issues labeled `quest`, or from the [12-Month Roadmap](ROADMAP.md). Start with quests whose dependencies are merged; `LQ-02` is the next open quest.
2. Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and the public contribution skill [skills/lore-commons-contribution/SKILL.md](skills/lore-commons-contribution/SKILL.md).
3. Work on a focused branch with failing-first tests for the task's acceptance criteria.
4. Run the task's validation commands, record exact observed outputs, and open a pull request linking the GitHub `quest` issue.

Code, tests, documentation, accessibility audits, and lawful CC0/public-domain sample research dossiers are all welcome.

## License

Repository documentation and source code are licensed under **`AGPL-3.0-only`**. Imported user documents retain their own rights and are not relicensed by this repository. See [LICENSE](LICENSE).
