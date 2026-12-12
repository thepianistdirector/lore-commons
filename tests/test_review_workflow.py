# SPDX-License-Identifier: AGPL-3.0-only
"""Exercise the policy in the normal read-only test job."""

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from scripts.check_docs import check_repo

ROOT = Path(__file__).resolve().parents[1]


class ReviewWorkflowTest(unittest.TestCase):
    def test_consumer_and_preflight(self):
        subprocess.run(["node", "--test", "tests/review-policy.test.cjs"], cwd=ROOT, check=True)

    def test_governance_rejects_unsafe_or_incomplete_policy(self):
        workflow = ".github/workflows/review-bound.yml"
        consumer = ".github/review-bound.cjs"
        changes = (
            (workflow, "workflow_run:", "pull_request_target:"),
            (workflow, "github.sha", "github.event.workflow_run.head_sha"),
            (workflow, "types: [created, edited, deleted]", "types: [created]"),
            (workflow, "persist-credentials: false", "persist-credentials: true"),
            (consumer, "rec.base_sha === mergeBaseSha", "true"),
            (consumer, "c.user?.id === owner.id", "true"),
            ("AGENTS.md", "scripts/review-preflight.cjs", "no-preflight"),
        )
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / "repo"
            shutil.copytree(ROOT, copy, ignore=shutil.ignore_patterns(".git", "target", "node_modules", "dist"))
            for file, before, after in changes:
                with self.subTest(file=file, before=before):
                    path = copy / file
                    original = path.read_text(encoding="utf-8")
                    self.assertIn(before, original)
                    path.write_text(original.replace(before, after), encoding="utf-8")
                    self.assertTrue(any(file in error for error in check_repo(copy)))
                    path.write_text(original, encoding="utf-8")
