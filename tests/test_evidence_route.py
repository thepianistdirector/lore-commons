# SPDX-License-Identifier: AGPL-3.0-only
"""Check the reader's example and the dependency order of the active briefs."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class EvidenceRoute(unittest.TestCase):
    def test_each_passage_opens_at_the_named_section(self):
        readme = (ROOT / "README.md").read_text()
        for name, quote in (("notice", "opens at 09:00"), ("log", "locked at 09:12")):
            link = f"docs/pier/{name}.md#east-gate"
            self.assertIn(f"]({link})", readme)
            document = (ROOT / link.split("#")[0]).read_text()
            self.assertEqual(document.count("## East gate"), 1)
            self.assertIn(quote, document.split("## East gate\n")[1].split("## ")[0])

    def test_briefs_are_unique_and_readable_in_order(self):
        route = (ROOT / "docs/quests.md").read_text()
        seen = set()
        for block in route.split("\n### ")[1:]:
            key, task = re.match(r"\[(.*?)\].*/quests/(tsk_[a-f0-9]{32})\)", block).groups()
            self.assertNotIn(key, seen)
            self.assertEqual(route.count(task), 1)
            deps = re.findall(r"(?:LQ|Q1)-\d+", block.split("**After** ")[1].splitlines()[0])
            self.assertTrue(set(deps) <= seen | {"LQ-01"}, key)
            for field in ("First check", "Exclude", "Scope", "Acceptance", "bash"):
                self.assertIn(field, block)
            seen.add(key)
        expected = {f"LQ-{i:02}" for i in range(2, 13)}
        self.assertEqual(seen, expected | {"Q1-51"} | {f"Q1-{i}" for i in range(58, 82)})

class Milestones(unittest.TestCase):
    def test_quarterly_checks_match_the_public_plan_candidate(self):
        import json
        plan = json.loads((ROOT / "tanduna/roadmap.json").read_text())
        roadmap = (ROOT / "ROADMAP.md").read_text()
        for quarter in plan["quarters"]:
            for goal in quarter["goals"]:
                self.assertIn(goal, roadmap, quarter["label"])
        waves = (ROOT / "docs/waves.md").read_text()
        tasks = (ROOT / "docs/quests.md").read_text()
        self.assertEqual(len(re.findall(r"^## Wave [1-6] ", waves, re.M)), 6)
        for key in set(re.findall(r"(?:Q1|LQ)-\d+", waves)):
            self.assertIn(f"[{key}]", tasks)

    def test_quickstart_points_to_one_reviewable_reader_snapshot(self):
        readme = (ROOT / "README.md").read_text()
        progress = (ROOT / "PROGRESS.md").read_text()
        match = re.search(r"/blob/([a-f0-9]{40})/examples/pier/README.md", readme)
        self.assertIsNotNone(match)
        self.assertIn(match.group(1), progress)
        shell = readme.split("### Break and repair the citation", 1)[1].split("```bash", 1)[1].split("```", 1)[0]
        self.assertIn(f"reader={match.group(1)}", shell)
        self.assertIn('git fetch --no-tags --depth=1 origin "$reader"', shell)
        self.assertIn('git checkout --detach "$reader"', shell)
        guard = 'test "$(git rev-parse HEAD)" = "$reader"'
        self.assertLess(shell.index(guard), shell.index("python3 -m http.server"))
        # A failed paste must leave the calling shell and its options intact.
        steps = shell.strip().splitlines()
        self.assertEqual(steps[0], "(")
        self.assertEqual(steps[1].strip(), "set -e")
        self.assertEqual(steps[-1], ")")
        self.assertIn("python3 -m http.server", steps[-2])
        self.assertNotIn("--branch", shell)
        for step in ("Reject draft", "Broken in latest", "archive.py", "Share a selection"):
            self.assertIn(step, readme)
        for number in range(24, 32):
            self.assertIn(f"/pull/{number})", progress)

    def test_policy_and_demo_links_are_revision_bound(self):
        docs = (ROOT / "docs/quests.md").read_text()
        self.assertIn("../.github/review-models.json", docs)
        self.assertNotIn("The current model list requires", docs)
        readme = (ROOT / "README.md").read_text()
        pin = re.search(r"reader=([0-9a-f]{40})", readme).group(1)
        for document in (readme, (ROOT / "docs/waves.md").read_text()):
            linked = re.findall(r"/blob/([^/]+)/examples/pier/", document)
            self.assertTrue(linked)
            self.assertEqual(set(linked), {pin})
        self.assertIn("2851b48d", (ROOT / "PROGRESS.md").read_text())
