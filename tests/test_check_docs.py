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

    def test_ci_must_run_workspace_checks_that_exist(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            copy_root = Path(tmp) / "repo"
            shutil.copytree(
                REPO_ROOT,
                copy_root,
                ignore=shutil.ignore_patterns(".git", "target", "node_modules", "dist"),
            )
            (copy_root / "Cargo.toml").write_text("[workspace]\nmembers = []\n", encoding="utf-8")
            desktop = copy_root / "apps" / "desktop"
            desktop.mkdir(parents=True, exist_ok=True)
            (desktop / "package.json").write_text("{}\n", encoding="utf-8")
            ci = copy_root / ".github" / "workflows" / "ci.yml"
            # Commented-out steps and shell comments must not count as running a check.
            ci.write_text(
                "name: ci\non: [pull_request]\njobs:\n  validate:\n    runs-on: ubuntu-latest\n"
                "    steps:\n      - run: python3 scripts/check_docs.py\n"
                "      - run: echo skipped # cargo test --workspace\n"
                "      # - name: Rust\n      #   run: cargo test --workspace\n"
                "      - name: Desktop\n        run: |\n          # pnpm run typecheck\n"
                "          echo skipped\n      # - run: pnpm run build\n",
                encoding="utf-8",
            )
            errors = check_repo(copy_root)
            for needle in ("cargo test --workspace", "run typecheck", "run build"):
                self.assertTrue(
                    any("ci.yml" in e and needle in e for e in errors),
                    f"Expected ci.yml error naming {needle!r}, got: {errors}",
                )


if __name__ == "__main__":
    unittest.main()
