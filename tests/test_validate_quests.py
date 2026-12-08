from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from scripts.validate_quests import validate_quests_file

REPO_ROOT = Path(__file__).resolve().parent.parent
QUESTS_PATH = REPO_ROOT / "tanduna" / "quests.json"


class ValidateQuestsTest(unittest.TestCase):
    def test_repo_quests_catalog_is_valid(self) -> None:
        errors = validate_quests_file(QUESTS_PATH)
        self.assertEqual(errors, [], "\n".join(errors))

    def test_detects_dependency_cycle(self) -> None:
        data = json.loads(QUESTS_PATH.read_text(encoding="utf-8"))
        data["quests"][0]["depends_on"] = [data["quests"][1]["id"]]
        data["quests"][1]["depends_on"] = [data["quests"][0]["id"]]
        with tempfile.TemporaryDirectory() as tmp:
            bad_path = Path(tmp) / "quests.json"
            bad_path.write_text(json.dumps(data), encoding="utf-8")
            errors = validate_quests_file(bad_path)
            self.assertTrue(
                any("Dependency cycle detected" in e for e in errors),
                f"Expected cycle error, got: {errors}",
            )

    def test_handles_non_string_depends_on_without_crashing(self) -> None:
        data = json.loads(QUESTS_PATH.read_text(encoding="utf-8"))
        data["quests"][0]["depends_on"] = [["LQ-02"]]
        with tempfile.TemporaryDirectory() as tmp:
            bad_path = Path(tmp) / "quests.json"
            bad_path.write_text(json.dumps(data), encoding="utf-8")
            errors = validate_quests_file(bad_path)
            self.assertTrue(
                any("'depends_on' must be a list of quest ids" in e for e in errors),
                f"Expected malformed depends_on error, got: {errors}",
            )


    def _errors_for(self, mutate) -> list[str]:
        data = json.loads(QUESTS_PATH.read_text(encoding="utf-8"))
        mutate(data)
        with tempfile.TemporaryDirectory() as tmp:
            bad_path = Path(tmp) / "quests.json"
            bad_path.write_text(json.dumps(data), encoding="utf-8")
            return validate_quests_file(bad_path)

    def test_detects_missing_roadmap_quest(self) -> None:
        errors = self._errors_for(
            lambda d: d.__setitem__("quests", [q for q in d["quests"] if q["id"] != "LQ-12"])
        )
        self.assertTrue(
            any("missing roadmap quest LQ-12" in e for e in errors),
            f"Expected missing roadmap quest error, got: {errors}",
        )

    def test_cargo_manifest_scope_requires_lockfile(self) -> None:
        def drop_lock(d: dict) -> None:
            q = next(q for q in d["quests"] if q["id"] == "LQ-01")
            q["scope_paths"] = [p for p in q["scope_paths"] if p != "Cargo.lock"]

        errors = self._errors_for(drop_lock)
        self.assertTrue(
            any("quest LQ-01" in e and "Cargo.lock" in e for e in errors),
            f"Expected Cargo.lock scope error, got: {errors}",
        )


if __name__ == "__main__":
    unittest.main()
