"""Build the Sky N Land website: src/ -> dist/.

Run:  python build.py
Each file in src/pages is a page body. Its first two lines give the page
title and description. src/layout.html supplies the header and footer.
"""
import hashlib
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
DIST = ROOT / "dist"


def build() -> None:
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC / "assets", DIST / "assets")

    for page in sorted((SRC / "pages").glob("*.html")):
        body = page.read_text(encoding="utf-8")
        title = re.search(r"<!-- title: (.*?) -->", body).group(1)
        desc = re.search(r"<!-- desc: (.*?) -->", body).group(1)
        body = re.sub(r"<!-- (title|desc): .*? -->\n?", "", body)

        html = layout.replace("{{title}}", title).replace("{{desc}}", desc).replace("{{content}}", body)
        html = re.sub(r"\{\{on:(.*?)\}\}", lambda m: "active" if m.group(1) == page.stem else "", html)
        # A new address for the styles and script each time they change, so browsers do not show a stale copy.
        for asset in ("assets/site.css", "assets/site.js"):
            stamp = hashlib.md5((SRC / asset).read_bytes()).hexdigest()[:8]
            html = html.replace(f'"{asset}"', f'"{asset}?v={stamp}"')
        (DIST / page.name).write_text(html, encoding="utf-8")
        print("built", page.name)


if __name__ == "__main__":
    build()
