#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Exports every table of the case study (docs/src/*.html) as CSV and prints the README rows.
Usage: python3 -B tools/export-tables.py <output-dir>   (existing table-*.csv files there are replaced)"""
import csv, html, re, sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / "docs" / "src"
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for old in out.glob("table-*.csv"):
    old.unlink()
FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def clean(s):
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


n, rows_md = 0, []
for f in sorted(SRC.glob("[0-9][0-9]-*.html")):
    ch = int(f.name[:2])
    for tb in re.findall(r"<table.*?</table>", f.read_text(encoding="utf-8"), flags=re.S):
        cap = re.search(r"<caption[^>]*>(.*?)</caption>", tb, flags=re.S)
        if not cap:
            continue                       # layout-only tables (appendix file list) are not numbered
        n += 1
        rows = [[clean(c) for c in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", tr, flags=re.S)] for tr in re.findall(r"<tr.*?</tr>", tb, flags=re.S)]
        name = f"table-{n:02d}-ch{ch:02d}.csv"
        with open(out / name, "w", encoding="utf-8-sig", newline="") as fh:
            csv.writer(fh).writerows(rows)
        title = clean(cap.group(1))
        title = re.sub(r"^جدول\s+[۰-۹]+\s*:\s*", "", title)
        rows_md.append(f"| [{name}](tables/{name}) | جدول {str(n).translate(FA)}: {title} |")
print("\n".join(rows_md))
print(n, "tables", file=sys.stderr)
