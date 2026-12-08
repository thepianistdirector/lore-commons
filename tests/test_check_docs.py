from __future__ import annotations

import shutil
import tempfile
import unittest
from pathlib import Path

from scripts.check_docs import check_repo

REPO_ROOT = Path(__file__).resolve().parent.parent


class CheckDocsTest(unittest.TestCase):
    def test_repository_docs_and_governance_pass(self) -> None:
        errors = check_repo(REPO_ROOT)
        self.assertEqual(errors, [], "\n".join(errors))

    def test_detects_broken_relative_link(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            copy_root = Path(tmp) / "repo"
            shutil.copytree(REPO_ROOT, copy_root, ignore=shutil.ignore_patterns(".git"))
            readme = copy_root / "README.md"
            readme.write_text(
                readme.read_text(encoding="utf-8") + "\nSee [broken](does-not-exist.md).\n",
                encoding="utf-8",
            )
            errors = check_repo(copy_root)
            self.assertTrue(
                any("broken relative link: does-not-exist.md" in e for e in errors),
                f"Expected broken-link error, got: {errors}",
            )


if __name__ == "__main__":
    unittest.main()
