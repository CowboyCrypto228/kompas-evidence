#!/usr/bin/env python3
"""Static assurance checks for the authored app, not a browser execution test."""
from html.parser import HTMLParser
from pathlib import Path
import argparse
import base64
import hashlib
import re
import subprocess

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"

class AuditHTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.ids = []
        self.refs = []
        self.inline = []
        self.meta = {}
        self.csp = []
        self.active = None
        self.text = []
        self.hashes = {"script": [], "style": []}
        self.assets = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        for key in ("for", "aria-controls", "aria-labelledby", "aria-describedby"):
            if key in a:
                self.refs.extend(a[key].split())
        if any(k.startswith("on") or k == "style" for k in a):
            self.inline.append(tag)
        if tag == "script" and "src" in a:
            self.assets.append(a["src"])
        elif tag == "link" and a.get("rel", "").lower() == "stylesheet":
            self.assets.append(a.get("href"))
        elif tag in ("script", "style"):
            self.active = tag
            self.text = []
        if tag == "meta" and a.get("name"):
            self.meta[a["name"]] = a.get("content")
        if tag == "meta" and a.get("http-equiv", "").lower() == "content-security-policy":
            self.csp.append(a.get("content", ""))
    def handle_endtag(self, tag):
        if self.active == tag:
            body = "".join(self.text).encode("utf-8")
            self.hashes[tag].append("'sha256-" + base64.b64encode(hashlib.sha256(body).digest()).decode() + "'")
            self.active = None
    def handle_data(self, data):
        if self.active:
            self.text.append(data)
    def handle_entityref(self, name):
        if self.active:
            self.text.append("&" + name + ";")
    def handle_charref(self, name):
        if self.active:
            self.text.append("&#" + name + ";")

def verify(doc, *, offline=False):
    p = AuditHTML()
    p.feed(doc.read_text(encoding="utf-8"))
    assert len(p.ids) == len(set(p.ids)), "duplicate HTML IDs"
    missing = sorted(set(p.refs) - set(p.ids))
    assert not missing, f"unresolved ARIA or label targets: {missing}"
    assert not p.inline, f"inline events or styles: {p.inline}"
    assert "viewport" in p.meta, "responsive viewport metadata missing"
    if offline:
        assert not p.assets, "external assets remain in single-file edition"
        assert len(p.hashes["script"]) == 16 and len(p.hashes["style"]) == 8, p.hashes
        assert len(p.csp) == 1, "offline policy missing or duplicated"
        policy = p.csp[0]
        assert "connect-src 'none'" in policy
        assert "default-src 'none'" in policy
        for tag in ("script", "style"):
            directive = next((x for x in policy.split(";") if x.strip().startswith(tag + "-src ")), "")
            for value in p.hashes[tag]:
                assert value in directive, f"hash mismatch for {tag}"
    else:
        assert set(p.assets) == {"styles.css", "app.js", "core.js", "demo-data.js", "journal-core.js", "journal-resources.js", "journal-ui.js", "journal.css", "journal-resources.css", "evidence-lab.js", "evidence-lab.css", "scan-viewer.js", "scan-viewer.css", "match.css", "match-core.js", "match-demo.js", "match-ui.js", "research-time.js", "research-ui.js", "research.css", "search-core.js", "privacy-core.js", "search-ui.js", "search.css"}, p.assets
        assert len(p.assets) == 24
        assert len(p.csp) == 1 and "connect-src 'none'" in p.csp[0]
        assert "default-src 'none'" in p.csp[0]
    print(doc.name, "static HTML checks passed")

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--offline", type=Path)
args=parser.parse_args()
verify(DIST / "index.html")
for js in sorted(DIST.glob("*.js")):
    subprocess.run(["node", "--check", str(js)], check=True)
    print(js.name, "syntax passed")
    text = js.read_text(encoding="utf-8")
    # These common sinks are not needed by this app. Manual review is also
    # necessary; this regex does not establish a formal noninterference proof.
    forbidden = r"\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|sessionStorage|eval|insertAdjacentHTML)\s*(?:\(|\.|\[)"
    assert not re.search(forbidden, text), f"unexpected network/storage/unsafe sink in {js.name}"
    if js.name != "journal-ui.js":
        assert not re.search(r"\blocalStorage\b", text), f"unexpected localStorage reference in {js.name}"
    assert not re.search(r"\.innerHTML\s*=", text), f"unexpected HTML setter in {js.name}"
if args.offline:
    verify(args.offline, offline=True)
print("Static checks are not evidence of browser execution; use a real browser for interaction testing.")
