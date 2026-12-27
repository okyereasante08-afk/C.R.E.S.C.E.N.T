"""Write the list of app files, and a version made from their contents, into site/sw.js.

Phones keep a saved copy of the app and only fetch a new one when the version changes.
"""
import hashlib
import json
import re
from pathlib import Path

SITE = Path(__file__).parent / "site"


def stamped():
    files = sorted(p for p in SITE.rglob("*") if p.is_file() and p.name != "sw.js")
    digest = hashlib.sha256()
    for p in files:
        digest.update(p.relative_to(SITE).as_posix().encode() + b"\0" + p.read_bytes())
    names = ["./"] + [p.relative_to(SITE).as_posix() for p in files if p.suffix != ".txt"]
    text = (SITE / "sw.js").read_text()
    text = re.sub(r"const VERSION = .*", f'const VERSION = "smear-check-{digest.hexdigest()[:12]}";', text)
    return re.sub(r"const FILES = .*", f"const FILES = {json.dumps(names)};", text)


if __name__ == "__main__":
    (SITE / "sw.js").write_text(stamped())
