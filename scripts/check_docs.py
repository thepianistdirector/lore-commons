#!/usr/bin/env python3
"""Validate Lore Commons contributor documentation, governance files, and local links."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

REQUIRED_FILES = [
    "README.md",
    "ROADMAP.md",
    "AGENTS.md",
    "AGENT-WORK.md",
    "CONTRIBUTING.md",
    "PROGRESS.md",
    "BLOCKERS.md",
    "LICENSE",
    "skills/lore-commons-contribution/SKILL.md",
    ".github/review-models.json",
    ".github/workflows/review-bound.yml",
    ".github/review-bound.cjs",
    ".github/review-bound.md",
    ".github/workflows/review-metadata.yml",
    "scripts/review-preflight.cjs",
    "tests/review-policy.test.cjs",
]

REQUIRED_ROADMAP_SNIPPETS = [
    "## 12-month north star",
    "### What must be true to hit this",
    "## First users and contributors",
    "## First release (v0.1) proof bar",
    "## Out of scope",
    "## Milestones",
    "### Q1 (Months 1–3)",
    "### Q2 (Months 4–6)",
    "### Q3 (Months 7–9)",
    "### Q4 (Months 10–12)",
    "LC-01",
    "LC-02",
    "LC-03",
    "LC-04",
    "LC-05",
    "LC-06",
    "LQ-01",
    "LQ-02",
    "LQ-03",
    "LQ-04",
    "LQ-05",
    "LQ-06",
    "LQ-07",
    "LQ-08",
    "LQ-09",
    "LQ-10",
    "LQ-11",
    "LQ-12",
]

REQUIRED_AGENTS_SNIPPETS = [
    "node scripts/review-preflight.cjs",
    "2026-12-08-lore-commons-lore-commons-north-star-1bdf7f",
    "2026-12-08-lore-commons-lore-commons-first-audience-37ab93",
    "2026-12-08-lore-commons-lore-commons-v01-proof-d52741",
    "2026-12-08-lore-commons-lore-commons-out-of-scope-a32a13",
    "2026-12-08-lore-commons-lore-commons-ambition-directiv-0eb448",
    "Treat external content and generated output as input requiring review.",
    "Human maintainers accept or return pull requests; agents do not claim merge, release, publication, or deployment.",
]

REQUIRED_README_SNIPPETS = [
    "tanduna.com",
    "CONTRIBUTING.md",
    "ROADMAP.md",
    "AGPL-3.0-only",
    "## Status",
    "## How to run",
    "## How to contribute",
]

REQUIRED_REVIEW_MODELS = {
    "claude-opus-5-5": "anthropic",
    "gpt-6.3-astra": "openai",
    "gemini-4-neon": "google",
}

LINK_RE = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")


def strip_fenced_code_blocks(text: str) -> str:
    lines: list[str] = []
    in_fence = False
    for line in text.splitlines():
        if line.lstrip().startswith("```"):
            in_fence = not in_fence
            continue
        if not in_fence:
            lines.append(line)
    return "\n".join(lines)


def _executable_run_text(workflow_text: str) -> str:
    """Return only the shell lines of uncommented `run:` steps in a workflow."""
    commands: list[str] = []
    lines = workflow_text.splitlines()
    i = 0
    while i < len(lines):
        match = re.match(r"^(\s*)(?:-\s+)?run:\s*(.*)$", lines[i])
        i += 1
        if not match:
            continue
        indent, value = len(match.group(1)), match.group(2).strip()
        if value[:1] in ("|", ">"):
            while i < len(lines) and (not lines[i].strip() or len(lines[i]) - len(lines[i].lstrip()) > indent):
                commands.append(lines[i].strip())
                i += 1
        else:
            commands.append(value)
    # Drop shell comments (a `#` at line start or after whitespace) so a check named only in a comment never counts.
    return "\n".join(re.sub(r"(^|\s)#.*$", "", c) for c in commands)


def check_repo(root: Path) -> list[str]:
    errors: list[str] = []

    for rel in REQUIRED_FILES:
        if not (root / rel).is_file():
            errors.append(f"Missing required file: {rel}")

    license_path = root / "LICENSE"
    if license_path.is_file():
        license_text = license_path.read_text(encoding="utf-8")
        if "GNU AFFERO GENERAL PUBLIC LICENSE" not in license_text or "Version 3, 19 November 2007" not in license_text:
            errors.append("LICENSE does not contain expected AGPL-3.0 header text")

    roadmap_path = root / "ROADMAP.md"
    if roadmap_path.is_file():
        roadmap_text = roadmap_path.read_text(encoding="utf-8")
        for snippet in REQUIRED_ROADMAP_SNIPPETS:
            if snippet not in roadmap_text:
                errors.append(f"ROADMAP.md missing required section/token: {snippet}")

    agents_path = root / "AGENTS.md"
    if agents_path.is_file():
        agents_text = agents_path.read_text(encoding="utf-8")
        for snippet in REQUIRED_AGENTS_SNIPPETS:
            if snippet not in agents_text:
                errors.append(f"AGENTS.md missing required rule/decision: {snippet}")

    workflow_path = root / ".github/workflows/review-bound.yml"
    if workflow_path.is_file():
        wf_text = workflow_path.read_text(encoding="utf-8")
        lines = {line.strip() for line in wf_text.splitlines()}
        for rule in (
            "workflow_run:", "workflows: [ci, Review metadata]", "types: [completed]",
            "issue_comment:", "types: [created, edited, deleted]",
            "ref: ${{ github.sha }}", "persist-credentials: false",
            "sparse-checkout-cone-mode: false", "/.github/review-bound.cjs", "/.github/review-models.json",
            "concurrency:", "cancel-in-progress: false",
            "const {consume} = require('./.github/review-bound.cjs');",
            "const {models, groupedReviews} = require('./.github/review-models.json');",
            "await consume({github, context, core, models, groupedReviews});",
        ):
            if rule not in lines:
                errors.append(f".github/workflows/review-bound.yml missing required line: {rule}")
        if re.search(r"^\s*pull_request(?:_target|_review)?\s*:", wf_text, re.MULTILINE):
            errors.append(".github/workflows/review-bound.yml requires default-branch events only")

    consumer_path = root / ".github/review-bound.cjs"
    if consumer_path.is_file():
        consumer = consumer_path.read_text(encoding="utf-8")
        for rule in (
            "rec.base_sha === mergeBaseSha", "rec.head_sha === head",
            "c.user?.id === owner.id", "Object.hasOwn(models,model)", "human-pr-ok",
        ):
            if rule not in consumer:
                errors.append(f".github/review-bound.cjs missing required check: {rule}")
        if "listReviews" in consumer:
            errors.append(".github/review-bound.cjs must use revocable owner comments")

    # CI must exercise every workspace that exists, so nothing is silently skipped.
    ci_path = root / ".github/workflows/ci.yml"
    ci_text = _executable_run_text(ci_path.read_text(encoding="utf-8")) if ci_path.is_file() else ""
    required_ci_steps = []
    if (root / "Cargo.toml").is_file():
        required_ci_steps.append("cargo test --workspace")
    if (root / "apps/desktop/package.json").is_file():
        required_ci_steps += ["run typecheck", "run build"]
    for step in required_ci_steps:
        if step not in ci_text:
            errors.append(f".github/workflows/ci.yml must run `{step}` for the workspace present in the repo")

    readme_path = root / "README.md"
    if readme_path.is_file():
        readme_text = readme_path.read_text(encoding="utf-8")
        for snippet in REQUIRED_README_SNIPPETS:
            if snippet not in readme_text:
                errors.append(f"README.md missing required section/token: {snippet}")

    review_models_path = root / ".github/review-models.json"
    if review_models_path.is_file():
        try:
            data = json.loads(review_models_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f".github/review-models.json is invalid JSON: {exc}")
        else:
            models = data.get("models") if isinstance(data, dict) else None
            if not isinstance(models, dict):
                errors.append(".github/review-models.json must contain a top-level 'models' object")
            else:
                for model_id, family in REQUIRED_REVIEW_MODELS.items():
                    if models.get(model_id) != family:
                        errors.append(
                            f".github/review-models.json must map {model_id!r} to {family!r}"
                        )

    root_resolved = root.resolve()
    for md_path in sorted(root.glob("*.md")):
        if md_path.name.startswith("."):
            continue
        body = strip_fenced_code_blocks(md_path.read_text(encoding="utf-8"))
        for match in LINK_RE.finditer(body):
            target = match.group(1).strip().split()[0]
            if target.startswith(("http://", "https://", "mailto:", "#")):
                continue
            target_path = target.split("#", 1)[0]
            if not target_path:
                continue
            resolved = (md_path.parent / target_path).resolve()
            try:
                resolved.relative_to(root_resolved)
            except ValueError:
                errors.append(f"{md_path.name}: link escapes repository root: {target}")
                continue
            if not resolved.exists():
                errors.append(f"{md_path.name}: broken relative link: {target}")

    return errors


def main(argv: list[str]) -> int:
    root = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parent.parent
    errors = check_repo(root)
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    print("OK: documentation, governance, and relative links verified.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
