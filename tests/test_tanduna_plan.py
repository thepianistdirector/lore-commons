# SPDX-License-Identifier: AGPL-3.0-only
"""Checks for the Tanduna planning files: roadmap.json, quarter-plan.json and images.json."""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TANDUNA = ROOT / "tanduna"
IMAGES_DIR = ROOT / "docs" / "assets" / "tanduna"
MAX_IMAGE_BYTES = 3 * 1024 * 1024
HORIZON_LABELS = ["5 years", "3 years", "12 months"]
QUARTER_LABELS = [
    "Q1 · Dec 2026–Feb 2027",
    "Q2 · Mar–May 2027",
    "Q3 · Jun–Aug 2027",
    "Q4 · Sep–Nov 2027",
]
QUARTER_STATUSES = ["now", "next", "later", "later"]
WAVE_DATES = [
    ("2026-12-08", "2026-12-21"),
    ("2026-12-22", "2027-01-04"),
    ("2027-01-05", "2027-01-18"),
    ("2027-01-19", "2027-02-01"),
    ("2027-02-02", "2027-02-15"),
    ("2027-02-16", "2027-03-01"),
]
TASK_ID = re.compile(r"^tsk_[0-9a-f]{32}$")


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def check_goals(test: unittest.TestCase, where: str, goals) -> None:
    test.assertIsInstance(goals, list, where)
    test.assertTrue(1 <= len(goals) <= 8, f"{where}: 1 to 8 goals")
    for goal in goals:
        test.assertIsInstance(goal, str, where)
        test.assertTrue(goal.strip(), f"{where}: empty goal")
        test.assertLessEqual(len(goal), 240, f"{where}: goal over 240 characters: {goal}")


class RoadmapJsonTest(unittest.TestCase):
    def setUp(self) -> None:
        self.data = load(TANDUNA / "roadmap.json")

    def test_exact_top_level_shape(self) -> None:
        self.assertEqual(list(self.data.keys()), ["vision", "horizons", "quarters"])
        self.assertIsInstance(self.data["vision"], str)
        self.assertTrue(self.data["vision"].strip())
        self.assertLessEqual(len(self.data["vision"]), 1200)

    def test_horizons(self) -> None:
        horizons = self.data["horizons"]
        self.assertEqual([h["label"] for h in horizons], HORIZON_LABELS)
        for h in horizons:
            self.assertEqual(list(h.keys()), ["label", "summary", "goals"])
            self.assertTrue(h["summary"].strip())
            self.assertLessEqual(len(h["summary"]), 800, h["label"])
            check_goals(self, h["label"], h["goals"])

    def test_quarters(self) -> None:
        quarters = self.data["quarters"]
        self.assertEqual([q["label"] for q in quarters], QUARTER_LABELS)
        self.assertEqual([q["status"] for q in quarters], QUARTER_STATUSES)
        for q in quarters:
            self.assertEqual(list(q.keys()), ["label", "status", "theme", "summary", "goals"])
            self.assertTrue(q["theme"].strip())
            self.assertLessEqual(len(q["theme"]), 120, q["label"])
            self.assertTrue(q["summary"].strip())
            self.assertLessEqual(len(q["summary"]), 800, q["label"])
            check_goals(self, q["label"], q["goals"])


class QuarterPlanTest(unittest.TestCase):
    def setUp(self) -> None:
        self.plan = load(TANDUNA / "quarter-plan.json")
        self.catalog = load(TANDUNA / "quests.json")
        self.quarter_ids = [q["id"] for q in self.catalog["quests"] if q["id"].startswith("Q1-")]

    def test_six_dated_waves(self) -> None:
        waves = self.plan["waves"]
        self.assertEqual(len(waves), 6)
        for n, (wave, (start, end)) in enumerate(zip(waves, WAVE_DATES), start=1):
            self.assertEqual(wave["id"], f"W{n}")
            self.assertTrue(wave["name"].startswith(f"Wave {n} · "), wave["name"])
            self.assertLessEqual(len(wave["name"]), 80, wave["name"])
            self.assertEqual((wave["start"], wave["end"]), (start, end))
            self.assertTrue(8 <= len(wave["quests"]) <= 12, f"{wave['id']} has {len(wave['quests'])} quests")

    def test_every_catalog_quest_is_placed_once_with_a_task_id(self) -> None:
        placed = [q["quest"] for w in self.plan["waves"] for q in w["quests"]]
        self.assertEqual(sorted(placed), sorted(self.quarter_ids))
        self.assertEqual(len(placed), len(set(placed)))
        self.assertTrue(50 <= len(placed) <= 70)
        plans = {p["id"] for p in self.plan["published_plans"]}
        task_ids = []
        for wave in self.plan["waves"]:
            for q in wave["quests"]:
                self.assertRegex(q["task_id"], TASK_ID)
                self.assertIn(q["published_plan"], plans)
                task_ids.append(q["task_id"])
        self.assertEqual(len(task_ids), len(set(task_ids)))

    def test_catalog_wave_matches_plan(self) -> None:
        by_id = {q["id"]: q for q in self.catalog["quests"]}
        for wave in self.plan["waves"]:
            for q in wave["quests"]:
                self.assertEqual(by_id[q["quest"]]["wave"], wave["id"], q["quest"])
        catalog_waves = self.catalog["first_quarter"]["waves"]
        self.assertEqual(
            [(w["id"], w["quests"]) for w in catalog_waves],
            [(w["id"], [q["quest"] for q in w["quests"]]) for w in self.plan["waves"]],
        )

    def test_dependencies_point_backwards_in_time(self) -> None:
        order = {q["quest"]: n for n, w in enumerate(self.plan["waves"]) for q in w["quests"]}
        deps = {q["id"]: q["depends_on"] for q in self.catalog["quests"]}
        # Pending edits replace a published quest's dependencies once applied, so check those too.
        for edit in self.plan["pending_edits"]:
            if "depends_on" in edit["changes"]:
                deps[edit["quest"]] = edit["changes"]["depends_on"]
        for qid, wave_index in order.items():
            for dep in deps[qid]:
                self.assertIn(dep, deps, f"{qid} depends on unknown {dep}")
                if dep in order:
                    self.assertLessEqual(order[dep], wave_index, f"{qid} depends on later {dep}")

    def test_pending_edits_name_known_quests(self) -> None:
        known = set(self.quarter_ids)
        by_task = {q["quest"]: q["task_id"] for w in self.plan["waves"] for q in w["quests"]}
        for edit in self.plan["pending_edits"]:
            self.assertIn(edit["quest"], known)
            self.assertEqual(edit["task_id"], by_task[edit["quest"]])
            self.assertTrue(edit["changes"])
            paths = edit["changes"].get("scope_paths", [])
            if any(p.endswith("Cargo.toml") for p in paths):
                self.assertIn("Cargo.lock", paths, f"{edit['quest']}: a Cargo.toml edit must also allow Cargo.lock")


class ImagesJsonTest(unittest.TestCase):
    def test_images_listed_exist_and_fit(self) -> None:
        images = load(IMAGES_DIR / "images.json")
        self.assertGreaterEqual(len(images), 1)
        self.assertIs(images[0].get("cover"), True)
        self.assertEqual(sum(1 for i in images if i.get("cover")), 1)
        for image in images:
            self.assertEqual(set(image) - {"cover"}, {"file", "altText"})
            path = IMAGES_DIR / image["file"]
            self.assertTrue(path.is_file(), image["file"])
            self.assertIn(path.suffix.lower(), {".png", ".jpg", ".jpeg", ".webp"})
            self.assertLessEqual(path.stat().st_size, MAX_IMAGE_BYTES, image["file"])
            self.assertTrue(image["altText"].strip())


if __name__ == "__main__":
    unittest.main()
