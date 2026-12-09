#!/usr/bin/env python3
"""Build the «از نو» logo files. Glyph outlines come from Vazirmatn (SIL OFL) via opentype.js.
Run:  python3 -B chenar/brand/make_logos.py"""
import json
from pathlib import Path
HERE = Path(__file__).resolve().parent
OUT = HERE / "logo"
O = json.loads((HERE / "_export" / "outlines2.json").read_text(encoding="utf-8"))
INK, ACC, ACC_D, SOFT, WHITE = "#14161A", "#4F46E5", "#4338CA", "#C7D2FE", "#FFFFFF"

def mark(bowl=INK, dot=ACC):
    """48 × 48 grid: bowl of «ن» (r 15, stroke 8) and the new dot (r 6.5)."""
    return (f'<path d="M9 20v4a15 15 0 0 0 30 0v-4" fill="none" stroke="{bowl}" stroke-width="8" stroke-linecap="round"/>'
            f'<circle cx="24" cy="12" r="6.5" fill="{dot}"/>')

def write(name, vb, body, bg=None, title="از نو"):
    r = f'<rect x="{vb[0]:g}" y="{vb[1]:g}" width="{vb[2]:g}" height="{vb[3]:g}" fill="{bg}"/>' if bg else ""
    v = " ".join(f"{n:.2f}".rstrip("0").rstrip(".") for n in vb)
    (OUT / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{v}" role="img" aria-label="{title}"><title>{title}</title>{r}{body}</svg>\n', encoding="utf-8")
    print("  ", name)

def main():
    OUT.mkdir(exist_ok=True)
    wm, desc, tag = O["wm"], O["desc"], O["tag"]
    W, T, B = wm["width"], wm["top"], wm["bottom"]
    write("aznow-mark.svg", (0, 0, 48, 48), mark())
    write("aznow-mark-ink.svg", (0, 0, 48, 48), mark(INK, INK))
    write("aznow-mark-reversed.svg", (0, 0, 48, 48), mark(SOFT, WHITE), bg=ACC_D)
    write("aznow-mark-white.svg", (0, 0, 48, 48), mark(WHITE, WHITE))
    tile = lambda fill, g, rx=0: f'<rect width="64" height="64" rx="{rx}" fill="{fill}"/><g transform="translate(8 7.5)">{g}</g>'
    write("aznow-app-icon.svg", (0, 0, 64, 64), tile(ACC_D, mark(SOFT, WHITE)))
    write("aznow-app-icon-light.svg", (0, 0, 64, 64), tile(WHITE, mark()))
    write("aznow-app-icon-rounded.svg", (0, 0, 64, 64), tile(ACC_D, mark(SOFT, WHITE), 16))
    write("favicon.svg", (0, 0, 64, 64), tile(ACC_D, mark(SOFT, WHITE), 16))
    write("aznow-wordmark.svg", (-W - 6, T - 6, W + 12, B - T + 12), f'<path d="{wm["d"]}" fill="{INK}"/>')
    # horizontal lockup: mark first (right), wordmark to its left; mark spans the wordmark height
    h = B - T
    s = h / 37.5                      # mark ink height 5.5 … 43
    gap = 11 * s
    def lock(bowl, dot, text):
        return (f'<g transform="translate({-5 * s:.2f} {T - 5.5 * s:.2f}) scale({s:.4f})">{mark(bowl, dot)}</g>'
                f'<g transform="translate({-gap:.2f} 0)"><path d="{wm["d"]}" fill="{text}"/></g>')
    x0, x1, pad = -gap - W, 38 * s, 14
    vb = (x0 - pad, T - pad, x1 - x0 + 2 * pad, h + 2 * pad)
    write("aznow-logo-horizontal.svg", vb, lock(INK, ACC, INK))
    write("aznow-logo-horizontal-ink.svg", vb, lock(INK, INK, INK))
    write("aznow-logo-horizontal-reversed.svg", vb, lock(SOFT, WHITE, WHITE), bg=ACC_D)
    def under(name, line, scale, fill, bowl, dot, text, bg=None, title="از نو"):
        w = line["width"] * scale; y = B + 34
        x0b = min(x0, -gap - w)
        g = f'<g transform="translate({-gap:.2f} {y:.2f}) scale({scale})"><path d="{line["d"]}" fill="{fill}"/></g>'
        write(name, (x0b - pad, T - pad, x1 - x0b + 2 * pad, y + 8 - T + 2 * pad), lock(bowl, dot, text) + g, bg, title)
    under("aznow-logo-descriptor.svg", desc, .1, "#373B44", INK, ACC, INK, title="از نو، شبکه‌ی مشارکت حرفه‌ای پیشکسوتان تهران")
    under("aznow-logo-descriptor-reversed.svg", desc, .1, SOFT, SOFT, WHITE, WHITE, ACC_D, "از نو، شبکه‌ی مشارکت حرفه‌ای پیشکسوتان تهران")
    under("aznow-logo-tagline.svg", tag, .15, ACC_D, INK, ACC, INK, title="از نو، فصل تازه، با تجربه‌ی شما")
    # stacked
    ms = 2.4; cx = -W / 2; top = T - 22 - 37.5 * ms
    dw = desc["width"] * .1
    st = (f'<g transform="translate({cx - 24 * ms:.2f} {top - 5.5 * ms:.2f}) scale({ms})">{mark()}</g>'
          f'<path d="{wm["d"]}" fill="{INK}"/>'
          f'<g transform="translate({cx + dw / 2:.2f} {B + 32:.2f}) scale(.1)"><path d="{desc["d"]}" fill="#373B44"/></g>')
    l, r = min(-W, cx - dw / 2), max(0, cx + dw / 2)
    write("aznow-logo-stacked.svg", (l - pad, top - pad, r - l + 2 * pad, B + 40 - top + 2 * pad), st)

if __name__ == "__main__":
    main()
