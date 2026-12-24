#!/usr/bin/env python3
"""Package only release files; never archive arbitrary workspace content."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import hashlib

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path, help="ZIP output path")
args = parser.parse_args()
required = {
    "README.md", "README.ru.md", ".gitignore", ".github/workflows/test.yml",
    "package.json", "LICENSE", "ROADMAP.md", "CHANGELOG.md", "CONTRIBUTING.md", "SECURITY.md",
    "index.cjs", "scripts/kompas.cjs", "tests/public-api.test.cjs", "docs/API.md", "docs/AGENT-GUIDE.md",
    "dist/search-core.js", "dist/privacy-core.js", "dist/search-ui.js", "dist/search.css",
    "tests/search-privacy.test.cjs", "qa/test-search-ui-mock.cjs", "docs/PRIVACY-EXPORT.md",
    "dist/research-time.js", "dist/research-ui.js", "dist/research.css",
    "tests/research.test.cjs", "qa/test-research-ui-mock.cjs", "docs/RESEARCH-NAVIGATOR.md", "docs/RESEARCH-SCHEMA.md",
    "dist/match-core.js", "dist/match-demo.js", "dist/match-ui.js", "dist/match.css",
    "examples/match-before.ged", "examples/match-after.ged", "docs/MATCHING-METHOD.md", "tests/matcher.test.cjs",
    "qa/test-match-ui-mock.cjs", "scripts/match-cli.cjs",
    "dist/index.html", "dist/styles.css", "dist/app.js", "dist/core.js", "dist/demo-data.js",
    "dist/evidence-lab.js", "dist/evidence-lab.css", "dist/scan-viewer.js", "dist/scan-viewer.css",
    "dist/journal.css", "dist/journal-resources.css", "dist/journal-ui.js", "dist/journal-core.js", "dist/journal-resources.js",
    "examples/before.ged", "examples/after.ged",
    "docs/FORMAT.md", "docs/QA.md", "docs/JOURNAL-SCHEMA.md",
    "scripts/cli.cjs", "qa/package.py", "qa/build-offline.cjs", "qa/check-static.py", "qa/test-ui-mock.cjs",
    "tests/cli.test.cjs", "tests/core.test.cjs", "tests/journal.test.cjs", "tests/evidence.test.cjs",
}
optional = {
    "ARCHITECTURE.md", "docs/ARCHITECTURE.md", "docs/core-notes.md",
    "docs/RESEARCH-SOURCES.md", "qa/test-journal-ui-mock.cjs", "qa/test-evidence-ui-mock.cjs", "docs/EVIDENCE-LAB.md", "docs/EVIDENCE-SCHEMA.md",
}
# Every entry is named explicitly; no user tree or hosting metadata may enter.
allowed = sorted(required | {name for name in optional if (ROOT / name).is_file()})
for name in allowed:
    file = ROOT / name
    if not file.is_file() or file.is_symlink():
        raise SystemExit(f"Missing or unexpected release entry: {name}")
    if len(file.read_bytes()) > 10 * 1024 * 1024:
        raise SystemExit(f"Release entry too large: {name}")
with ZipFile(args.output, "w", compression=ZIP_DEFLATED, compresslevel=9) as zip_file:
    for name in allowed:
        info = ZipInfo("kompas-evidence-app/" + name, (2026, 12, 24, 0, 0, 0))
        info.create_system = 3
        mode = 0o100755 if name in {"scripts/kompas.cjs", "scripts/cli.cjs", "scripts/match-cli.cjs"} else 0o100644
        info.external_attr = mode << 16
        info.compress_type = ZIP_DEFLATED
        zip_file.writestr(info, (ROOT / name).read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(args.output, "r") as zip_file:
    if zip_file.testzip() is not None:
        raise SystemExit("CRC validation failed")
    assert zip_file.namelist() == ["kompas-evidence-app/" + name for name in allowed]
digest = hashlib.sha256(args.output.read_bytes()).hexdigest()
print(f"{args.output.name}: {len(allowed)} files, {args.output.stat().st_size} bytes, SHA256 {digest}")
