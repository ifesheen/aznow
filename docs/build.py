#!/usr/bin/env python3
"""Assemble the Az No thesis from docs/src/*.html into docs/thesis.html and docs/thesis.pdf.

Usage:  python3 -B chenar/docs/build.py [--no-pdf]
"""
import re
import subprocess
import sys
from pathlib import Path

DOCS = Path(__file__).resolve().parent
SRC = DOCS / "src"
OUT_HTML = DOCS / "thesis.html"
OUT_PDF = DOCS / "aznow-thesis.pdf"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def slug(text, n):
    return f"s{n}"


def build():
    parts = sorted(SRC.glob("[0-9][0-9]-*.html"))
    body = "\n".join(p.read_text(encoding="utf-8") for p in parts)

    # number headings and build the table of contents
    toc = []
    counter = 0

    def add_id(m):
        nonlocal counter
        counter += 1
        level, attrs, inner = m.group(1), m.group(2) or "", m.group(3)
        if 'data-notoc' in attrs:
            return m.group(0)
        hid = f"h{counter}"
        text = re.sub(r"<[^>]+>", "", inner).strip()
        toc.append((level, hid, text))
        return f'<h{level} id="{hid}"{attrs}>{inner}</h{level}>'

    body = re.sub(r"<h([23])((?:\s[^>]*)?)>(.*?)</h\1>", add_id, body, flags=re.S)

    toc_html = ['<nav class="toc" aria-label="فهرست مطالب"><h2 data-notoc class="toc-title">فهرست مطالب</h2><ol>']
    for level, hid, text in toc:
        cls = "toc-ch" if level == "2" else "toc-sec"
        toc_html.append(f'<li class="{cls}"><a href="#{hid}">{text}</a></li>')
    toc_html.append("</ol></nav>")
    body = body.replace("<!--TOC-->", "\n".join(toc_html))

    template = (DOCS / "template.html").read_text(encoding="utf-8")
    html = template.replace("<!--BODY-->", body)
    OUT_HTML.write_text(html, encoding="utf-8")
    print(f"wrote {OUT_HTML.relative_to(DOCS.parent.parent)}  ({len(toc)} headings, {len(parts)} parts)")


def pdf():
    if not Path(CHROME).exists():
        print("Chrome not found; skipping PDF")
        return
    cmd = [
        CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
        "--virtual-time-budget=8000", "--run-all-compositor-stages-before-draw",
        f"--print-to-pdf={OUT_PDF}", OUT_HTML.as_uri(),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"wrote {OUT_PDF.name} ({OUT_PDF.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    build()
    if "--no-pdf" not in sys.argv:
        pdf()
