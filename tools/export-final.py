#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Writes the clean final package to the Desktop. Run again after any change."""
import shutil
from pathlib import Path
from urllib.parse import quote

SRC = Path(__file__).resolve().parent.parent
OUT = Path.home() / "Desktop" / "از نو - خروجی نهایی"
PROJ = OUT / "project"

if OUT.exists():
    raise SystemExit(f"{OUT} already exists. Move it away first; this script never overwrites.")

SKIP = shutil.ignore_patterns(".DS_Store", "__pycache__", "_archive", "brag-output", "chrome-prof", "HANDOFF.md",
                              "artifact-index.html", "aznow-launch-video.mp4", "_export.html")
shutil.copytree(SRC, PROJ, ignore=SKIP)

MAIN = [("docs/aznow-thesis.pdf", "۱. کیس استادی.pdf"), ("deck/aznow-presentation.pdf", "۲. ارائه.pdf"),
        ("brand/aznow-brand-book.pdf", "۳. کتاب برند.pdf"), ("motion/aznow-intro.mp4", "۴. موشن معرفی.mp4"),
        ("motion/aznow-intro-energetic.mp4", "۴. موشن معرفی - پرانرژی.mp4")]
for src, name in MAIN:
    shutil.copy2(SRC / src, OUT / name)

for name, target in [("۵. موکاپ تعاملی.html", "project/mockups/interactive.html"), ("۶. اپلیکیشن.html", "project/app/index.html")]:
    (OUT / name).write_text(f'<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url={quote(target)}">'
                            f'<p dir="rtl"><a href="{quote(target)}">باز کردن</a></p>\n', encoding="utf-8")

shutil.copytree(SRC / "brand/logo", OUT / "لوگو و آیکن" / "SVG", ignore=SKIP)
shutil.copytree(SRC / "brand/png", OUT / "لوگو و آیکن" / "PNG", ignore=SKIP)
shots = OUT / "تصاویر ماکاپ"
shots.mkdir()
for f in sorted((SRC / "mockups").glob("*.png")):
    shutil.copy2(f, shots / f.name)

(OUT / "راهنما.txt").write_text("""از نو · شبکه‌ی مشارکت حرفه‌ای پیشکسوتان تهران

۱. کیس استادی.pdf        کیس استادی کامل (پایان‌نامه)
۲. ارائه.pdf              اسلایدهای ارائه
۳. کتاب برند.pdf          هویت بصری
۴. موشن معرفی.mp4         ویدئوی ۳۲ ثانیه‌ای، ریتم آرام
۴. موشن معرفی - پرانرژی.mp4   ویدئوی ۲۲ ثانیه‌ای، ریتم تند
۵. موکاپ تعاملی.html      دوبار کلیک کنید (مرورگر باز می‌شود)
۶. اپلیکیشن.html          دوبار کلیک کنید
لوگو و آیکن/              فایل‌های SVG و PNG
تصاویر ماکاپ/             تصویرهای آماده‌ی انتشار
project/                  همه‌ی فایل‌های منبع؛ project/index.html فهرست آن‌هاست

سازمان‌ها، افراد و فرصت‌های داخل اپ نمونه‌اند. پرسوناها فرضی‌اند.
""", encoding="utf-8")

files = [f for f in OUT.rglob("*") if f.is_file()]
print(OUT)
print(len(files), "files,", round(sum(f.stat().st_size for f in files) / 1e6, 1), "MB")
