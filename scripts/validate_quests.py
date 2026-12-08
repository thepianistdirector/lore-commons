#!/usr/bin/env python3
"""Validate tanduna/quests.json structure, required fields, and dependency DAG."""

from __future__ import annotations

import json
import sys
from pathlib import Path

VALID_DIFFICULTIES = {"easy", "medium", "hard"}
VALID_MILESTONES = {"Q1", "Q2", "Q3", "Q4"}
VALID_STATUSES = {"open", "in_progress", "done"}

# The roadmap's launch quests; the catalog may grow but must keep all of these.
ROADMAP_QUEST_IDS = [f"LQ-{n:02d}" for n in range(1, 13)]

REQUIRED_STRING_FIELDS = [
    "id",
    "milestone",
    "title",
    "objective",
    "test_command",
    "expected_deliverable",
    "difficulty",
    "status",
]


def validate_quests_file(path: Path) -> list[str]:
    errors: list[str] = []
    if not path.is_file():
        return [f"Missing quest catalog: {path}"]

    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"Invalid JSON in {path}: {exc}"]

    if not isinstance(data, dict):
        return ["Top-level JSON value must be an object"]

    if data.get("project") != "lore-commons":
        errors.append("Top-level 'project' must be 'lore-commons'")
    if data.get("license") != "AGPL-3.0-only":
        errors.append("Top-level 'license' must be 'AGPL-3.0-only'")

    quests = data.get("quests")
    if not isinstance(quests, list):
        return errors + ["Top-level 'quests' must be a list"]

    if len(quests) < 6:
        errors.append(f"Expected at least 6 quests, found {len(quests)}")

    by_id: dict[str, dict] = {}
    good_first_count = 0

    for idx, q in enumerate(quests):
        prefix = f"quests[{idx}]"
        if not isinstance(q, dict):
            errors.append(f"{prefix}: quest entry must be an object")
            continue

        qid = q.get("id")
        if isinstance(qid, str) and qid:
            prefix = f"quest {qid}"
            if qid in by_id:
                errors.append(f"{prefix}: duplicate quest id")
            else:
                by_id[qid] = q

        for field in REQUIRED_STRING_FIELDS:
            val = q.get(field)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"{prefix}: missing or empty string field '{field}'")

        if q.get("difficulty") not in VALID_DIFFICULTIES:
            errors.append(f"{prefix}: invalid difficulty {q.get('difficulty')!r}")
        if q.get("milestone") not in VALID_MILESTONES:
            errors.append(f"{prefix}: invalid milestone {q.get('milestone')!r}")
        if q.get("status") not in VALID_STATUSES:
            errors.append(f"{prefix}: invalid status {q.get('status')!r}")

        criteria = q.get("acceptance_criteria")
        if not isinstance(criteria, list) or len(criteria) < 2 or not all(
            isinstance(c, str) and c.strip() for c in criteria
        ):
            errors.append(f"{prefix}: 'acceptance_criteria' must list at least 2 non-empty strings")

        scope_paths = q.get("scope_paths")
        if not isinstance(scope_paths, list) or len(scope_paths) < 1 or not all(
            isinstance(p, str) and p.strip() for p in scope_paths
        ):
            errors.append(f"{prefix}: 'scope_paths' must list at least 1 non-empty path")
        elif any(p.endswith("Cargo.toml") for p in scope_paths) and "Cargo.lock" not in scope_paths:
            errors.append(f"{prefix}: scope_paths edit a Cargo.toml, so they must also list Cargo.lock")

        labels = q.get("labels")
        if not isinstance(labels, list) or "quest" not in labels:
            errors.append(f"{prefix}: 'labels' must be a list containing 'quest'")
        elif "good first issue" in labels:
            good_first_count += 1

        deps = q.get("depends_on")
        if not isinstance(deps, list) or not all(isinstance(d, str) and d.strip() for d in deps):
            errors.append(f"{prefix}: 'depends_on' must be a list of quest ids")

    for rid in ROADMAP_QUEST_IDS:
        if rid not in by_id:
            errors.append(f"Catalog is missing roadmap quest {rid}")

    if good_first_count < 1:
        errors.append("At least one quest must include the 'good first issue' label")

    # Validate dependency references and acyclicity
    for qid, q in by_id.items():
        deps = q.get("depends_on")
        if not isinstance(deps, list) or not all(isinstance(d, str) and d.strip() for d in deps):
            continue
        for dep in deps:
            if dep == qid:
                errors.append(f"quest {qid}: cannot depend on itself")
            elif dep not in by_id:
                errors.append(f"quest {qid}: unknown dependency {dep!r}")

    state: dict[str, int] = {}  # 0=unvisited, 1=visiting, 2=done

    def has_cycle(node: str) -> bool:
        st = state.get(node, 0)
        if st == 1:
            return True
        if st == 2:
            return False
        state[node] = 1
        deps = by_id[node].get("depends_on") or []
        if isinstance(deps, list):
            for dep in deps:
                if isinstance(dep, str) and dep in by_id and has_cycle(dep):
                    return True
        state[node] = 2
        return False

    for qid in by_id:
        if state.get(qid, 0) == 0 and has_cycle(qid):
            errors.append(f"Dependency cycle detected involving quest {qid}")

    return errors


def main(argv: list[str]) -> int:
    repo_root = Path(__file__).resolve().parent.parent
    target = Path(argv[1]) if len(argv) > 1 else repo_root / "tanduna" / "quests.json"
    errors = validate_quests_file(target)
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    print(f"OK: quest catalog verified ({target.name}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
