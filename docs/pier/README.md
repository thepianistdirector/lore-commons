# What changes when a source changes?

These two fictional documents were written for Lore Commons. Use a disposable folder. The commands below use a POSIX shell from the repository root and never edit the examples.

```bash
case_dir=$(mktemp -d)
cp docs/pier/notice.md docs/pier/log.md "$case_dir/"
(cd "$case_dir" && sha256sum notice.md log.md > before.sha256)
sed 's/09:00/09:30/' docs/pier/notice.md > "$case_dir/notice.md"
(cd "$case_dir" && sha256sum -c before.sha256)
```

Expect `notice.md: FAILED`, `log.md: OK` and a nonzero exit. The heading still exists. The new text cannot support the old quotation. A digest detects a difference, without telling us which document is true.

**Repair by keeping the original.** Save the revision separately, recover the exact original and check both files again in the same shell.

```bash
mv "$case_dir/notice.md" "$case_dir/revision.md"
cp docs/pier/notice.md "$case_dir/"
(cd "$case_dir" && sha256sum -c before.sha256)
```

Both should pass. Cite the [notice](notice.md#east-gate) for the advertised hour and the [log](log.md#east-gate) for the observation. If you choose to cite the revision, record that choice, retain the old citation and revise your sentence yourself. A later notice saying 09:30 still cannot establish when anyone unlocked the gate.

Keep the note, each version and its checksum together. This manual exercise does not create the planned workspace archive. [Return to the worked note](../../README.md#quickstart).
