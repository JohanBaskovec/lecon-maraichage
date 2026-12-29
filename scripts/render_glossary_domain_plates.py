#!/usr/bin/env python3
"""
Render 78 bespoke Deyrolle-style vector didactic plates for the glossary of
L'Atelier du Sol Vivant into `static/img/glossaire-<slug>.webp`
(1000x720, 2x HiDPI via Playwright/Chromium, quality=84, method=6).

Design principles:
- Warm textured cream paper (#FAF7F0) with subtle radial vignette, sepia-charcoal
  ink (#2D241C), forest green (#2F5938), terracotta (#A63F2B), golden ochre (#B67A22),
  muted slate (#3B5F7A), and local Newsreader + Source Sans 3 fonts.
- Tightly cropped (~94% visual fill, minimal margins on all 4 edges) with NO giant
  redundant title banner already displayed by the glossary card.
- Every single plate features a domain-authentic custom SVG visual (cross-sections,
  physical curves, threshold gauges, biological diagrams, flowcharts, timelines).

Usage:
  python3 scripts/render_glossary_domain_plates.py
  python3 scripts/render_glossary_domain_plates.py --only conductivite-thermique-lambda batterie-lifepo4
"""

from __future__ import annotations

import argparse
import base64
import html as html_lib
import io
import math
import os
from pathlib import Path
from typing import Callable

from PIL import Image
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
FONTS_DIR = REPO / "static" / "fonts"
OUT_DIR = REPO / "static" / "img"

WIDTH = 1000
HEIGHT = 720

# Deyrolle Naturalist Palette
PAPER = "#FAF7F0"
CREAM = "#F4EFE3"
CARD = "#FFFDF8"
INK = "#2D241C"
INK_SOFT = "#5D4F42"
INK_MUTE = "#857666"
LINE = "#CFC5B4"

GREEN = "#2F5938"
GREEN_MID = "#4F7D57"
GREEN_LT = "#E6F0E7"

TERRA = "#A63F2B"
TERRA_MID = "#C86752"
TERRA_LT = "#F7E9E5"

OCHRE = "#B67A22"
OCHRE_MID = "#D6A148"
OCHRE_LT = "#FAF0D9"

SLATE = "#3B5F7A"
SLATE_MID = "#6A8FA8"
SLATE_LT = "#E7EFF4"

UMBER = "#7B5B3B"
UMBER_LT = "#EFE5D6"

SERIF = "'Newsreader', 'DejaVu Serif', Georgia, serif"
SANS = "'Source Sans 3', 'DejaVu Sans', sans-serif"


def esc(text: str) -> str:
    return html_lib.escape(text, quote=False)


def font_data_uri(filename: str) -> str:
    data = (FONTS_DIR / filename).read_bytes()
    return "data:font/woff2;base64," + base64.b64encode(data).decode("ascii")


def build_fonts_css() -> str:
    faces = [
        ("Newsreader", "normal", "newsreader-normal-400-latin.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"),
        ("Newsreader", "normal", "newsreader-normal-400-latin-ext.woff2", "U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF"),
        ("Newsreader", "italic", "newsreader-italic-400-latin.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"),
        ("Newsreader", "italic", "newsreader-italic-400-latin-ext.woff2", "U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF"),
        ("Source Sans 3", "normal", "source-sans-3-normal-400-latin.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"),
        ("Source Sans 3", "normal", "source-sans-3-normal-400-latin-ext.woff2", "U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF"),
        ("Source Sans 3", "italic", "source-sans-3-italic-400-latin.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"),
        ("Source Sans 3", "italic", "source-sans-3-italic-400-latin-ext.woff2", "U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF"),
    ]
    blocks = []
    for fam, style, fname, urange in faces:
        p = FONTS_DIR / fname
        if p.exists():
            blocks.append(
                f"@font-face {{\n"
                f"  font-family: '{fam}';\n"
                f"  src: url('{font_data_uri(fname)}') format('woff2');\n"
                f"  font-weight: 400 700;\n"
                f"  font-style: {style};\n"
                f"  unicode-range: {urange};\n"
                f"}}"
            )
    return "\n".join(blocks)


def common_defs() -> str:
    """Shared SVG markers, hatching patterns, and subtle paper washes."""
    marker_colors = {
        "ink": INK,
        "soft": INK_SOFT,
        "green": GREEN,
        "terra": TERRA,
        "ochre": OCHRE,
        "slate": SLATE,
        "umber": UMBER,
        "white": "#FFFFFF",
    }
    markers = []
    for name, col in marker_colors.items():
        markers.append(
            f'<marker id="arr-{name}" viewBox="0 0 10 10" refX="8.2" refY="5" '
            f'markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">'
            f'<path d="M 1 1.4 L 8.8 5 L 1 8.6 z" fill="{col}"/></marker>'
        )
    return f"""
<defs>
  {"".join(markers)}
  <radialGradient id="paper-glow" cx="22%" cy="16%" r="72%">
    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.52"/>
    <stop offset="100%" stop-color="{PAPER}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="paper-vig" cx="85%" cy="88%" r="65%">
    <stop offset="0%" stop-color="{OCHRE}" stop-opacity="0.065"/>
    <stop offset="100%" stop-color="{PAPER}" stop-opacity="0"/>
  </radialGradient>
  <pattern id="hatch-insul" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
    <path d="M0,7 Q3.5,2 7,7 T14,7" fill="none" stroke="{OCHRE}" stroke-width="1.2" opacity="0.48"/>
  </pattern>
  <pattern id="hatch-straw" width="16" height="10" patternUnits="userSpaceOnUse">
    <line x1="1" y1="3" x2="11" y2="2" stroke="{OCHRE}" stroke-width="1.2" opacity="0.55"/>
    <line x1="5" y1="8" x2="15" y2="7" stroke="{UMBER}" stroke-width="1.1" opacity="0.42"/>
  </pattern>
  <pattern id="hatch-concrete" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
    <line x1="0" y1="0" x2="0" y2="14" stroke="{INK_SOFT}" stroke-width="1.3" opacity="0.32"/>
    <circle cx="7" cy="7" r="1.1" fill="{INK_SOFT}" opacity="0.35"/>
  </pattern>
  <pattern id="hatch-soil" width="22" height="16" patternUnits="userSpaceOnUse">
    <circle cx="4" cy="5" r="1.5" fill="{UMBER}" opacity="0.32"/>
    <circle cx="14" cy="11" r="1.9" fill="{INK_SOFT}" opacity="0.24"/>
    <circle cx="18" cy="4" r="1.1" fill="{UMBER}" opacity="0.28"/>
    <circle cx="8" cy="13" r="1.2" fill="{INK_SOFT}" opacity="0.22"/>
  </pattern>
  <pattern id="hatch-wood" width="12" height="12" patternUnits="userSpaceOnUse">
    <path d="M0,4 Q6,2 12,4 M0,10 Q6,12 12,10" fill="none" stroke="{UMBER}" stroke-width="1.0" opacity="0.38"/>
  </pattern>
  <pattern id="hatch-danger" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <line x1="0" y1="0" x2="0" y2="12" stroke="{TERRA}" stroke-width="2" opacity="0.22"/>
  </pattern>
  <linearGradient id="grad-heat-cool" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="{TERRA}" stop-opacity="0.22"/>
    <stop offset="50%" stop-color="{OCHRE}" stop-opacity="0.10"/>
    <stop offset="100%" stop-color="{SLATE}" stop-opacity="0.24"/>
  </linearGradient>
  <linearGradient id="grad-cold-warm" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="{SLATE}"/>
    <stop offset="45%" stop-color="{GREEN}"/>
    <stop offset="72%" stop-color="{OCHRE}"/>
    <stop offset="100%" stop-color="{TERRA}"/>
  </linearGradient>
</defs>"""


def wrap_svg_plate(fonts_css: str, inner_svg: str, extra_defs: str = "") -> str:
    """Wrap bespoke SVG diagram inside compact 1000x720 Deyrolle paper canvas (~95% fill)."""
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" width="{WIDTH}" height="{HEIGHT}">
  {common_defs()}
  {extra_defs}
  <rect x="0" y="0" width="{WIDTH}" height="{HEIGHT}" fill="{PAPER}"/>
  <rect x="0" y="0" width="{WIDTH}" height="{HEIGHT}" fill="url(#paper-glow)"/>
  <rect x="0" y="0" width="{WIDTH}" height="{HEIGHT}" fill="url(#paper-vig)"/>
  <rect x="8" y="8" width="{WIDTH - 16}" height="{HEIGHT - 16}" rx="6" fill="none" stroke="rgba(45,36,28,0.16)" stroke-width="1"/>
  {inner_svg}
</svg>"""
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<style>
{fonts_css}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  width: {WIDTH}px;
  height: {HEIGHT}px;
  background: {PAPER};
  overflow: hidden;
}}
svg {{ display: block; }}
</style>
</head>
<body>{svg}</body>
</html>"""


# ---------------------------------------------------------------------------
# Reusable Deyrolle SVG Drawing Helpers
# ---------------------------------------------------------------------------

def txt(
    x: float,
    y: float,
    content: str,
    fs: float = 15,
    fill: str = INK,
    weight: str = "400",
    anchor: str = "start",
    serif: bool = False,
    italic: bool = False,
    ls: str = "",
) -> str:
    fam = SERIF if serif else SANS
    st = ' font-style="italic"' if italic else ""
    lss = f' letter-spacing="{ls}"' if ls else ""
    return (
        f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" '
        f'font-family="{fam}" font-size="{fs}" font-weight="{weight}" '
        f'fill="{fill}"{st}{lss}>{esc(content)}</text>'
    )


def lines_txt(
    x: float,
    y: float,
    lines: list[str],
    fs: float = 14.5,
    lh: float = 20,
    fill: str = INK,
    weight: str = "400",
    anchor: str = "start",
    serif: bool = False,
    italic: bool = False,
) -> str:
    return "".join(
        txt(x, y + i * lh, ln, fs=fs, fill=fill, weight=weight, anchor=anchor, serif=serif, italic=italic)
        for i, ln in enumerate(lines)
    )


def box(
    x: float,
    y: float,
    w: float,
    h: float,
    fill: str = CARD,
    stroke: str = LINE,
    sw: float = 1.6,
    rx: float = 12,
    dash: str = "",
    opacity: str = "",
    fill_opacity: str = "",
) -> str:
    ds = f' stroke-dasharray="{dash}"' if dash else ""
    op = f' opacity="{opacity}"' if opacity else ""
    fop = f' fill-opacity="{fill_opacity}"' if fill_opacity else ""
    return (
        f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" '
        f'rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{ds}{op}{fop}/>'
    )


def pill(
    cx: float,
    cy: float,
    label: str,
    color: str = GREEN,
    bg: str = GREEN_LT,
    fs: float = 13.5,
    w: float | None = None,
    h: float = 28,
) -> str:
    pw = w if w is not None else max(68.0, len(label) * fs * 0.56 + 24)
    return (
        f'<rect x="{cx - pw/2:.1f}" y="{cy - h/2:.1f}" width="{pw:.1f}" height="{h:.1f}" '
        f'rx="{h/2:.1f}" fill="{bg}" stroke="{color}" stroke-width="1.5"/>'
        + txt(cx, cy + fs * 0.35, label, fs=fs, fill=color, weight="700", anchor="middle")
    )


def arrow(
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    color: str = INK,
    marker: str = "ink",
    sw: float = 2.8,
    dash: str = "",
    both: bool = False,
) -> str:
    ds = f' stroke-dasharray="{dash}"' if dash else ""
    ms = f' marker-start="url(#arr-{marker})"' if both else ""
    return (
        f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
        f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round"{ds}'
        f'{ms} marker-end="url(#arr-{marker})"/>'
    )


def takeaway_bar(
    y: float,
    left_bold: str,
    left_rest: str,
    right_text: str = "",
    accent: str = GREEN,
    bg: str = CREAM,
    h: float = 48,
) -> str:
    left_len = len(left_bold) + 1 + len(left_rest)
    right_w = (len(right_text) * 13.0 * 0.54 + 26) if right_text else 0.0
    avail_w = 932.0 - right_w
    est_14 = left_len * 14.2 * 0.50
    est_13 = left_len * 13.0 * 0.50
    parts = [
        f'<rect x="18" y="{y:.1f}" width="964" height="{h:.1f}" rx="9" fill="{bg}" stroke="{accent}" stroke-width="1.4"/>',
        f'<rect x="18" y="{y:.1f}" width="6" height="{h:.1f}" rx="3" fill="{accent}"/>',
    ]
    if est_14 <= avail_w:
        fs, rfs = 14.2, 13.0
        parts.append(
            f'<text x="36" y="{y + h * 0.62:.1f}" font-family="{SANS}" font-size="{fs}" fill="{INK}">'
            f'<tspan font-weight="700" fill="{accent}">{esc(left_bold)}</tspan> {esc(left_rest)}</text>'
        )
    elif est_13 <= avail_w:
        fs, rfs = 13.0, 12.2
        parts.append(
            f'<text x="36" y="{y + h * 0.62:.1f}" font-family="{SANS}" font-size="{fs}" fill="{INK}">'
            f'<tspan font-weight="700" fill="{accent}">{esc(left_bold)}</tspan> {esc(left_rest)}</text>'
        )
    else:
        # Clean 2-line wrap on left so text stays crisp and never collides with right_text
        fs, rfs = 12.8, 12.2
        max_c1 = max(24, int(avail_w / (fs * 0.50)) - len(left_bold) - 2)
        raw_words = left_rest.split()
        # Keep French non-breaking punctuation and units attached to previous token
        tokens: list[str] = []
        for w in raw_words:
            if tokens and (w in ("!", "?", ":", ";", "»", "°C", "°C.", "°C,", "%", "%.", "€", "€.") or w.startswith("°C")):
                tokens[-1] = tokens[-1] + "\u00A0" + w
            else:
                tokens.append(w)
        l1_words, l2_words, cur = [], [], 0
        for tok in tokens:
            if not l2_words and cur + len(tok) + (1 if l1_words else 0) <= max_c1:
                l1_words.append(tok)
                cur += len(tok) + (1 if len(l1_words) > 1 else 0)
            else:
                l2_words.append(tok)
        # Rebalance if line 2 is a short orphan stub
        while l2_words and len(" ".join(l2_words)) < 24 and len(l1_words) > 4:
            l2_words.insert(0, l1_words.pop())
        l1 = " ".join(l1_words)
        l2 = " ".join(l2_words)
        parts.append(
            f'<text x="36" y="{y + 20.0:.1f}" font-family="{SANS}" font-size="{fs}" fill="{INK}">'
            f'<tspan font-weight="700" fill="{accent}">{esc(left_bold)}</tspan> {esc(l1)}</text>'
        )
        if l2:
            parts.append(
                f'<text x="36" y="{y + 37.5:.1f}" font-family="{SANS}" font-size="{fs}" fill="{INK}">'
                f'{esc(l2)}</text>'
            )
    if right_text:
        parts.append(
            txt(968, y + h * 0.62, right_text, fs=rfs, fill=INK_SOFT, weight="600", anchor="end")
        )
    return "".join(parts)


def curve_path(pts: list[tuple[float, float]]) -> str:
    if not pts:
        return ""
    cmds = [f"M {pts[0][0]:.1f},{pts[0][1]:.1f}"]
    cmds.extend(f"L {x:.1f},{y:.1f}" for x, y in pts[1:])
    return " ".join(cmds)


def dim_h(x1: float, x2: float, y: float, label: str, color: str = INK_SOFT, fs: float = 13.5, above: bool = True) -> str:
    mx = (x1 + x2) / 2
    ty = y - 8 if above else y + 17
    return (
        f'<line x1="{x1:.1f}" y1="{y-5:.1f}" x2="{x1:.1f}" y2="{y+5:.1f}" stroke="{color}" stroke-width="1.6"/>'
        f'<line x1="{x2:.1f}" y1="{y-5:.1f}" x2="{x2:.1f}" y2="{y+5:.1f}" stroke="{color}" stroke-width="1.6"/>'
        f'<line x1="{x1:.1f}" y1="{y:.1f}" x2="{x2:.1f}" y2="{y:.1f}" stroke="{color}" stroke-width="1.6"/>'
        + txt(mx, ty, label, fs=fs, fill=color, weight="700", anchor="middle")
    )


def dim_v(x: float, y1: float, y2: float, label: str, color: str = INK_SOFT, fs: float = 13, right: bool = True) -> str:
    my = (y1 + y2) / 2
    tx = x + 9 if right else x - 9
    anc = "start" if right else "end"
    return (
        f'<line x1="{x-5:.1f}" y1="{y1:.1f}" x2="{x+5:.1f}" y2="{y1:.1f}" stroke="{color}" stroke-width="1.6"/>'
        f'<line x1="{x-5:.1f}" y1="{y2:.1f}" x2="{x+5:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="1.6"/>'
        f'<line x1="{x:.1f}" y1="{y1:.1f}" x2="{x:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="1.6"/>'
        + txt(tx, my + 4.5, label, fs=fs, fill=color, weight="700", anchor=anc)
    )


def sun_icon(cx: float, cy: float, r: float = 20, color: str = OCHRE) -> str:
    rays = []
    for k in range(8):
        a = k * math.pi / 4
        x1, y1 = cx + (r + 4) * math.cos(a), cy + (r + 4) * math.sin(a)
        x2, y2 = cx + (r + 11) * math.cos(a), cy + (r + 11) * math.sin(a)
        rays.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/>')
    return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#F8DF9C" stroke="{color}" stroke-width="2.2"/>' + "".join(rays)


def leaf_icon(cx: float, cy: float, scale: float = 1.0, rot: float = 0, fill: str = GREEN_LT, stroke: str = GREEN) -> str:
    return (
        f'<g transform="translate({cx:.1f},{cy:.1f}) rotate({rot}) scale({scale})">'
        f'<path d="M 0,18 C -16,10 -18,-10 0,-22 C 18,-10 16,10 0,18 Z" fill="{fill}" stroke="{stroke}" stroke-width="2"/>'
        f'<path d="M 0,22 L 0,-16 M 0,4 L -7,-2 M 0,-4 L 7,-9" fill="none" stroke="{stroke}" stroke-width="1.5" stroke-linecap="round"/>'
        f'</g>'
    )


# ===========================================================================
# GROUP 1 — THERMIQUE, ÉNERGIE & BÂTIMENT (11 plates)
# ===========================================================================

def plate_conductivite_thermique_lambda() -> str:
    parts = []
    # Top formula & physical principle strip
    parts.append(box(18, 18, 964, 108, fill=CARD, stroke=SLATE, sw=1.6))
    # Left 1m cube schematic
    parts.append(
        f'<g transform="translate(38,28)">'
        f'<polygon points="18,18 68,18 84,6 34,6" fill="{OCHRE_LT}" stroke="{INK}" stroke-width="1.6"/>'
        f'<rect x="18" y="18" width="50" height="50" fill="{CREAM}" stroke="{INK}" stroke-width="1.6"/>'
        f'<polygon points="68,18 84,6 84,56 68,68" fill="{UMBER_LT}" stroke="{INK}" stroke-width="1.6"/>'
        f'{txt(43, 48, "1 m", fs=13, fill=INK, weight="700", anchor="middle")}'
        f'{arrow(-6, 43, 15, 43, TERRA, "terra", sw=2.6)}'
        f'{arrow(86, 43, 108, 43, SLATE, "slate", sw=2.6)}'
        f'{txt(5, 84, "Chaud", fs=11.5, fill=TERRA, weight="700", anchor="middle")}'
        f'{txt(98, 84, "−1 °C", fs=11.5, fill=SLATE, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(txt(172, 58, "λ  [ W / (m·K) ]", fs=30, fill=INK, weight="700", serif=True))
    parts.append(txt(172, 86, "Flux de chaleur traversant 1 m de matériau pour 1 °C d'écart entre ses faces.", fs=15, fill=INK_SOFT))
    parts.append(txt(172, 108, "Plus λ est BAS, meilleur est l'isolant · Plus λ est ÉLEVÉ, plus la chaleur fuit vite.", fs=14.5, fill=GREEN, weight="700"))
    parts.append(pill(890, 56, "Meilleur isolant = λ bas", GREEN, GREEN_LT, fs=13, w=164))

    # Main comparative bar chart
    parts.append(box(18, 140, 964, 504, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 174, "Comparatif de conductivité thermique λ (échelle progressive)", fs=19, fill=INK, weight="700", serif=True))
    parts.append(txt(958, 174, "W/(m·K)", fs=14, fill=INK_SOFT, weight="700", anchor="end"))

    # Use piecewise visual scale so both 0.036 and 1.80 are clearly readable and honest
    materials = [
        ("Laine de bois · ouate · chanvre", "0,036 – 0,042", 0.039, GREEN, GREEN_LT, "hatch-insul", "Isolant performant"),
        ("Botte de paille (à plat)", "0,052", 0.052, GREEN_MID, GREEN_LT, "hatch-straw", "Biosourcé dense"),
        ("Bois résineux (sapin, douglas)", "0,12", 0.12, OCHRE, OCHRE_LT, "hatch-wood", "Structurel tempéré"),
        ("Terre-paille allégé", "0,20", 0.20, OCHRE, OCHRE_LT, "hatch-soil", "Correcteur thermique"),
        ("Brique creuse terre cuite", "0,45", 0.45, TERRA_MID, TERRA_LT, "hatch-concrete", "Peu isolant seul"),
        ("Béton armé · pierre massive", "1,40 – 2,00", 1.75, TERRA, TERRA_LT, "hatch-concrete", "40× plus conducteur !"),
    ]
    # Log-like mapping: x_bar = 315 + 435 * (log10(v / 0.025) / log10(2.2 / 0.025))
    def map_w(v: float) -> float:
        return 42.0 + 448.0 * (math.log10(v / 0.025) / math.log10(2.2 / 0.025))

    x0 = 315.0
    # Vertical subtle grid ticks
    for val, lbl in [(0.04, "0,04"), (0.10, "0,10"), (0.30, "0,30"), (1.00, "1,0"), (2.00, "2,0")]:
        gx = x0 + map_w(val)
        parts.append(f'<line x1="{gx:.1f}" y1="194" x2="{gx:.1f}" y2="604" stroke="{LINE}" stroke-width="1" stroke-dasharray="4 4"/>')
        parts.append(txt(gx, 624, lbl, fs=12.5, fill=INK_MUTE, weight="600", anchor="middle"))

    for i, (name, val_txt, v, col, bg, pat, note) in enumerate(materials):
        ry = 206 + i * 66
        bw = map_w(v)
        # Material swatch
        parts.append(box(38, ry + 4, 24, 38, fill=bg, stroke=col, sw=1.4, rx=4))
        parts.append(f'<rect x="38" y="{ry+4}" width="24" height="38" rx="4" fill="url(#{pat})"/>')
        parts.append(txt(72, ry + 20, name, fs=15, fill=INK, weight="700"))
        parts.append(txt(72, ry + 39, note, fs=13, fill=col, weight="600"))
        # Bar
        parts.append(f'<rect x="{x0:.1f}" y="{ry+8}" width="{bw:.1f}" height="30" rx="6" fill="{bg}" stroke="{col}" stroke-width="2"/>')
        parts.append(f'<rect x="{x0:.1f}" y="{ry+8}" width="{bw:.1f}" height="30" rx="6" fill="url(#{pat})" opacity="0.65"/>')
        # Value label right of bar
        parts.append(txt(x0 + bw + 12, ry + 29, val_txt, fs=15.5, fill=col, weight="700"))

    parts.append(
        takeaway_bar(
            656,
            "Repère terrain :",
            "1 cm de fibre de bois (λ = 0,04) isole autant que ~40 cm de béton plein (λ = 1,7).",
            "Unité : W/(m·K)",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_resistance_thermique_r() -> str:
    parts = []
    # Top formula visual banner
    parts.append(box(18, 18, 964, 108, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(40, 78, "R =", fs=36, fill=GREEN, weight="700", serif=True))
    # Fraction e / lambda
    parts.append(txt(206, 56, "e  (épaisseur en mètres)", fs=16.5, fill=INK, weight="700", anchor="middle"))
    parts.append(f'<line x1="126" y1="67" x2="288" y2="67" stroke="{INK}" stroke-width="2.4"/>')
    parts.append(txt(206, 90, "λ  (conductivité)", fs=16.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(312, 74, "[ m²·K / W ]", fs=20, fill=INK_SOFT, weight="600", serif=True))

    # Right rule: additive layers
    parts.append(box(456, 32, 508, 80, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=9))
    parts.append(txt(476, 59, "Plus R est ÉLEVÉ, mieux la paroi isole", fs=16.5, fill=GREEN, weight="700"))
    parts.append(txt(476, 84, "Les couches s'additionnent :  R_total = R_si + R₁ + R₂ + … + R_se", fs=14.5, fill=INK, weight="600"))
    parts.append(txt(476, 103, "(résistances superficielles d'air : R_si + R_se ≈ 0,17 m²·K/W en mur)", fs=12.5, fill=INK_SOFT))

    # Left panel: Concrete vs Insulated Wall
    parts.append(box(18, 140, 472, 502, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(254, 174, "Murs : même épaisseur (20 cm), 45× d'écart !", fs=18.5, fill=INK, weight="700", anchor="middle", serif=True))

    # Wall A: Concrete 20 cm
    parts.append(txt(44, 214, "Mur béton plein · 20 cm (λ = 1,75)", fs=14.5, fill=TERRA, weight="700"))
    parts.append(box(44, 226, 140, 128, fill="#DDD7CE", stroke=INK, sw=1.8, rx=4))
    parts.append('<rect x="44" y="226" width="140" height="128" rx="4" fill="url(#hatch-concrete)"/>')
    parts.append(dim_h(44, 184, 370, "0,20 m", INK_SOFT, fs=13, above=False))
    parts.append(arrow(200, 290, 260, 290, TERRA, "terra", sw=4.5))
    parts.append(txt(280, 272, "R = 0,20 / 1,75", fs=15, fill=INK_SOFT, weight="600"))
    parts.append(txt(280, 304, "R = 0,11", fs=28, fill=TERRA, weight="700", serif=True))
    parts.append(txt(280, 328, "Passoire thermique !", fs=13.5, fill=TERRA, weight="700"))

    # Divider
    parts.append(f'<line x1="42" y1="406" x2="466" y2="406" stroke="{LINE}" stroke-width="1.2"/>')

    # Wall B: Wood fiber 20 cm
    parts.append(txt(44, 436, "Mur isolé fibre de bois · 20 cm (λ = 0,040)", fs=14.5, fill=GREEN, weight="700"))
    parts.append(box(44, 448, 140, 128, fill=OCHRE_LT, stroke=GREEN, sw=2.0, rx=4))
    parts.append('<rect x="44" y="448" width="140" height="128" rx="4" fill="url(#hatch-insul)"/>')
    parts.append(dim_h(44, 184, 592, "0,20 m", GREEN, fs=13, above=False))
    parts.append(arrow(200, 512, 260, 512, GREEN, "green", sw=2.4, dash="5 4"))
    parts.append(txt(280, 494, "R = 0,20 / 0,040", fs=15, fill=INK_SOFT, weight="600"))
    parts.append(txt(280, 526, "R = 5,0", fs=28, fill=GREEN, weight="700", serif=True))
    parts.append(txt(280, 550, "✓ Objectif mur sobre", fs=13.5, fill=GREEN, weight="700"))

    # Right panel: Roof & Habitat Targets
    parts.append(box(508, 140, 474, 502, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(745, 174, "Objectifs d'un habitat sobre (climat tempéré)", fs=18.5, fill=INK, weight="700", anchor="middle", serif=True))

    # Mini house cutaway showing Roof, Wall, Floor targets
    parts.append(
        f'<g transform="translate(550,198)">'
        # Roof thick insulation
        f'<polygon points="195,12 22,124 44,154 195,58 346,154 368,124" fill="{OCHRE_LT}" stroke="{GREEN}" stroke-width="2.4"/>'
        f'<polygon points="195,12 22,124 44,154 195,58 346,154 368,124" fill="url(#hatch-insul)"/>'
        # Walls
        f'<rect x="52" y="150" width="32" height="145" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>'
        f'<rect x="306" y="150" width="32" height="145" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>'
        # Floor
        f'<rect x="52" y="295" width="286" height="28" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2"/>'
        # Interior warm space
        f'<polygon points="84,150 195,80 306,150 306,295 84,295" fill="{CREAM}" opacity="0.65"/>'
        # Labels anchored cleanly
        f'{pill(195, 22, "TOITURE : R ≥ 7 à 9", GREEN, "#FFFDF8", fs=14, w=186, h=30)}'
        f'{txt(195, 134, "~30–35 cm biosourcé", fs=14, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(195, 154, "(ouate / fibre de bois)", fs=13, fill=INK_SOFT, anchor="middle")}'
        f'{pill(195, 212, "MURS : R ≥ 4 à 5", OCHRE, "#FFFDF8", fs=14, w=164, h=30)}'
        f'{txt(195, 246, "~16–20 cm isolant ou botte paille (R ≈ 6,9)", fs=13, fill=INK_SOFT, anchor="middle")}'
        f'{pill(195, 310, "SOL / DALLE : R ≥ 3 à 4", SLATE, "#FFFDF8", fs=13.5, w=194, h=28)}'
        f'</g>'
    )
    # Bottom note inside right panel
    parts.append(box(534, 542, 422, 80, fill=OCHRE_LT, stroke=OCHRE, sw=1.4, rx=8))
    parts.append(txt(552, 569, "Exemple botte de paille sur chant / à plat :", fs=14.5, fill=OCHRE, weight="700"))
    parts.append(txt(552, 592, "e = 0,36 m · λ = 0,052  →  R = 0,36 / 0,052 ≈ 6,9 m²·K/W", fs=14, fill=INK, weight="600"))
    parts.append(txt(552, 611, "À la fois isolant, peu carboné et très déphasant.", fs=13, fill=INK_SOFT))

    parts.append(
        takeaway_bar(
            656,
            "Priorité n° 1 :",
            "isoler d'abord la toiture (30 % des pertes), puis les murs (25 %) et les menuiseries.",
            "R = e / λ",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_coefficient_transmission_u() -> str:
    parts = []
    # Top formula panel
    parts.append(box(18, 18, 964, 100, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(42, 72, "U = 1 / R_total", fs=29, fill=SLATE, weight="700", serif=True))
    parts.append(txt(288, 72, "[ W / (m²·K) ]", fs=19, fill=INK_SOFT, weight="600", serif=True))
    parts.append(txt(448, 55, "Puissance thermique (Watts) qui fuit à travers 1 m² de paroi", fs=15.5, fill=INK, weight="700"))
    parts.append(txt(448, 80, "pour 1 °C d'écart entre l'intérieur et l'extérieur.", fs=15, fill=INK_SOFT))
    parts.append(txt(448, 102, "Plus U est FAIBLE, moins la chaleur s'échappe (inverse de R).", fs=14.5, fill=GREEN, weight="700"))

    # Main visual: 5 wall/window cross-sections with proportional heat loss arrows at ΔT = 20 °C
    parts.append(box(18, 132, 964, 510, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 166, "Comparatif des déperditions pour ΔT = 20 °C (20 °C intérieur / 0 °C extérieur)", fs=19, fill=INK, weight="700", serif=True))
    parts.append(pill(145, 200, "INTÉRIEUR  20 °C", TERRA, TERRA_LT, fs=13, w=150, h=26))
    parts.append(pill(865, 200, "EXTÉRIEUR  0 °C", SLATE, SLATE_LT, fs=13, w=144, h=26))

    rows = [
        ("Simple vitrage ancien", "Uw ≈ 5,8", "116 W / m²", 5.8, TERRA, TERRA_LT, 1),
        ("Double vitrage ancien", "Uw ≈ 2,8", "56 W / m²", 2.8, TERRA_MID, TERRA_LT, 2),
        ("Bon double vitrage (réf.)", "Uw ≤ 1,3", "26 W / m²", 1.3, OCHRE, OCHRE_LT, 2),
        ("Triple vitrage performant", "Uw ≈ 0,8", "16 W / m²", 0.8, GREEN_MID, GREEN_LT, 3),
        ("Mur isolé biosourcé (R = 5)", "U = 0,20", "4 W / m²", 0.2, GREEN, GREEN_LT, 0),
    ]

    for i, (title, u_lbl, w_lbl, u_val, col, bg, panes) in enumerate(rows):
        ry = 228 + i * 80
        # Label column
        parts.append(txt(42, ry + 26, title, fs=15.5, fill=INK, weight="700"))
        parts.append(txt(42, ry + 48, u_lbl + " W/(m²·K)", fs=14, fill=col, weight="700"))

        # Glazing or wall cross-section at x=300..365
        if panes > 0:
            parts.append(box(296, ry + 4, 70, 56, fill="#F3F7F9", stroke=INK_SOFT, sw=1.2, rx=4))
            xs = [331] if panes == 1 else ([316, 346] if panes == 2 else [310, 331, 352])
            for gx in xs:
                parts.append(f'<rect x="{gx-3}" y="{ry+8}" width="6" height="48" fill="{SLATE_MID}" stroke="{SLATE}" stroke-width="1"/>')
        else:
            parts.append(box(296, ry + 4, 70, 56, fill=OCHRE_LT, stroke=GREEN, sw=1.8, rx=4))
            parts.append(f'<rect x="296" y="{ry+4}" width="70" height="56" rx="4" fill="url(#hatch-insul)"/>')

        # Proportional flux bar/arrow from x=390
        max_len = 420.0
        alen = max(18.0, (u_val / 5.8) * max_len)
        sw_arrow = max(3.5, min(14.0, u_val * 2.4))
        parts.append(
            f'<rect x="392" y="{ry + 32 - sw_arrow/2:.1f}" width="{alen:.1f}" height="{sw_arrow:.1f}" '
            f'rx="{sw_arrow/2:.1f}" fill="{col}" opacity="0.88"/>'
        )
        # Arrow tip
        tx = 392 + alen
        ty = ry + 32
        tip = max(7.0, sw_arrow * 0.85)
        parts.append(f'<polygon points="{tx-2:.1f},{ty-tip:.1f} {tx+tip*1.4:.1f},{ty:.1f} {tx-2:.1f},{ty+tip:.1f}" fill="{col}"/>')
        # Power label
        parts.append(txt(tx + tip * 1.4 + 14, ty + 6, f"− {w_lbl}", fs=16, fill=col, weight="700"))

    parts.append(
        takeaway_bar(
            656,
            "Repère fenêtres :",
            "Uw (window) inclut vitrage (Ug) + cadre (Uf) ; viser Uw ≤ 1,3 W/(m²·K) en double vitrage.",
            "Flux = U × S × ΔT",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_dephasage_thermique() -> str:
    parts = []
    # Main graph container
    parts.append(box(18, 18, 964, 526, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Onde de chaleur estivale sur 24 heures : léger vs isolant dense", fs=20.5, fill=INK, weight="700", serif=True))

    # Clean single-row legend right under title (zero overlap!)
    leg_items = [
        (42, TERRA, "", "Extérieur (pic 35 °C à 14 h)"),
        (304, OCHRE, "7 4", "Laine légère : ~4 h (pic 18 h)"),
        (566, GREEN, "", "Fibre de bois / paille : ~12 h (pic 2 h)"),
    ]
    for lx, col, dash, lbl in leg_items:
        ds = f' stroke-dasharray="{dash}"' if dash else ""
        parts.append(f'<line x1="{lx}" y1="76" x2="{lx+28}" y2="76" stroke="{col}" stroke-width="3.6"{ds}/>')
        parts.append(txt(lx + 36, 81, lbl, fs=13.5, fill=INK, weight="600"))

    # Plot coordinates: t in [6, 30] hours (6h -> 14h -> 22h -> 2h -> 6h)
    px1, px2 = 86.0, 946.0
    py1, py2 = 104.0, 492.0  # y: 40°C at py1, 14°C at py2

    def tx(hr: float) -> float:
        return px1 + ((hr - 6.0) / 24.0) * (px2 - px1)

    def ty(temp: float) -> float:
        return py2 - ((temp - 14.0) / 26.0) * (py2 - py1)

    # Night ventilation shading (22h to 30h = 6h next morning)
    nx1, nx2 = tx(22.0), tx(30.0)
    parts.append(f'<rect x="{nx1:.1f}" y="{py1:.1f}" width="{nx2 - nx1:.1f}" height="{py2 - py1:.1f}" fill="{SLATE_LT}" opacity="0.62"/>')
    parts.append(txt((nx1 + nx2) / 2, ty(33.2), "Fraîcheur nocturne", fs=14, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt((nx1 + nx2) / 2, ty(31.6), "Ventilation possible", fs=12.5, fill=SLATE, anchor="middle"))

    # Comfort zone band (20-26 °C)
    parts.append(f'<rect x="{px1:.1f}" y="{ty(26):.1f}" width="{px2 - px1:.1f}" height="{ty(20) - ty(26):.1f}" fill="{GREEN_LT}" opacity="0.52"/>')

    # Horizontal grid lines (temperature)
    for deg in [15, 20, 25, 30, 35]:
        gy = ty(deg)
        parts.append(f'<line x1="{px1:.1f}" y1="{gy:.1f}" x2="{px2:.1f}" y2="{gy:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px1 - 10, gy + 5, f"{deg} °C", fs=13, fill=INK_SOFT, weight="600", anchor="end"))

    # Vertical time ticks
    for hr, lbl in [(6, "6 h"), (10, "10 h"), (14, "14 h"), (18, "18 h"), (22, "22 h"), (26, "2 h"), (30, "6 h")]:
        gx = tx(hr)
        parts.append(f'<line x1="{gx:.1f}" y1="{py1:.1f}" x2="{gx:.1f}" y2="{py2:.1f}" stroke="{LINE}" stroke-width="1" opacity="0.6"/>')
        parts.append(txt(gx, py2 + 22, lbl, fs=13.5, fill=INK_SOFT, weight="600", anchor="middle"))

    # Axes
    parts.append(f'<line x1="{px1:.1f}" y1="{py1:.1f}" x2="{px1:.1f}" y2="{py2:.1f}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1:.1f}" y1="{py2:.1f}" x2="{px2:.1f}" y2="{py2:.1f}" stroke="{INK}" stroke-width="2"/>')

    # Compute exact sinusoids
    hrs = [6.0 + k * 0.25 for k in range(97)]
    ext_pts = [(tx(h), ty(25.5 + 9.5 * math.cos(2 * math.pi * (h - 14.0) / 24.0))) for h in hrs]
    lgt_pts = [(tx(h), ty(25.2 + 5.2 * math.cos(2 * math.pi * (h - 18.0) / 24.0))) for h in hrs]
    dns_pts = [(tx(h), ty(22.6 + 1.9 * math.cos(2 * math.pi * (h - 26.0) / 24.0))) for h in hrs]

    parts.append(f'<path d="{curve_path(ext_pts)}" fill="none" stroke="{TERRA}" stroke-width="3.6"/>')
    parts.append(f'<path d="{curve_path(lgt_pts)}" fill="none" stroke="{OCHRE}" stroke-width="3.4" stroke-dasharray="8 5"/>')
    parts.append(f'<path d="{curve_path(dns_pts)}" fill="none" stroke="{GREEN}" stroke-width="4.0"/>')

    # Clean comfort pill clear of lines
    parts.append(pill(tx(14.0), ty(22.6), "Zone de confort (20–26 °C)", GREEN, "#FFFDF8", fs=12.5, w=182, h=24))

    # Peak dots & phase-shift arrow
    p_ext = (tx(14.0), ty(35.0))
    p_lgt = (tx(18.0), ty(30.4))
    p_dns = (tx(26.0), ty(24.5))
    parts.append(sun_icon(p_ext[0] - 46, p_ext[1] + 6, r=13, color=TERRA))
    parts.append(f'<circle cx="{p_ext[0]:.1f}" cy="{p_ext[1]:.1f}" r="6" fill="{TERRA}" stroke="#fff" stroke-width="2"/>')
    parts.append(txt(p_ext[0] + 10, p_ext[1] - 4, "Pic 35 °C (14 h)", fs=13.5, fill=TERRA, weight="700"))

    parts.append(f'<circle cx="{p_lgt[0]:.1f}" cy="{p_lgt[1]:.1f}" r="6" fill="{OCHRE}" stroke="#fff" stroke-width="2"/>')
    parts.append(txt(p_lgt[0] + 12, p_lgt[1] - 4, "Surchauffe 30 °C (18 h)", fs=13.5, fill=OCHRE, weight="700"))

    parts.append(f'<circle cx="{p_dns[0]:.1f}" cy="{p_dns[1]:.1f}" r="6.5" fill="{GREEN}" stroke="#fff" stroke-width="2"/>')
    parts.append(txt(p_dns[0], p_dns[1] - 14, "Pic amorti 24,5 °C (2 h)", fs=14, fill=GREEN, weight="700", anchor="middle"))

    # Horizontal 12h phase-shift dimension cleanly near top
    parts.append(f'<line x1="{p_ext[0]:.1f}" y1="{p_ext[1]-8:.1f}" x2="{p_ext[0]:.1f}" y2="{ty(38.2):.1f}" stroke="{GREEN}" stroke-width="1.4" stroke-dasharray="3 3"/>')
    parts.append(f'<line x1="{p_dns[0]:.1f}" y1="{p_dns[1]-26:.1f}" x2="{p_dns[0]:.1f}" y2="{ty(38.2):.1f}" stroke="{GREEN}" stroke-width="1.4" stroke-dasharray="3 3"/>')
    parts.append(arrow(p_ext[0] + 4, ty(37.9), p_dns[0] - 4, ty(37.9), GREEN, "green", sw=2.6, both=True))
    parts.append(pill((p_ext[0] + p_dns[0]) / 2, ty(37.9), "Déphasage : 10 à 14 h", GREEN, "#FFFDF8", fs=14, w=186, h=28))

    # Bottom 3 material cards
    cards = [
        ("Laine minérale légère", "3 – 5 h", "Faible densité (15–30 kg/m³)", TERRA, TERRA_LT),
        ("Ouate de cellulose", "10 – 12 h", "50–60 kg/m³ · forte chaleur spéc.", GREEN_MID, GREEN_LT),
        ("Fibre de bois / paille", "12 – 14 h", "55–160 kg/m³ · confort d'été optimal", GREEN, GREEN_LT),
    ]
    for i, (t, hrs_s, desc, col, bg) in enumerate(cards):
        cx = 18 + i * 326
        parts.append(box(cx, 558, 312, 84, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(cx + 16, 586, t, fs=14.8, fill=col, weight="700"))
        parts.append(txt(cx + 296, 586, hrs_s, fs=17.5, fill=col, weight="700", anchor="end", serif=True))
        parts.append(txt(cx + 16, 616, desc, fs=13, fill=INK_SOFT))

    parts.append(
        takeaway_bar(
            656,
            "Double effet :",
            "un isolant dense retarde l'onde de chaleur jusqu'à la nuit ET amortit fortement son amplitude.",
            "Confort d'été",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_perspirance_regle_5_1() -> str:
    parts = []
    # Top architectural wall cross-section
    parts.append(box(18, 18, 964, 412, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 46, "Paroi perspirante : la vapeur sort de plus en plus facilement vers l'extérieur", fs=19.5, fill=INK, weight="700", serif=True))

    # Interior & Exterior side panels FIRST so arrows render cleanly on top!
    parts.append(box(36, 86, 146, 286, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=8))
    parts.append(txt(109, 118, "INTÉRIEUR", fs=15, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(109, 142, "20 °C · 60 % HR", fs=14, fill=INK, weight="600", anchor="middle"))
    parts.append(txt(109, 166, "Pression de", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(109, 184, "vapeur élevée", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(pill(109, 344, "Face freinée", TERRA, "#FFFDF8", fs=12.5, w=118, h=26))

    parts.append(box(756, 86, 208, 286, fill=SLATE_LT, stroke=SLATE, sw=1.4, rx=8))
    parts.append(txt(860, 118, "EXTÉRIEUR", fs=15, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(860, 142, "0 °C · air libre", fs=14, fill=INK, weight="600", anchor="middle"))
    parts.append(txt(860, 178, "Vapeur évacuée", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(860, 198, "sans condensation", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(pill(860, 344, "Face très ouverte", GREEN, "#FFFDF8", fs=12.5, w=146, h=26))

    # 6 Wall Layers x=194..744
    layers = [
        (194, 66, "Enduit", "terre/chaux", "Sd ≈ 0,2 m", UMBER_LT, UMBER, ""),
        (260, 36, "Frein-", "vapeur", "Sd = 2–10 m", TERRA_LT, TERRA, ""),
        (296, 272, "Isolant biosourcé", "fibre de bois · chanvre · paille", "μ ≈ 2–5 · Sd ≈ 0,6 m", OCHRE_LT, OCHRE, "hatch-insul"),
        (568, 44, "HPV", "Sd<0,1", "Sd < 0,1 m", GREEN_LT, GREEN, ""),
        (612, 62, "Lame", "d'air", "ventilée", SLATE_LT, SLATE, ""),
        (674, 70, "Bardage", "bois", "protection", UMBER_LT, UMBER, "hatch-wood"),
    ]
    for lx, lw, l1, l2, sd_s, bg, col, pat in layers:
        parts.append(f'<rect x="{lx}" y="94" width="{lw}" height="276" fill="{bg}" stroke="{col}" stroke-width="1.8"/>')
        if pat:
            parts.append(f'<rect x="{lx}" y="94" width="{lw}" height="276" fill="url(#{pat})"/>')
        cx = lx + lw / 2
        if lw >= 100:
            parts.append(txt(cx, 138, l1, fs=17, fill=INK, weight="700", anchor="middle", serif=True))
            parts.append(txt(cx, 160, l2, fs=13.5, fill=INK_SOFT, anchor="middle"))
            parts.append(pill(cx, 342, sd_s, col, "#FFFDF8", fs=13, w=164, h=26))
        else:
            parts.append(txt(cx, 394, l1, fs=12.5, fill=col, weight="700", anchor="middle"))
            parts.append(txt(cx, 412, l2, fs=11.5, fill=INK_SOFT, anchor="middle"))

    # Callout badges cleanly positioned above thin membranes
    parts.append(pill(278, 72, "Frein-vapeur · Sd 2–10 m", TERRA, TERRA_LT, fs=12.5, w=178, h=24))
    parts.append(pill(590, 72, "Pare-pluie HPV · Sd < 0,1 m", GREEN, GREEN_LT, fs=12.5, w=194, h=24))

    # Vapor arrows migrating smoothly left -> right ON TOP of exterior panel
    for ay in [218, 258, 298]:
        parts.append(arrow(144, ay, 254, ay, TERRA, "terra", sw=4.2))
        parts.append(arrow(302, ay, 562, ay, SLATE, "slate", sw=2.4, dash="6 4"))
        parts.append(arrow(618, ay, 816, ay, GREEN, "green", sw=2.8))

    # Bottom split: 5:1 Ratio Bar Chart (left) vs Danger Error Box (right)
    parts.append(box(18, 444, 540, 198, fill=CARD, stroke=GREEN, sw=1.6))
    parts.append(txt(40, 476, "Règle pratique 5 : 1  (Sd = μ × épaisseur)", fs=18, fill=GREEN, weight="700", serif=True))
    parts.append(txt(40, 500, "Sd intérieur ≥ 5 × Sd extérieur  (souvent 20× à 50× en pratique)", fs=14, fill=INK_SOFT, weight="600"))
    # Stepped visual bars cleanly sized to fit inside x=558!
    bars = [
        ("Intérieur : frein-vapeur", "Sd = 5,0 m", 216, TERRA, TERRA_LT),
        ("Cœur : isolant fibre de bois", "Sd = 0,6 m", 82, OCHRE, OCHRE_LT),
        ("Extérieur : pare-pluie HPV", "Sd = 0,05 m", 24, GREEN, GREEN_LT),
    ]
    for i, (lbl, val, bw, col, bg) in enumerate(bars):
        by = 520 + i * 38
        parts.append(txt(40, by + 20, lbl, fs=13.5, fill=INK, weight="600"))
        parts.append(f'<rect x="236" y="{by+3}" width="{bw}" height="24" rx="5" fill="{bg}" stroke="{col}" stroke-width="1.8"/>')
        parts.append(txt(246 + bw, by + 20, val, fs=13.5, fill=col, weight="700"))

    # Right warning card
    parts.append(box(574, 444, 408, 198, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(txt(596, 478, "✗ Erreur fatale : inverser la règle", fs=18, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        596, 510,
        [
            "Enduit ciment, polystyrène ou peinture étanche",
            "côté extérieur (Sd élevé) sur mur ancien :",
            "• La vapeur reste bloquée contre la face froide",
            "• Condensation liquide au cœur du mur",
            "• Pourriture des bois d'ossature & moisissures.",
        ],
        fs=14, lh=23, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Définition Sd :",
            "épaisseur d'air immobile offrant la même résistance vapeur (Sd = μ × e).",
            "HPV = Haute Perméabilité",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_pont_thermique() -> str:
    parts = []
    # Left panel: Thermal bridge (ITI interrupted by concrete slab)
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(255, 48, "✗  AVEC PONT THERMIQUE (ITI interrompue)", TERRA, TERRA_LT, fs=14, w=368, h=30))

    # Cutaway coordinates
    # Exterior masonry wall x=62..132, Interior insulation x=132..192 (broken at slab y=254..316!)
    parts.append(txt(96, 98, "EXTÉRIEUR 0 °C", fs=13, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(340, 98, "INTÉRIEUR 20 °C", fs=13, fill=TERRA, weight="700", anchor="middle"))

    # Exterior wall (concrete/masonry)
    parts.append(f'<rect x="64" y="114" width="76" height="350" fill="#D8D1C6" stroke="{INK}" stroke-width="1.8"/>')
    parts.append('<rect x="64" y="114" width="76" height="350" fill="url(#hatch-concrete)"/>')
    # Concrete slab cutting RIGHT THROUGH insulation to exterior wall!
    parts.append(f'<rect x="64" y="256" width="388" height="58" fill="#C9C1B4" stroke="{INK}" stroke-width="2"/>')
    parts.append('<rect x="64" y="256" width="388" height="58" fill="url(#hatch-concrete)"/>')
    parts.append(txt(312, 290, "Dalle béton non isolée (conductrice)", fs=14, fill=INK, weight="700", anchor="middle"))

    # Upper & lower interior insulation (interrupted!)
    parts.append(f'<rect x="140" y="114" width="56" height="142" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.6"/>')
    parts.append('<rect x="140" y="114" width="56" height="142" fill="url(#hatch-insul)"/>')
    parts.append(f'<rect x="140" y="314" width="56" height="150" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.6"/>')
    parts.append('<rect x="140" y="314" width="56" height="150" fill="url(#hatch-insul)"/>')

    # Cold spot glow at wall-slab interior junction + mold dots
    parts.append(f'<circle cx="196" cy="256" r="24" fill="{SLATE}" opacity="0.26"/>')
    parts.append(f'<circle cx="196" cy="314" r="24" fill="{SLATE}" opacity="0.26"/>')
    for mx, my in [(204, 246), (214, 250), (206, 322), (216, 326), (224, 320)]:
        parts.append(f'<circle cx="{mx}" cy="{my}" r="3.2" fill="#474E42"/>')

    # Escaping heat arrows plunging through the slab junction!
    parts.append(f'<path d="M 300,224 Q 212,248 164,272 L 50,272" fill="none" stroke="{TERRA}" stroke-width="4" marker-end="url(#arr-terra)"/>')
    parts.append(f'<path d="M 300,348 Q 212,324 164,298 L 50,298" fill="none" stroke="{TERRA}" stroke-width="4" marker-end="url(#arr-terra)"/>')
    parts.append(txt(242, 198, "Angle froid 10–12 °C", fs=14, fill=SLATE, weight="700"))
    parts.append(txt(242, 217, "→ condensation & moisissures", fs=13.5, fill=TERRA, weight="700"))
    parts.append(txt(242, 392, "Fuite directe de chaleur", fs=14, fill=TERRA, weight="700"))
    parts.append(txt(242, 412, "par l'interruption d'isolant", fs=13.5, fill=INK_SOFT))

    # 4 classic bridge spots box
    parts.append(box(38, 488, 434, 134, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=8))
    parts.append(txt(56, 514, "Les 4 zones critiques d'un bâtiment :", fs=14.5, fill=TERRA, weight="700"))
    parts.append(lines_txt(
        56, 540,
        [
            "1. Jonction dalle béton / mur extérieur",
            "2. Linteaux et poteaux en béton armé",
            "3. Tableaux et encadrements de fenêtres",
            "4. Montants d'ossature traversants sans rupture.",
        ],
        fs=13.8, lh=21, fill=INK,
    ))

    # Right panel: Continuous Exterior Insulation (ITE)
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(745, 48, "✓  SANS PONT THERMIQUE (ITE continue)", GREEN, GREEN_LT, fs=14, w=360, h=30))

    parts.append(txt(588, 98, "EXTÉRIEUR 0 °C", fs=13, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(830, 98, "INTÉRIEUR 20 °C", fs=13, fill=GREEN, weight="700", anchor="middle"))

    # Continuous exterior insulation wrapping EVERYTHING
    parts.append(f'<rect x="554" y="114" width="70" height="350" fill="{OCHRE_LT}" stroke="{GREEN}" stroke-width="2.2"/>')
    parts.append('<rect x="554" y="114" width="70" height="350" fill="url(#hatch-insul)"/>')
    parts.append(txt(589, 286, "ITE", fs=16, fill=GREEN, weight="700", anchor="middle"))

    # Masonry wall INSIDE warm envelope
    parts.append(f'<rect x="624" y="114" width="76" height="350" fill="#E3DDD3" stroke="{INK}" stroke-width="1.8"/>')
    parts.append('<rect x="624" y="114" width="76" height="350" fill="url(#hatch-concrete)"/>')
    # Concrete slab protected by continuous exterior coat
    parts.append(f'<rect x="624" y="256" width="318" height="58" fill="#DBD4C9" stroke="{INK}" stroke-width="1.8"/>')
    parts.append('<rect x="624" y="256" width="318" height="58" fill="url(#hatch-concrete)"/>')
    parts.append(txt(818, 290, "Dalle gardée au chaud (inertie !)", fs=14, fill=GREEN, weight="700", anchor="middle"))

    # Blocked heat waves / warm corner
    parts.append(f'<circle cx="702" cy="256" r="18" fill="{GREEN}" opacity="0.22"/>')
    parts.append(txt(726, 200, "Paroi intérieure chaude", fs=14.5, fill=GREEN, weight="700"))
    parts.append(txt(726, 220, "18,5 °C — aucune condensation", fs=13.5, fill=INK_SOFT))
    parts.append(arrow(670, 388, 632, 388, GREEN, "green", sw=2.6, dash="4 3"))
    parts.append(txt(726, 382, "Manteau isolant continu", fs=14.5, fill=GREEN, weight="700"))
    parts.append(txt(726, 402, "de la fondation à la toiture", fs=13.5, fill=INK_SOFT))

    # Solution summary box
    parts.append(box(528, 488, 434, 134, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=8))
    parts.append(txt(546, 514, "Comment supprimer les ponts thermiques :", fs=14.5, fill=GREEN, weight="700"))
    parts.append(lines_txt(
        546, 540,
        [
            "• Isoler par l'extérieur (ITE) en continu",
            "• En ossature bois : ajouter un isolant extérieur",
            "  continu (fibre de bois) devant les montants",
            "• Poser les fenêtres au nu de l'isolant.",
        ],
        fs=13.8, lh=21, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Double risque :",
            "un pont thermique cause 10 à 25 % de surconsommation ET crée des points froids à moisissures.",
            "Enveloppe continue",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_inertie_thermique_bati() -> str:
    parts = []
    # Top split: Summer night purge vs Winter sun/stove storage
    parts.append(box(18, 18, 474, 274, fill=CARD, stroke=SLATE, sw=1.6))
    parts.append(pill(148, 46, "ÉTÉ · STOCKAGE FRAÎCHEUR", SLATE, SLATE_LT, fs=13.5, w=230, h=28))
    # House section (heavy inner wall + ITE)
    parts.append(
        f'<g transform="translate(46,72)">'
        f'<rect x="10" y="34" width="22" height="148" fill="{OCHRE_LT}" stroke="{GREEN}" stroke-width="1.6"/>'
        f'<rect x="32" y="34" width="38" height="148" fill="#C9B8A3" stroke="{INK}" stroke-width="1.8"/>'
        f'<rect x="32" y="156" width="212" height="26" fill="#C9B8A3" stroke="{INK}" stroke-width="1.8"/>'
        f'<rect x="206" y="34" width="38" height="148" fill="#C9B8A3" stroke="{INK}" stroke-width="1.8"/>'
        f'<rect x="244" y="34" width="22" height="148" fill="{OCHRE_LT}" stroke="{GREEN}" stroke-width="1.6"/>'
        f'<polygon points="4,34 138,0 272,34" fill="{UMBER_LT}" stroke="{INK}" stroke-width="1.8"/>'
        # Cool night breeze arrows entering and charging heavy walls
        f'{arrow(-12, 92, 92, 92, SLATE, "slate", sw=3)}'
        f'{arrow(102, 98, 72, 130, SLATE, "slate", sw=2.4, dash="4 3")}'
        f'{arrow(160, 98, 200, 130, SLATE, "slate", sw=2.4, dash="4 3")}'
        f'{txt(138, 74, "Ventilation nuit", fs=13, fill=SLATE, weight="700", anchor="middle")}'
        f'{txt(138, 174, "Dalle & murs lourds (frais)", fs=12.5, fill=INK, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(lines_txt(
        336, 108,
        [
            "La nuit : les murs",
            "lourds se refroidissent.",
            "",
            "Le jour : ils absorbent",
            "la chaleur ambiante",
            "sans climatisation.",
        ],
        fs=13.5, lh=20, fill=INK_SOFT,
    ))

    parts.append(box(508, 18, 474, 274, fill=CARD, stroke=OCHRE, sw=1.6))
    parts.append(pill(652, 46, "HIVER · STOCKAGE SOLEIL & POÊLE", OCHRE, OCHRE_LT, fs=13.5, w=264, h=28))
    parts.append(
        f'<g transform="translate(534,72)">'
        f'{sun_icon(24, 34, r=14, color=OCHRE)}'
        # Low winter sun rays hitting floor slab
        f'{arrow(42, 48, 134, 150, OCHRE, "ochre", sw=3)}'
        f'<rect x="70" y="34" width="194" height="148" fill="{CREAM}" opacity="0.5" stroke="{INK}" stroke-width="1.6"/>'
        f'<rect x="70" y="156" width="194" height="26" fill="#C9A882" stroke="{TERRA}" stroke-width="2"/>'
        f'<rect x="234" y="34" width="30" height="148" fill="#C9A882" stroke="{TERRA}" stroke-width="1.8"/>'
        f'<rect x="264" y="34" width="20" height="148" fill="{OCHRE_LT}" stroke="{GREEN}" stroke-width="1.6"/>'
        # Little stove radiating
        f'<rect x="190" y="116" width="26" height="38" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="1.4"/>'
        f'{txt(166, 174, "Masse chaude rayonnante", fs=12.5, fill=INK, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(lines_txt(
        828, 108,
        [
            "Le jour : soleil bas",
            "et flambée chargent",
            "pierre, bauge, dalle.",
            "",
            "La nuit : restitution",
            "douce et stable.",
        ],
        fs=13.5, lh=20, fill=INK_SOFT,
    ))

    # Bottom graph: 24h indoor temperature smoothing
    parts.append(box(18, 306, 964, 336, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 338, "Effet tampon sur la température intérieure (journée d'été contrastée)", fs=18.5, fill=INK, weight="700", serif=True))

    # Inline legend
    for idx, (col, dash, lbl) in enumerate([
        (INK_MUTE, "4 4", "Extérieur (10 ↔ 34 °C)"),
        (TERRA, "7 4", "Faible inertie (ossature légère)"),
        (GREEN, "", "Forte inertie (pierre / terre isolée)"),
    ]):
        lx = 46 + idx * 290
        ds = f' stroke-dasharray="{dash}"' if dash else ""
        parts.append(f'<line x1="{lx}" y1="362" x2="{lx+30}" y2="362" stroke="{col}" stroke-width="3.2"{ds}/>')
        parts.append(txt(lx + 38, 367, lbl, fs=13.5, fill=INK, weight="600"))

    px1, px2, py1, py2 = 84.0, 954.0, 388.0, 598.0
    def gx(h: float) -> float: return px1 + (h / 24.0) * (px2 - px1)
    def gy(t: float) -> float: return py2 - ((t - 8.0) / 28.0) * (py2 - py1)

    for deg in [10, 15, 20, 25, 30, 35]:
        y = gy(deg)
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px1 - 10, y + 4.5, f"{deg} °C", fs=12.5, fill=INK_SOFT, anchor="end"))
    for h in [0, 4, 8, 12, 16, 20, 24]:
        x = gx(h)
        parts.append(txt(x, py2 + 20, f"{h} h", fs=12.5, fill=INK_SOFT, anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="1.8"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="1.8"/>')

    hs = [k * 0.25 for k in range(97)]
    ext = [(gx(h), gy(22 + 12 * math.cos(2 * math.pi * (h - 15) / 24))) for h in hs]
    low = [(gx(h), gy(23 + 6.5 * math.cos(2 * math.pi * (h - 16.5) / 24))) for h in hs]
    hi = [(gx(h), gy(21.5 + 1.5 * math.cos(2 * math.pi * (h - 19) / 24))) for h in hs]

    parts.append(f'<path d="{curve_path(ext)}" fill="none" stroke="{INK_MUTE}" stroke-width="2.2" stroke-dasharray="4 4"/>')
    parts.append(f'<path d="{curve_path(low)}" fill="none" stroke="{TERRA}" stroke-width="3.2" stroke-dasharray="8 4"/>')
    parts.append(f'<path d="{curve_path(hi)}" fill="none" stroke="{GREEN}" stroke-width="4"/>')
    parts.append(pill(gx(15), gy(21.5) - 24, "Écart lissé : ±1,5 °C seulement", GREEN, GREEN_LT, fs=13, w=210, h=26))

    parts.append(
        takeaway_bar(
            656,
            "Règle d'or :",
            "la masse lourde (pierre, terre crue, bauge, dalle) doit être placée À L'INTÉRIEUR de l'isolant.",
            "Inertie ≠ Isolation",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_vmc_simple_double_flux() -> str:
    parts = []
    # Left panel: Simple Flux
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(pill(255, 48, "VMC SIMPLE FLUX (extraction seule)", OCHRE, OCHRE_LT, fs=14.5, w=326, h=30))

    # Simple-flux house schematic
    parts.append(
        f'<g transform="translate(48,96)">'
        f'<polygon points="0,84 206,8 412,84" fill="{UMBER_LT}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="24" y="84" width="364" height="236" fill="{CREAM}" stroke="{INK}" stroke-width="2"/>'
        # Room divider with door undercut
        f'<line x1="206" y1="84" x2="206" y2="294" stroke="{INK}" stroke-width="2"/>'
        f'{txt(115, 114, "Pièces sèches", fs=14.5, fill=SLATE, weight="700", anchor="middle")}'
        f'{txt(115, 134, "(salon, chambres)", fs=13, fill=INK_SOFT, anchor="middle")}'
        f'{txt(296, 114, "Pièces humides", fs=14.5, fill=TERRA, weight="700", anchor="middle")}'
        f'{txt(296, 134, "(cuisine, SDB, WC)", fs=13, fill=INK_SOFT, anchor="middle")}'
        # Window trickle vent left
        f'<rect x="18" y="166" width="12" height="44" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2"/>'
        f'{arrow(-22, 188, 96, 188, SLATE, "slate", sw=3.6)}'
        f'{txt(36, 232, "Air froid 0 °C", fs=13.5, fill=SLATE, weight="700")}'
        f'{txt(36, 250, "(entrées fenêtres)", fs=12.5, fill=INK_SOFT)}'
        # Sweep under door
        f'{arrow(132, 306, 268, 306, OCHRE, "ochre", sw=3.2)}'
        f'{txt(206, 286, "détalonnage", fs=12, fill=INK_SOFT, anchor="middle")}'
        # Extractor box in attic
        f'<rect x="268" y="54" width="58" height="36" rx="6" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2"/>'
        f'{txt(297, 77, "Fan", fs=13, fill=TERRA, weight="700", anchor="middle")}'
        f'{arrow(297, 266, 297, 94, TERRA, "terra", sw=3.6)}'
        f'{arrow(297, 50, 297, -6, TERRA, "terra", sw=4.0)}'
        f'{txt(312, 16, "Rejet 20 °C", fs=13.5, fill=TERRA, weight="700")}'
        f'{txt(312, 34, "(100 % chaleur perdue)", fs=12.5, fill=TERRA)}'
        f'</g>'
    )
    parts.append(box(42, 448, 426, 170, fill=OCHRE_LT, stroke=OCHRE, sw=1.4, rx=10))
    parts.append(lines_txt(
        60, 478,
        [
            "✓ Simple, fiable, peu coûteuse à poser",
            "✓ Version hygroréglable (module le débit)",
            "✗ L'air neuf entre froid en hiver (0 °C)",
            "✗ Toute la chaleur de l'air extrait est perdue",
            "  (à réchauffer par le poêle ou chauffage).",
        ],
        fs=14, lh=25, fill=INK,
    ))

    # Right panel: Double Flux with Heat Exchanger
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(745, 48, "VMC DOUBLE FLUX (échangeur thermique)", GREEN, GREEN_LT, fs=14.5, w=352, h=30))

    # Cross-flow heat exchanger central diagram
    parts.append(
        f'<g transform="translate(534,88)">'
        # Outer exchanger cabinet
        f'<rect x="108" y="84" width="206" height="176" rx="14" fill="{CREAM}" stroke="{INK}" stroke-width="2.2"/>'
        # Diamond core plates
        f'<polygon points="211,100 286,172 211,244 136,172" fill="#FFFDF8" stroke="{GREEN}" stroke-width="2.4"/>'
        f'<line x1="156" y1="152" x2="231" y2="224" stroke="{LINE}" stroke-width="1.4"/>'
        f'<line x1="174" y1="134" x2="249" y2="206" stroke="{LINE}" stroke-width="1.4"/>'
        f'<line x1="192" y1="116" x2="267" y2="188" stroke="{LINE}" stroke-width="1.4"/>'
        f'<line x1="156" y1="192" x2="231" y2="120" stroke="{LINE}" stroke-width="1.4"/>'
        f'<line x1="174" y1="210" x2="249" y2="138" stroke="{LINE}" stroke-width="1.4"/>'
        f'<line x1="192" y1="228" x2="267" y2="156" stroke="{LINE}" stroke-width="1.4"/>'
        f'{pill(211, 172, "75–90 % récup.", GREEN, GREEN_LT, fs=13, w=122, h=26)}'
        # Cold fresh air IN (top-left -> bottom-right warmed)
        f'{arrow(12, 114, 146, 148, SLATE, "slate", sw=4)}'
        f'{txt(4, 98, "Air neuf 0 °C", fs=13.5, fill=SLATE, weight="700")}'
        f'{txt(4, 78, "(extérieur)", fs=12, fill=INK_SOFT)}'
        f'{arrow(276, 198, 404, 232, OCHRE, "ochre", sw=4)}'
        f'{txt(412, 260, "Soufflé à ~17 °C", fs=13.5, fill=OCHRE, weight="700", anchor="end")}'
        f'{txt(412, 278, "(salon, chambres)", fs=12, fill=INK_SOFT, anchor="end")}'
        # Warm stale air OUT (bottom-left -> top-right cooled)
        f'{arrow(12, 232, 146, 198, TERRA, "terra", sw=4)}'
        f'{txt(4, 260, "Air vicié 20 °C", fs=13.5, fill=TERRA, weight="700")}'
        f'{txt(4, 278, "(cuisine, SDB)", fs=12, fill=INK_SOFT)}'
        f'{arrow(276, 148, 404, 114, SLATE_MID, "slate", sw=4)}'
        f'{txt(412, 98, "Rejet refroidi 4 °C", fs=13.5, fill=SLATE, weight="700", anchor="end")}'
        f'{txt(412, 78, "(dehors)", fs=12, fill=INK_SOFT, anchor="end")}'
        f'{txt(211, 314, "Les 2 flux se croisent via des plaques fines SANS se mélanger", fs=13.5, fill=GREEN, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(box(532, 448, 426, 170, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=10))
    parts.append(lines_txt(
        550, 478,
        [
            "✓ Récupère 75 à 90 % de la chaleur sortante",
            "✓ Air filtré (pollens, poussières) sans courant froid",
            "✓ Idéale en maison très étanche / climat froid",
            "✗ Plus chère, gaines dans chaque pièce,",
            "  entretien des filtres 2× par an.",
        ],
        fs=14, lh=25, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Rôle sanitaire vital :",
            "évacuer en continu humidité (2–3 L/pers/j), CO₂ et COV pour éviter moisissures et air confiné.",
            "Ventilation continue",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_point_de_rosee_habitat() -> str:
    parts = []
    # Magnus formula: Td(T, RH)
    def dew_point(t_c: float, rh: float) -> float:
        a, b = 17.27, 237.7
        gamma = (a * t_c) / (b + t_c) + math.log(rh / 100.0)
        return (b * gamma) / (a - gamma)

    # Left main chart: Dew Point Curves
    parts.append(box(18, 18, 636, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Température de point de rosée selon l'humidité (HR)", fs=20, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "Dès qu'une paroi descend sous cette température, la vapeur condense en gouttes.", fs=14, fill=INK_SOFT))

    px1, px2 = 88.0, 622.0
    py1, py2 = 114.0, 566.0  # X: T_air 10..26°C, Y: T_rosee 0..26°C
    def gx(t: float) -> float: return px1 + ((t - 10.0) / 16.0) * (px2 - px1)
    def gy(td: float) -> float: return py2 - (td / 26.0) * (py2 - py1)

    # Grid
    for yv in [0, 5, 10, 12, 15, 20, 25]:
        y = gy(yv)
        col = TERRA if yv == 12 else LINE
        op = "0.5" if yv == 12 else "0.8"
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{col}" stroke-width="1" stroke-dasharray="3 4" opacity="{op}"/>')
        if yv != 12:
            parts.append(txt(px1 - 10, y + 4.5, f"{yv} °C", fs=12.5, fill=INK_SOFT, anchor="end"))
    for xv in [10, 14, 18, 20, 22, 26]:
        x = gx(xv)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" opacity="0.65"/>')
        parts.append(txt(x, py2 + 22, f"{xv} °C", fs=13, fill=INK_SOFT, weight="700" if xv == 20 else "400", anchor="middle"))

    parts.append(txt((px1 + px2) / 2, py2 + 48, "Température de l'air intérieur (°C)", fs=14, fill=INK, weight="700", anchor="middle"))
    parts.append(f'<text x="34" y="{(py1+py2)/2:.1f}" text-anchor="middle" transform="rotate(-90 34 {(py1+py2)/2:.1f})" font-family="{SANS}" font-size="14" font-weight="700" fill="{INK}">Point de rosée (°C)</text>')

    # Axes
    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')

    # Curves for 100%, 80%, 60%, 40% RH
    ts = [10.0 + k * 0.4 for k in range(41)]
    curves = [
        (100, SLATE_MID, "5 4", "100 % (brouillard)"),
        (80, TERRA, "", "80 % HR (humide)"),
        (60, OCHRE, "", "60 % HR (courant)"),
        (40, GREEN, "", "40 % HR (sec)"),
    ]
    for rh, col, dash, lbl in curves:
        pts = [(gx(t), gy(max(0.0, dew_point(t, rh)))) for t in ts]
        ds = f' stroke-dasharray="{dash}"' if dash else ""
        parts.append(f'<path d="{curve_path(pts)}" fill="none" stroke="{col}" stroke-width="3.2"{ds}/>')
        lx, ly = pts[-1]
        parts.append(txt(lx - 4, ly - 8, lbl, fs=12.5, fill=col, weight="700", anchor="end"))

    # Highlighted exact example: 20 °C @ 60% HR -> 12.0 °C
    td_ex = dew_point(20.0, 60.0)  # 12.0°C
    ex_x, ex_y = gx(20.0), gy(td_ex)
    parts.append(f'<line x1="{ex_x:.1f}" y1="{py2}" x2="{ex_x:.1f}" y2="{ex_y:.1f}" stroke="{TERRA}" stroke-width="2.2" stroke-dasharray="5 3"/>')
    parts.append(f'<line x1="{px1}" y1="{ex_y:.1f}" x2="{ex_x:.1f}" y2="{ex_y:.1f}" stroke="{TERRA}" stroke-width="2.2" stroke-dasharray="5 3"/>')
    parts.append(f'<circle cx="{ex_x:.1f}" cy="{ex_y:.1f}" r="7.5" fill="{TERRA}" stroke="#fff" stroke-width="2.4"/>')
    parts.append(pill(px1 - 2, ex_y, "12,0 °C", TERRA, TERRA_LT, fs=13, w=68, h=24))
    parts.append(box(122, 134, 240, 74, fill=OCHRE_LT, stroke=OCHRE, sw=1.6, rx=8))
    parts.append(txt(138, 159, "Exemple repère :", fs=14, fill=OCHRE, weight="700"))
    parts.append(txt(138, 181, "Air 20 °C à 60 % HR", fs=14.5, fill=INK, weight="700"))
    parts.append(txt(138, 200, "→ Rosée exacte à 12,0 °C", fs=14, fill=TERRA, weight="700"))

    # Right panel: Cold surface condensation vs Warm wall
    parts.append(box(670, 18, 312, 304, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(txt(826, 52, "Paroi froide < 12 °C", fs=19, fill=TERRA, weight="700", anchor="middle", serif=True))
    parts.append(txt(826, 74, "Ex. vitre simple ou pont thermique (9 °C)", fs=13, fill=INK_SOFT, anchor="middle"))
    # Wall slab + water droplets
    parts.append(f'<rect x="706" y="96" width="54" height="148" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2"/>')
    parts.append(txt(733, 174, "9 °C", fs=16, fill=SLATE, weight="700", anchor="middle"))
    # Droplets condensing on right side of cold wall
    for dy in [118, 156, 198, 224]:
        parts.append(f'<path d="M 764,{dy-8} Q 778,{dy+2} 764,{dy+10} Z" fill="{SLATE_MID}" stroke="{SLATE}" stroke-width="1.4"/>')
    parts.append(arrow(866, 152, 782, 152, OCHRE, "ochre", sw=2.8, dash="4 3"))
    parts.append(txt(874, 146, "Vapeur", fs=13.5, fill=INK, weight="700"))
    parts.append(txt(874, 166, "20 °C · 60 %", fs=12.5, fill=INK_SOFT))
    parts.append(txt(826, 274, "✗ Eau liquide + moisissures", fs=14.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(826, 298, "(ou pourriture cachée dans le mur)", fs=13, fill=INK_SOFT, anchor="middle"))

    parts.append(box(670, 338, 312, 304, fill=GREEN_LT, stroke=GREEN, sw=1.8))
    parts.append(txt(826, 372, "Paroi isolée > 17 °C", fs=19, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(826, 394, "Surface bien au-dessus du point de rosée", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(f'<rect x="706" y="416" width="54" height="148" fill="{OCHRE_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append('<rect x="706" y="416" width="54" height="148" fill="url(#hatch-insul)"/>')
    parts.append(txt(733, 494, "18 °C", fs=15, fill=GREEN, weight="700", anchor="middle"))
    parts.append(lines_txt(
        782, 456,
        [
            "3 leviers anti-rosée :",
            "1. Isoler sans pont",
            "   thermique",
            "2. Ventiler (VMC,",
            "   HR < 60 %)",
            "3. Paroi perspirante",
            "   (règle 5:1).",
        ],
        fs=13.5, lh=20, fill=INK,
    ))
    parts.append(txt(826, 622, "✓ Paroi sèche et saine", fs=14.5, fill=GREEN, weight="700", anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Physique clé :",
            "plus un air est chaud, plus il peut contenir de vapeur ; en se refroidissant, il libère son excès en eau.",
            "Cible : 40–60 % HR",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_thermosiphon_solaire() -> str:
    parts = []
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Circulation naturelle par différence de densité — 0 pompe, 0 électricité", fs=20, fill=INK, weight="700", serif=True))

    # Sun + rays hitting tilted solar collector
    parts.append(sun_icon(146, 146, r=28, color=OCHRE))
    for rx1, ry1, rx2, ry2 in [(178, 174, 240, 266), (156, 184, 206, 294), (196, 160, 276, 240)]:
        parts.append(arrow(rx1, ry1, rx2, ry2, OCHRE, "ochre", sw=2.6, dash="6 4"))

    # Sloped roof line subtle hint
    parts.append(f'<line x1="66" y1="542" x2="546" y2="274" stroke="{LINE}" stroke-width="2" stroke-dasharray="6 5"/>')

    # Solar collector (tilted rectangle, bottom-left)
    parts.append(
        '<g transform="translate(274,408) rotate(-32)">'
        f'<rect x="-148" y="-34" width="296" height="68" rx="8" fill="#3B342D" stroke="{INK}" stroke-width="2.6"/>'
        f'<rect x="-136" y="-22" width="272" height="44" rx="4" fill="#52463B" stroke="{OCHRE}" stroke-width="1.4"/>'
        # Absorber heat tubes inside collector
        f'<line x1="-124" y1="-10" x2="124" y2="-10" stroke="{TERRA_MID}" stroke-width="5" stroke-linecap="round"/>'
        f'<line x1="-124" y1="2" x2="124" y2="2" stroke="{OCHRE_MID}" stroke-width="5" stroke-linecap="round"/>'
        f'<line x1="-124" y1="14" x2="124" y2="14" stroke="{SLATE_MID}" stroke-width="5" stroke-linecap="round"/>'
        '</g>'
    )
    parts.append(txt(264, 542, "Capteur solaire thermique", fs=16.5, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(txt(264, 564, "(placé PLUS BAS, orienté sud)", fs=14, fill=INK_SOFT, anchor="middle"))

    # Insulated storage tank (top-right, STRICTLY ABOVE collector!)
    tx0, ty0, tw, th = 640, 114, 240, 186
    parts.append(box(tx0 - 12, ty0 - 12, tw + 24, th + 24, fill=OCHRE_LT, stroke=INK, sw=2.2, rx=26))
    parts.append(f'<rect x="{tx0-12}" y="{ty0-12}" width="{tw+24}" height="{th+24}" rx="26" fill="url(#hatch-insul)" opacity="0.6"/>')
    # Stratified hot/warm/cold water inside tank
    parts.append(f'<rect x="{tx0}" y="{ty0}" width="{tw}" height="64" rx="14" fill="{TERRA_LT}" stroke="none"/>')
    parts.append(f'<rect x="{tx0}" y="{ty0+60}" width="{tw}" height="64" fill="{OCHRE_LT}" stroke="none"/>')
    parts.append(f'<rect x="{tx0}" y="{ty0+122}" width="{tw}" height="64" rx="14" fill="{SLATE_LT}" stroke="none"/>')
    parts.append(box(tx0, ty0, tw, th, fill="none", stroke=INK, sw=2.0, rx=16))
    parts.append(txt(tx0 + tw / 2, ty0 + 38, "Eau très chaude · 60–70 °C", fs=14.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(tx0 + tw / 2, ty0 + 98, "Stratification naturelle", fs=13.5, fill=OCHRE, weight="600", anchor="middle"))
    parts.append(txt(tx0 + tw / 2, ty0 + 160, "Eau froide · 20–25 °C", fs=14.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(tx0 + tw / 2, ty0 - 22, "Ballon isolé (PLACÉ PLUS HAUT)", fs=16, fill=INK, weight="700", anchor="middle", serif=True))

    # Hot supply pipe rising continuously upward (collector top -> tank upper zone)
    parts.append(
        f'<path d="M 384,322 L 480,260 Q 514,238 552,188 Q 572,162 634,162" '
        f'fill="none" stroke="{TERRA}" stroke-width="8" stroke-linecap="round"/>'
    )
    parts.append(arrow(488, 250, 560, 180, TERRA, "terra", sw=4.2))
    parts.append(pill(410, 174, "Eau chaude moins dense ↑", TERRA, TERRA_LT, fs=14, w=206, h=30))

    # Cold return pipe sinking down (tank bottom -> collector bottom)
    parts.append(
        f'<path d="M 638,274 L 548,274 Q 510,274 494,316 L 434,474 Q 422,504 388,504 L 180,504 Q 146,504 146,474" '
        f'fill="none" stroke="{SLATE}" stroke-width="7.5" stroke-linecap="round"/>'
    )
    parts.append(arrow(500, 326, 464, 412, SLATE, "slate", sw=4.2))
    parts.append(pill(644, 428, "Eau froide plus dense ↓", SLATE, SLATE_LT, fs=14, w=194, h=30))

    # Elevation height dimension H >= 30-50 cm (essential condition!)
    parts.append(f'<line x1="398" y1="336" x2="880" y2="336" stroke="{GREEN}" stroke-width="1.4" stroke-dasharray="4 4"/>')
    parts.append(f'<line x1="636" y1="300" x2="880" y2="300" stroke="{GREEN}" stroke-width="1.4" stroke-dasharray="4 4"/>')
    parts.append(dim_v(844, 300, 336, "H ≥ 30–50 cm", GREEN, fs=14, right=True))

    # Tap hot water out & cold supply in (right of tank)
    parts.append(arrow(894, 148, 956, 148, TERRA, "terra", sw=3.2))
    parts.append(txt(924, 136, "Eau chaude", fs=12.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(arrow(956, 266, 894, 266, SLATE, "slate", sw=3.2))
    parts.append(txt(924, 254, "Arrivée", fs=12.5, fill=SLATE, weight="700", anchor="middle"))

    # Conditions card bottom-right
    parts.append(box(518, 476, 444, 146, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=10))
    parts.append(txt(538, 504, "Conditions impératives de fonctionnement :", fs=15, fill=GREEN, weight="700"))
    parts.append(lines_txt(
        538, 530,
        [
            "• Ballon strictement AU-DESSUS du capteur (H ≥ 30–50 cm)",
            "• Montée continue du tuyau chaud (zéro contre-pente !)",
            "• Gros diamètres (≥ 20–22 mm) pour limiter les frottements",
            "• Antigel (glycol) ou vidange en climat à gel hivernal.",
        ],
        fs=13.6, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Low-tech robuste :",
            "plus le soleil tape fort, plus la circulation s'accélère automatiquement — zéro panne électrique.",
            "Solaire thermique passif",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_biogaz_methanisation() -> str:
    parts = []
    # Left/Main cutaway: Domestic Anaerobic Biodigester
    parts.append(box(18, 18, 608, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(40, 50, "Digesteur anaérobie domestique (sans oxygène · 0 % O₂)", fs=19.5, fill=INK, weight="700", serif=True))

    # Feed funnel left
    parts.append(f'<polygon points="44,186 112,186 96,238 60,238" fill="{UMBER_LT}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<rect x="68" y="238" width="20" height="178" fill="{UMBER_LT}" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(78, 134, "Fumier + déchets", fs=13.5, fill=UMBER, weight="700", anchor="middle"))
    parts.append(txt(78, 152, "organiques + eau", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(78, 160, 78, 182, UMBER, "umber", sw=3))

    # Main sealed tank + gas dome
    parts.append(f'<path d="M 146,274 Q 146,162 296,162 Q 446,162 446,274 Z" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2.4"/>')
    parts.append(txt(296, 214, "BIOGAZ BRUT", fs=17, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(296, 236, "CH₄ (55–65 %) · CO₂ (35–45 %)", fs=13.5, fill=INK, weight="600", anchor="middle"))
    parts.append(txt(296, 255, "+ traces H₂S (toxique/corrosif)", fs=12.5, fill=TERRA, weight="600", anchor="middle"))

    # Slurry chamber (anaerobic digestion)
    parts.append(f'<rect x="146" y="274" width="300" height="186" rx="6" fill="#9E8263" stroke="{INK}" stroke-width="2.4"/>')
    parts.append('<rect x="146" y="274" width="300" height="186" fill="url(#hatch-soil)"/>')
    # Connecting pipes into slurry
    parts.append(f'<rect x="88" y="394" width="60" height="22" fill="{UMBER_LT}" stroke="{INK}" stroke-width="1.8"/>')
    parts.append(f'<rect x="444" y="330" width="62" height="22" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="1.8"/>')
    # Bubbles rising
    for bx, by, br in [(205, 360, 6), (255, 326, 8), (305, 348, 7), (355, 318, 9), (392, 366, 6), (282, 298, 6)]:
        parts.append(f'<circle cx="{bx}" cy="{by}" r="{br}" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.4"/>')
    parts.append(pill(296, 412, "Bactéries méthanogènes (25–37 °C)", "#FFFDF8", INK, fs=13.5, w=258, h=28))

    # Gas pipe -> H2S filter -> Burner
    parts.append(f'<path d="M 296,162 L 296,104 L 408,104" fill="none" stroke="{OCHRE}" stroke-width="4.5"/>')
    parts.append(box(408, 82, 108, 44, fill=SLATE_LT, stroke=SLATE, sw=2, rx=7))
    parts.append(txt(462, 101, "Filtre H₂S", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(462, 118, "(paille de fer)", fs=11.5, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(516, 104, 560, 104, OCHRE, "ochre", sw=3.6))
    # Flame icon at right
    parts.append(f'<path d="M 580,118 C 568,112 568,94 580,78 C 592,94 592,112 580,118 Z" fill="{TERRA}" stroke="{OCHRE}" stroke-width="1.6"/>')
    parts.append(txt(580, 138, "Cuisson", fs=13, fill=TERRA, weight="700", anchor="middle"))

    # Digestate outlet right
    parts.append(box(492, 304, 116, 156, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=10))
    parts.append(txt(550, 340, "Digestat", fs=15.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(550, 366, ["Liquide riche", "en NH₄⁺ &", "minéraux :", "engrais bio", "au potager."], fs=12.8, lh=18, fill=INK, anchor="middle"))

    # Composition bar at bottom of left panel
    parts.append(txt(42, 502, "Composition typique du biogaz :", fs=14.5, fill=INK, weight="700"))
    parts.append(f'<rect x="42" y="516" width="336" height="34" rx="6" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.8"/>')
    parts.append(txt(210, 538, "55–65 % Méthane CH₄ (combustible)", fs=14, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(f'<rect x="382" y="516" width="194" height="34" rx="6" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="1.8"/>')
    parts.append(txt(479, 538, "35–45 % CO₂", fs=14, fill=SLATE, weight="700", anchor="middle"))
    parts.append(f'<rect x="580" y="516" width="24" height="34" rx="4" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="1.8"/>')
    parts.append(txt(592, 568, "H₂S", fs=12, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(42, 586, "1 m³ de biogaz ≈ 6 kWh (≈ 0,6 L de fioul ou 2 h de cuisson sur brûleur).", fs=13.5, fill=INK_SOFT))

    # Right panel: Temperature Activity Curve (critical winter limitation!)
    parts.append(box(642, 18, 340, 624, fill=CARD, stroke=SLATE, sw=1.6))
    parts.append(txt(812, 54, "Sensibilité à la température", fs=19, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(812, 78, "Frein majeur en climat tempéré l'hiver", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Mini curve T: 0..45°C -> production 0..100%
    cx1, cx2, cy1, cy2 = 686.0, 956.0, 120.0, 356.0
    def mx(t: float) -> float: return cx1 + (t / 45.0) * (cx2 - cx1)
    def my(p: float) -> float: return cy2 - (p / 100.0) * (cy2 - cy1)

    # Optimal shaded band 25-37°C
    parts.append(f'<rect x="{mx(25):.1f}" y="{cy1}" width="{mx(37)-mx(25):.1f}" height="{cy2-cy1}" fill="{GREEN_LT}" opacity="0.72"/>')
    parts.append(txt((mx(25) + mx(37)) / 2, cy2 - 44, "Optimum", fs=13, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt((mx(25) + mx(37)) / 2, cy2 - 26, "25–37 °C", fs=12.5, fill=GREEN, weight="700", anchor="middle"))

    # Cold stop band 0-15°C
    parts.append(f'<rect x="{mx(0):.1f}" y="{cy1}" width="{mx(15)-mx(0):.1f}" height="{cy2-cy1}" fill="{SLATE_LT}" opacity="0.55"/>')
    parts.append(txt(mx(7.5), cy1 + 20, "Hiver", fs=12.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(mx(7.5), cy1 + 36, "quasi", fs=12, fill=SLATE, anchor="middle"))
    parts.append(txt(mx(7.5), cy1 + 52, "arrêt", fs=12, fill=SLATE, anchor="middle"))

    parts.append(f'<line x1="{cx1}" y1="{cy1}" x2="{cx1}" y2="{cy2}" stroke="{INK}" stroke-width="1.8"/>')
    parts.append(f'<line x1="{cx1}" y1="{cy2}" x2="{cx2}" y2="{cy2}" stroke="{INK}" stroke-width="1.8"/>')
    for tv in [0, 15, 25, 37, 45]:
        parts.append(txt(mx(tv), cy2 + 20, f"{tv}°", fs=12.5, fill=INK_SOFT, anchor="middle"))

    # Curve points
    cpts = [(mx(t), my(val)) for t, val in [(0, 2), (10, 8), (15, 18), (20, 42), (25, 74), (32, 95), (37, 98), (41, 72), (45, 28)]]
    parts.append(f'<path d="{curve_path(cpts)}" fill="none" stroke="{GREEN}" stroke-width="3.6"/>')
    parts.append(txt(820, cy2 + 44, "Température du digesteur (°C)", fs=13, fill=INK, weight="600", anchor="middle"))

    # Practical realities box
    parts.append(box(662, 426, 300, 196, fill=TERRA_LT, stroke=TERRA, sw=1.5, rx=10))
    parts.append(txt(680, 456, "⚠ Vigilances en France :", fs=15.5, fill=TERRA, weight="700"))
    parts.append(lines_txt(
        680, 484,
        [
            "• Sous 15 °C : production effondrée",
            "  (isoler / enterrer / serre solaire)",
            "• Alimentation quotidienne régulière",
            "  (fumier bovin/porcin idéal)",
            "• Sécurité : étanchéité parfaite,",
            "  filtre H₂S et détendeur adapté.",
        ],
        fs=13.5, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Double valorisation :",
            "produit à la fois un gaz de cuisson renouvelable (CH₄) et un engrais liquide azoté (digestat).",
            "Fermentation anaérobie",
            accent=OCHRE,
        )
    )
    return "".join(parts)


# ===========================================================================
# GROUP 2 — ÉLECTRICITÉ, RÉSEAUX & MÉCANIQUE (7 plates)
# ===========================================================================

def plate_batterie_lifepo4() -> str:
    parts = []
    # Left panel: Voltage Discharge Curve LiFePO4 vs Lead-Acid
    parts.append(box(18, 18, 594, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(40, 52, "Courbe de décharge (12 V) : plateau LiFePO₄ vs Plomb", fs=19.5, fill=INK, weight="700", serif=True))
    parts.append(txt(40, 76, "Tension quasi constante jusqu'à 80 % de capacité utile, puis chute nette.", fs=14, fill=INK_SOFT))

    px1, px2, py1, py2 = 88.0, 586.0, 114.0, 434.0
    def gx(dod: float) -> float: return px1 + (dod / 100.0) * (px2 - px1)
    def gy(v: float) -> float: return py2 - ((v - 10.5) / 3.3) * (py2 - py1)

    # Useful DoD shaded zones
    parts.append(f'<rect x="{gx(0):.1f}" y="{py1}" width="{gx(50)-gx(0):.1f}" height="{py2-py1}" fill="{OCHRE_LT}" opacity="0.38"/>')
    parts.append(f'<rect x="{gx(50):.1f}" y="{py1}" width="{gx(80)-gx(50):.1f}" height="{py2-py1}" fill="{GREEN_LT}" opacity="0.52"/>')
    parts.append(txt(gx(25), py2 - 14, "Plomb : 50 % utile max", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(gx(65), py2 - 14, "Bonus LiFePO₄ : 80 % utile !", fs=12.5, fill=GREEN, weight="700", anchor="middle"))

    for vv in [11.0, 11.5, 12.0, 12.5, 13.0, 13.5]:
        y = gy(vv)
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px1 - 10, y + 4.5, f"{vv:.1f} V".replace(".", ","), fs=12.5, fill=INK_SOFT, anchor="end"))
    for pct in [0, 20, 40, 50, 60, 80, 100]:
        x = gx(pct)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" opacity="0.5"/>')
        parts.append(txt(x, py2 + 20, f"{pct} %", fs=12.5, fill=INK_SOFT, weight="700" if pct in (50, 80) else "400", anchor="middle"))
    parts.append(txt((px1 + px2) / 2, py2 + 44, "Profondeur de décharge (DoD)", fs=13.5, fill=INK, weight="700", anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')

    # LiFePO4 flat plateau curve
    lfp_pts = [(gx(d), gy(v)) for d, v in [(0, 13.5), (5, 13.3), (15, 13.22), (35, 13.15), (60, 13.05), (78, 12.90), (88, 12.55), (94, 11.8), (100, 10.7)]]
    # Lead-acid / AGM sagging curve
    pb_pts = [(gx(d), gy(v)) for d, v in [(0, 12.75), (20, 12.45), (40, 12.18), (50, 12.02), (65, 11.75), (80, 11.4), (95, 10.8)]]

    parts.append(f'<path d="{curve_path(pb_pts)}" fill="none" stroke="{OCHRE}" stroke-width="3.2" stroke-dasharray="8 4"/>')
    parts.append(f'<path d="{curve_path(lfp_pts)}" fill="none" stroke="{GREEN}" stroke-width="4.2"/>')
    parts.append(pill(gx(44), gy(13.32) - 18, "LiFePO₄ (plateau 13,2 → 12,9 V)", GREEN, GREEN_LT, fs=13.5, w=234, h=26))
    parts.append(pill(gx(34), gy(12.18) + 26, "Plomb / AGM (chute linéaire)", OCHRE, OCHRE_LT, fs=13, w=206, h=26))

    # Cycle life bar comparison at bottom of left panel
    parts.append(txt(42, 514, "Durée de vie en cycles :", fs=14.5, fill=INK, weight="700"))
    parts.append(txt(42, 548, "LiFePO₄ (80 % DoD)", fs=13.5, fill=GREEN, weight="700"))
    parts.append(f'<rect x="194" y="530" width="356" height="24" rx="5" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="1.8"/>')
    parts.append(txt(372, 547, "3 000 à 6 000 cycles (~10–15 ans)", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    parts.append(txt(42, 590, "Plomb / AGM (50 %)", fs=13.5, fill=OCHRE, weight="700"))
    parts.append(f'<rect x="194" y="572" width="76" height="24" rx="5" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.8"/>')
    parts.append(txt(280, 589, "400 à 600 cycles (2× plus lourde)", fs=13.5, fill=OCHRE, weight="700"))

    # Right panel: Thermal 0°C Lock + BMS Architecture
    parts.append(box(628, 18, 354, 344, fill=TERRA_LT, stroke=TERRA, sw=2.0))
    parts.append(txt(805, 52, "⚠ Point critique : le gel (0 °C)", fs=19, fill=TERRA, weight="700", anchor="middle", serif=True))

    # Thermometer visual
    parts.append(f'<rect x="670" y="84" width="24" height="218" rx="12" fill="#FFFDF8" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<circle cx="682" cy="312" r="20" fill="{SLATE}" stroke="{INK}" stroke-width="2"/>')
    # Green safe band (0..45 °C -> y=88..210)
    parts.append(f'<rect x="674" y="96" width="16" height="114" rx="6" fill="{GREEN}" opacity="0.82"/>')
    # Blue freeze lock band (< 0°C -> y=210..312)
    parts.append(f'<rect x="674" y="210" width="16" height="92" fill="{SLATE}"/>')
    # Bold 0°C threshold line
    parts.append(f'<line x1="654" y1="210" x2="726" y2="210" stroke="{TERRA}" stroke-width="3"/>')
    parts.append(pill(768, 210, "0 °C", TERRA, "#FFFDF8", fs=15, w=66, h=28))

    parts.append(lines_txt(722, 118, ["✓ 0 à 45 °C :", "Charge & décharge", "sûres et optimales"], fs=14, lh=21, fill=GREEN, weight="700"))
    parts.append(lines_txt(722, 248, ["✗ SOUS 0 °C :", "CHARGE INTERDITE !", "Placage lithium", "irréversible"], fs=14, lh=20, fill=TERRA, weight="700"))
    parts.append(txt(722, 336, "(Décharge possible jusqu'à −15 °C)", fs=12.5, fill=INK_SOFT))

    # Right bottom panel: BMS & Chemistry
    parts.append(box(628, 378, 354, 264, fill=GREEN_LT, stroke=GREEN, sw=1.6))
    parts.append(txt(805, 412, "Sécurité intrinsèque + BMS", fs=18.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    # 4 cells + BMS bar
    for k in range(4):
        cx = 656 + k * 76
        parts.append(box(cx, 434, 64, 64, fill="#FFFDF8", stroke=SLATE, sw=1.8, rx=6))
        parts.append(txt(cx + 32, 464, "3,2 V", fs=15, fill=SLATE, weight="700", anchor="middle"))
        parts.append(txt(cx + 32, 484, f"Cell {k+1}", fs=11.5, fill=INK_SOFT, anchor="middle"))
    parts.append(box(656, 508, 292, 32, fill=GREEN, stroke=INK, sw=1.4, rx=6))
    parts.append(txt(802, 529, "BMS intégré (équilibrage + coupure < 0 °C)", fs=13, fill="#FFFDF8", weight="700", anchor="middle"))
    parts.append(lines_txt(
        652, 566,
        [
            "• Chimie phosphate stable : zéro emballement",
            "  thermique (contrairement au Li-ion NMC)",
            "• Autodécharge très faible (~2–3 % / mois).",
        ],
        fs=13.5, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Installation solaire :",
            "placer le parc LiFePO₄ en local hors gel ou choisir un BMS équipé d'une coupure charge < 0 °C.",
            "4 × 3,2 V = 12,8 V nominal",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_regulateur_mppt() -> str:
    parts = []
    # Main I-V and P-V graph
    parts.append(box(18, 18, 964, 464, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Suivi du Point de Puissance Maximale : MPPT vs ancien PWM", fs=20.5, fill=INK, weight="700", serif=True))

    # Plot coordinates: V in [0..40 V], I in [0..7 A], P in [0..220 W]
    px1, px2, py1, py2 = 96.0, 904.0, 94.0, 412.0
    def gx(v: float) -> float: return px1 + (v / 40.0) * (px2 - px1)
    def gy_i(i: float) -> float: return py2 - (i / 7.5) * (py2 - py1)
    def gy_p(p: float) -> float: return py2 - (p / 225.0) * (py2 - py1)

    # Exact PV cell model: Isc=6.5A, Voc=38.5V, Vmp≈32V, Imp≈6.0A, Pmp≈192W
    def pv_i(v: float) -> float:
        if v >= 38.5:
            return 0.0
        return max(0.0, 6.5 * (1.0 - math.exp((v - 38.5) / 2.6)))

    vs = [k * 0.4 for k in range(97)]
    i_pts = [(gx(v), gy_i(pv_i(v))) for v in vs]
    p_pts = [(gx(v), gy_p(v * pv_i(v))) for v in vs]

    # Grid
    for p_val in [50, 100, 150, 200]:
        y = gy_p(p_val)
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px2 + 10, y + 4.5, f"{p_val} W", fs=12.5, fill=GREEN, weight="600"))
    for i_val in [2, 4, 6]:
        y = gy_i(i_val)
        parts.append(txt(px1 - 10, y + 4.5, f"{i_val} A", fs=12.5, fill=SLATE, weight="600", anchor="end"))
    for v_val in [0, 10, 13.5, 20, 32, 38.5]:
        x = gx(v_val)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" opacity="0.5"/>')
        lbl = f"{v_val:g} V".replace(".", ",")
        parts.append(txt(x, py2 + 22, lbl, fs=12.5, fill=INK_SOFT, weight="700" if v_val in (13.5, 32) else "400", anchor="middle"))

    # Shade lost power zone between PWM (13.5V) and MPP (32V)
    p_pwm = 13.5 * pv_i(13.5)  # ~87.7W
    p_mpp = 32.0 * pv_i(32.0)  # ~191W
    parts.append(f'<rect x="{gx(13.5):.1f}" y="{gy_p(p_mpp):.1f}" width="{gx(32)-gx(13.5):.1f}" height="{gy_p(p_pwm)-gy_p(p_mpp):.1f}" fill="{GREEN_LT}" opacity="0.55" stroke="{GREEN}" stroke-width="1.2" stroke-dasharray="4 3"/>')

    # Axes
    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{SLATE}" stroke-width="2.2"/>')
    parts.append(f'<line x1="{px2}" y1="{py1}" x2="{px2}" y2="{py2}" stroke="{GREEN}" stroke-width="2.2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2.2"/>')
    parts.append(txt(36, py1 - 10, "Courant I (A)", fs=13, fill=SLATE, weight="700", anchor="start"))
    parts.append(txt(964, py1 - 10, "Puissance P (W)", fs=13, fill=GREEN, weight="700", anchor="end"))
    parts.append(txt((px1 + px2) / 2, py2 + 48, "Tension du panneau photovoltaïque U (Volts)", fs=14, fill=INK, weight="700", anchor="middle"))

    # Curves
    parts.append(f'<path d="{curve_path(i_pts)}" fill="none" stroke="{SLATE}" stroke-width="3.2" stroke-dasharray="7 4"/>')
    parts.append(f'<path d="{curve_path(p_pts)}" fill="none" stroke="{GREEN}" stroke-width="4.2"/>')

    # Clean gain pill positioned inside empty upper-left of shaded box
    parts.append(pill(gx(21.2), gy_p(154), "+15 à +30 % d'énergie récoltée", GREEN, "#FFFDF8", fs=13.5, w=234, h=28))

    # PWM point on P curve at 13.5V
    parts.append(f'<circle cx="{gx(13.5):.1f}" cy="{gy_p(p_pwm):.1f}" r="7.5" fill="{TERRA}" stroke="#fff" stroke-width="2.2"/>')
    parts.append(pill(gx(13.5) + 4, gy_p(p_pwm) + 34, f"PWM bloqué à 13,5 V (~{int(p_pwm)} W)", TERRA, TERRA_LT, fs=13, w=210, h=26))

    # MPP point on P curve at 32V
    parts.append(f'<circle cx="{gx(32.0):.1f}" cy="{gy_p(p_mpp):.1f}" r="8.5" fill="{GREEN}" stroke="#fff" stroke-width="2.5"/>')
    parts.append(pill(gx(28.5), gy_p(p_mpp) - 22, f"MPP suivi par MPPT (~{int(p_mpp)} W !)", GREEN, GREEN_LT, fs=13.5, w=224, h=28))

    # Bottom conversion flow diagram
    parts.append(box(18, 496, 964, 146, fill=CARD, stroke=GREEN, sw=1.6))
    steps = [
        (44, 240, "Panneau solaire", "32 V  ×  6,0 A  =  192 W", "Haute tension, faibles pertes câble", OCHRE, OCHRE_LT),
        (372, 256, "Convertisseur MPPT", "Transformateur DC–DC", "Adapte tension → booste le courant", GREEN, GREEN_LT),
        (716, 240, "Batterie 12 V", "13,5 V  ×  13,8 A  ≈  186 W", "Charge maximale (~97 % rendement)", SLATE, SLATE_LT),
    ]
    for sx, sw, t1, t2, t3, col, bg in steps:
        parts.append(box(sx, 514, sw, 110, fill=bg, stroke=col, sw=1.8, rx=10))
        parts.append(txt(sx + sw / 2, 544, t1, fs=16.5, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(txt(sx + sw / 2, 574, t2, fs=15, fill=INK, weight="700", anchor="middle"))
        parts.append(txt(sx + sw / 2, 600, t3, fs=12.8, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(290, 569, 364, 569, OCHRE, "ochre", sw=4))
    parts.append(arrow(634, 569, 708, 569, GREEN, "green", sw=4))

    parts.append(
        takeaway_bar(
            656,
            "Atout câblage :",
            "le MPPT autorise des panneaux en série (haute tension) et des câbles plus fins.",
            "Maximum Power Point Tracking",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_consuel_nfc_15_100() -> str:
    parts = []
    # Top-left: NF C 15-100 Electrical Board Essentials
    parts.append(box(18, 18, 558, 472, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(40, 52, "Norme NF C 15-100 : architecture d'un tableau conforme", fs=19.5, fill=SLATE, weight="700", serif=True))

    # Grounding earthing bar
    parts.append(box(40, 74, 210, 76, fill=GREEN_LT, stroke=GREEN, sw=1.6, rx=8))
    parts.append(txt(56, 102, "Prise de terre (< 100 Ω)", fs=14.5, fill=GREEN, weight="700"))
    parts.append(txt(56, 126, "+ barrette de mesure + LEP", fs=13, fill=INK_SOFT))
    # Earth symbol
    parts.append(f'<line x1="224" y1="92" x2="224" y2="112" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(f'<line x1="210" y1="112" x2="238" y2="112" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(f'<line x1="215" y1="119" x2="233" y2="119" stroke="{GREEN}" stroke-width="2.2"/>')
    parts.append(f'<line x1="220" y1="126" x2="228" y2="126" stroke="{GREEN}" stroke-width="2"/>')

    # Differential 30mA header
    parts.append(box(266, 74, 288, 76, fill=TERRA_LT, stroke=TERRA, sw=1.8, rx=8))
    parts.append(txt(284, 102, "Interrupteurs différentiels 30 mA", fs=14.5, fill=TERRA, weight="700"))
    parts.append(txt(284, 124, "Au moins 2 (type A : plaques/lave-linge", fs=12.8, fill=INK))
    parts.append(txt(284, 141, "+ type AC : prises & éclairage)", fs=12.8, fill=INK_SOFT))

    # Calibrated circuit breakers table visual
    parts.append(txt(40, 184, "Calibres obligatoires (section cuivre ↔ disjoncteur max) :", fs=14.5, fill=INK, weight="700"))
    circuits = [
        ("Éclairage (8 pts max)", "1,5 mm²", "16 A max", OCHRE, OCHRE_LT),
        ("Prises 16 A (8 ou 12 socles)", "1,5 / 2,5 mm²", "16 / 20 A", SLATE, SLATE_LT),
        ("Circuits spécialisés (lave-linge, four)", "2,5 mm²", "20 A", GREEN, GREEN_LT),
        ("Plaques de cuisson", "6 mm²", "32 A", TERRA, TERRA_LT),
    ]
    for i, (use, sec, amp, col, bg) in enumerate(circuits):
        cy = 200 + i * 68
        parts.append(box(40, cy, 514, 56, fill=bg, stroke=col, sw=1.5, rx=8))
        # Mini breaker toggle icon
        parts.append(box(52, cy + 10, 26, 36, fill="#FFFDF8", stroke=INK, sw=1.4, rx=3))
        parts.append(f'<rect x="57" y="{cy+16}" width="16" height="10" rx="2" fill="{col}"/>')
        parts.append(txt(92, cy + 34, use, fs=14.5, fill=INK, weight="700"))
        parts.append(pill(414, cy + 28, sec, INK, "#FFFDF8", fs=13, w=96, h=26))
        parts.append(pill(504, cy + 28, amp, col, "#FFFDF8", fs=13, w=74, h=26))

    # Top-right: Bathroom Safety Volumes (Volumes salle d'eau)
    parts.append(box(592, 18, 390, 472, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(txt(787, 52, "Volumes de sécurité (salle d'eau)", fs=19, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(787, 74, "Eau + électricité = danger mortel", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Bathtub & shower volume cross-section (shifted right 18px for clean 2,25 m ruler!)
    parts.append(
        f'<g transform="translate(638,104)">'
        f'<rect x="18" y="218" width="142" height="54" rx="6" fill="{TERRA}" opacity="0.28" stroke="{TERRA}" stroke-width="2"/>'
        f'{txt(89, 250, "Vol. 0 (eau)", fs=14, fill=TERRA, weight="700", anchor="middle")}'
        f'<rect x="18" y="42" width="142" height="176" fill="{OCHRE}" opacity="0.22" stroke="{OCHRE}" stroke-width="2" stroke-dasharray="6 3"/>'
        f'{txt(89, 124, "Volume 1", fs=15.5, fill=OCHRE, weight="700", anchor="middle")}'
        f'{txt(89, 146, "TBTS 12 V / IPX4", fs=12.5, fill=INK, anchor="middle")}'
        f'<rect x="160" y="42" width="76" height="230" fill="{SLATE}" opacity="0.18" stroke="{SLATE}" stroke-width="2" stroke-dasharray="6 3"/>'
        f'{txt(198, 124, "Vol. 2", fs=15, fill=SLATE, weight="700", anchor="middle")}'
        f'{txt(198, 146, "Classe II", fs=12, fill=INK, anchor="middle")}'
        f'{txt(198, 164, "IPX4", fs=12, fill=INK, anchor="middle")}'
        f'<rect x="236" y="42" width="88" height="230" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>'
        f'{txt(280, 124, "Hors", fs=14.5, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(280, 144, "volume", fs=14.5, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(280, 174, "Prise 230 V", fs=12.5, fill=INK, weight="600", anchor="middle")}'
        f'{txt(280, 192, "autorisée ✓", fs=12.5, fill=GREEN, weight="700", anchor="middle")}'
        f'{dim_v(8, 42, 272, "2,25 m", INK_SOFT, fs=12, right=False)}'
        f'{dim_h(160, 236, 290, "60 cm", SLATE, fs=13, above=False)}'
        f'</g>'
    )
    parts.append(box(614, 418, 346, 56, fill=OCHRE_LT, stroke=OCHRE, sw=1.4, rx=8))
    parts.append(txt(787, 442, "Aucune prise 230 V à moins de 60 cm", fs=14, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(787, 462, "du bord de la baignoire ou de la douche !", fs=13.5, fill=INK, anchor="middle"))

    # Bottom workflow: Consuel -> Enedis
    parts.append(box(18, 506, 964, 136, fill=CARD, stroke=GREEN, sw=1.6))
    parts.append(txt(40, 536, "Parcours obligatoire avant mise sous tension (neuf ou rénovation complète) :", fs=15.5, fill=GREEN, weight="700"))
    wf = [
        (40, 212, "1. Travaux conformes", "NF C 15-100 + schéma", SLATE, SLATE_LT),
        (286, 206, "2. Dossier CONSUEL", "Attestation jaune/bleue", OCHRE, OCHRE_LT),
        (526, 206, "3. Contrôle / Visa", "Vérif. terre & 30 mA", GREEN, GREEN_LT),
        (766, 196, "4. Enedis raccorde", "Mise sous tension ✓", GREEN, GREEN_LT),
    ]
    for wx, ww, t1, t2, col, bg in wf:
        parts.append(box(wx, 552, ww, 72, fill=bg, stroke=col, sw=1.6, rx=9))
        parts.append(txt(wx + ww / 2, 581, t1, fs=14.5, fill=col, weight="700", anchor="middle"))
        parts.append(txt(wx + ww / 2, 605, t2, fs=13, fill=INK_SOFT, anchor="middle"))
    for ax1, ax2 in [(254, 282), (494, 522), (734, 762)]:
        parts.append(arrow(ax1, 588, ax2, 588, INK_SOFT, "soft", sw=2.8))

    parts.append(
        takeaway_bar(
            656,
            "Auto-construction :",
            "le Consuel visite quasi systématiquement les chantiers de particuliers — rigueur payante !",
            "Sécurité électrique",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_tranchee_vrd() -> str:
    parts = []
    # Main architectural trench cross-section
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Coupe d'une tranchée VRD normée : profondeurs, sable et codes couleur", fs=20, fill=INK, weight="700", serif=True))

    # Grass & Ground surface at y=120 (centered cleanly between left & right rulers!)
    parts.append(f'<rect x="134" y="102" width="736" height="18" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="1.4"/>')
    parts.append(txt(502, 92, "TERRAIN NATUREL  (0 cm)", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    # Surrounding native soil left & right of trench
    parts.append(f'<rect x="134" y="120" width="76" height="444" fill="#C9B293" stroke="{INK}" stroke-width="1.6"/>')
    parts.append('<rect x="134" y="120" width="76" height="444" fill="url(#hatch-soil)"/>')
    parts.append(f'<rect x="794" y="120" width="76" height="444" fill="#C9B293" stroke="{INK}" stroke-width="1.6"/>')
    parts.append('<rect x="794" y="120" width="76" height="444" fill="url(#hatch-soil)"/>')

    # Trench backfill (y=120..360)
    parts.append(f'<rect x="210" y="120" width="584" height="240" fill="#DFD0B8" stroke="{INK_SOFT}" stroke-width="1.4"/>')
    parts.append(txt(502, 178, "Remblai de terre tamisée (sans gros cailloux)", fs=15, fill=INK_SOFT, weight="600", anchor="middle"))

    # Fine sand bed (y=360..520)
    parts.append(f'<rect x="210" y="360" width="584" height="162" fill="#F3E5C2" stroke="{OCHRE}" stroke-width="1.6"/>')
    parts.append(txt(502, 386, "Lit d'enrobage en sable fin (10 cm dessous + 10–15 cm dessus)", fs=14, fill=OCHRE, weight="700", anchor="middle"))

    # Bottom undisturbed trench floor (y=522..564)
    parts.append(f'<rect x="210" y="522" width="584" height="42" fill="#B59B7B" stroke="{INK}" stroke-width="1.6"/>')

    # Total depth ruler on LEFT (zero overlap!), sub-depths on RIGHT!
    parts.append(dim_v(114, 120, 522, "80–100 cm", SLATE, fs=13.5, right=False))
    parts.append(txt(105, 344, "(hors gel)", fs=12.5, fill=SLATE, weight="600", anchor="end"))
    parts.append(dim_v(888, 120, 316, "55–65 cm", INK_SOFT, fs=12.5, right=True))
    parts.append(dim_v(888, 316, 464, "20–30 cm", TERRA, fs=12.5, right=True))

    # 5 official French VRD networks with warning mesh at y=316 + conduit at y=464
    nets = [
        (268, "#2E6DA4", "#DCEBF7", "BLEU", "Eau potable", "PEHD Ø 25–32"),
        (385, "#C0392B", "#FADBD8", "ROUGE", "Électricité", "TPC Ø 63–90"),
        (502, "#2F7A46", "#D9EFE0", "VERT", "Télécoms", "TPC Ø 40"),
        (619, "#D4A017", "#FCF3CF", "JAUNE", "Gaz", "PE gaz"),
        (736, "#7E5233", "#EBDDD1", "MARRON", "Assainissement", "PVC pente 2 %"),
    ]
    for nx, col, bg, cname, title, sub in nets:
        parts.append(f'<rect x="{nx-44}" y="308" width="88" height="16" rx="3" fill="{col}" opacity="0.88" stroke="{INK}" stroke-width="1.2"/>')
        for kx in range(nx - 36, nx + 40, 12):
            parts.append(f'<line x1="{kx}" y1="308" x2="{kx+6}" y2="324" stroke="#fff" stroke-width="1.1" opacity="0.7"/>')
        parts.append(txt(nx, 298, cname, fs=13.5, fill=col, weight="700", anchor="middle"))
        parts.append(f'<line x1="{nx}" y1="326" x2="{nx}" y2="432" stroke="{col}" stroke-width="1.4" stroke-dasharray="3 3"/>')
        r_pipe = 27 if cname == "MARRON" else 21
        parts.append(f'<circle cx="{nx}" cy="466" r="{r_pipe}" fill="{col}" stroke="{INK}" stroke-width="2"/>')
        parts.append(f'<circle cx="{nx}" cy="466" r="{r_pipe-7}" fill="{bg}" stroke="{INK}" stroke-width="1.2"/>')
        parts.append(box(nx - 55, 574, 110, 56, fill=bg, stroke=col, sw=1.6, rx=7))
        parts.append(txt(nx, 598, title, fs=13, fill=col, weight="700", anchor="middle"))
        parts.append(txt(nx, 618, sub, fs=11.5, fill=INK_SOFT, anchor="middle"))

    parts.append(dim_h(290, 363, 466, "≥ 20 cm", INK, fs=12, above=True))
    parts.append(pill(502, 250, "Grillages avertisseurs : 20 à 30 cm AU-DESSUS des gaines", INK, "#FFFDF8", fs=13.5, w=416, h=28))

    parts.append(
        takeaway_bar(
            656,
            "Bon réflexe chantier :",
            "photographier la tranchée ouverte avec un mètre + passer 1 gaine de réserve.",
            "Voirie & Réseaux Divers",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_chute_de_tension_dc() -> str:
    parts = []
    # Top formula & 2xL round-trip schematic
    parts.append(box(18, 18, 964, 146, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(txt(42, 54, "ΔU  =  R × I  =  (2 · L · ρ / S) × I", fs=27, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 84, "En basse tension (12 V / 24 V), une même puissance exige 10 à 20× plus d'ampères qu'en 230 V.", fs=13.8, fill=INK_SOFT))
    parts.append(txt(42, 108, "On calcule toujours sur l'ALLER + RETOUR (2 × L) pour rester sous 2 à 3 % de chute !", fs=13.8, fill=TERRA, weight="700"))
    parts.append(txt(42, 134, "ρ (cuivre) ≈ 0,018 Ω·mm²/m  ·  S = section en mm²  ·  P = U × I", fs=13.5, fill=SLATE, weight="600"))

    # Mini Aller+Retour loop graphic top-right
    parts.append(
        f'<g transform="translate(722,32)">'
        f'{box(0, 18, 66, 78, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=7)}'
        f'{txt(33, 55, "Batt.", fs=13.5, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(33, 74, "12 V", fs=12.5, fill=INK_SOFT, anchor="middle")}'
        f'{arrow(66, 36, 174, 36, TERRA, "terra", sw=3)}'
        f'{txt(120, 26, "Aller (+ L)", fs=12, fill=TERRA, weight="700", anchor="middle")}'
        f'{arrow(174, 78, 66, 78, SLATE, "slate", sw=3)}'
        f'{txt(120, 100, "Retour (− L)", fs=12, fill=SLATE, weight="700", anchor="middle")}'
        f'{box(176, 18, 72, 78, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=7)}'
        f'{txt(212, 55, "Charge", fs=13.5, fill=OCHRE, weight="700", anchor="middle")}'
        f'{txt(212, 74, "600 W", fs=12.5, fill=INK_SOFT, anchor="middle")}'
        f'</g>'
    )

    # Main comparison: Same 600 W appliance at 10 m distance (20 m cable) across 12V / 24V / 48V / 230V
    parts.append(box(18, 178, 964, 464, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 214, "Exemple concret : alimenter 600 W à 10 m (20 m aller-retour), limite ≤ 3 %", fs=19, fill=INK, weight="700", serif=True))

    cases = [
        ("12 V DC", "50,0 A", "≥ 35 mm²", 28, TERRA, TERRA_LT, "Câble énorme & cher !", "En 2,5 mm² → 7,2 V perdus (60 % !)"),
        ("24 V DC", "25,0 A", "≥ 10 mm²", 17, OCHRE, OCHRE_LT, "Section divisée par 4", "Déjà bien plus raisonnable"),
        ("48 V DC", "12,5 A", "≥ 2,5 mm²", 10, GREEN_MID, GREEN_LT, "Standard site isolé", "Section divisée par 16 vs 12 V"),
        ("230 V AC", "2,6 A", "1,5 mm²", 7.5, GREEN, GREEN_LT, "Très faible intensité", "Pertes négligeables (< 0,2 %)"),
    ]
    for i, (volt, amp, sec, rad, col, bg, note1, note2) in enumerate(cases):
        cx = 36 + i * 236
        parts.append(box(cx, 238, 220, 384, fill=bg, stroke=col, sw=1.8, rx=12))
        parts.append(txt(cx + 110, 276, volt, fs=24, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(pill(cx + 110, 308, f"Courant : {amp}", INK, "#FFFDF8", fs=14, w=158, h=28))

        # Proportional copper wire cross-section circle!
        cy = 408
        parts.append(f'<circle cx="{cx+110}" cy="{cy}" r="{rad+7}" fill="#3B342D" stroke="{INK}" stroke-width="1.6"/>')
        parts.append(f'<circle cx="{cx+110}" cy="{cy}" r="{rad}" fill="#C87544" stroke="#8C4820" stroke-width="1.6"/>')
        # Copper strand speckles
        if rad >= 15:
            for ang in range(0, 360, 60):
                sx = cx + 110 + (rad * 0.5) * math.cos(math.radians(ang))
                sy = cy + (rad * 0.5) * math.sin(math.radians(ang))
                parts.append(f'<circle cx="{sx:.1f}" cy="{sy:.1f}" r="3.2" fill="#E39D6B" opacity="0.8"/>')

        parts.append(txt(cx + 110, 488, f"Cuivre : {sec}", fs=17.5, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(txt(cx + 110, 520, note1, fs=13.5, fill=INK, weight="700", anchor="middle"))
        parts.append(txt(cx + 110, 544, note2, fs=12.2, fill=INK_SOFT, anchor="middle"))

        # Drop limit indicator bar
        parts.append(box(cx + 22, 570, 176, 34, fill="#FFFDF8", stroke=col, sw=1.2, rx=6))
        parts.append(txt(cx + 110, 592, "Cible ΔU ≤ 2–3 % ✓", fs=13, fill=col, weight="700", anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Sécurité incendie :",
            "un câble sous-dimensionné en 12 V dissipe la puissance perdue (R × I²) en chaleur → risque de feu !",
            "Doubler U divise la section par 4",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_interrupteur_differentiel_30ma() -> str:
    parts = []
    # Top half: Normal operation (I_in == I_out)
    parts.append(box(18, 18, 964, 210, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(168, 46, "✓  NORMAL : I_phase = I_neutre", GREEN, GREEN_LT, fs=14, w=274, h=28))

    # Left source -> Toroid -> Appliance
    parts.append(box(44, 88, 96, 108, fill=CREAM, stroke=INK, sw=1.8, rx=8))
    parts.append(txt(92, 138, "Réseau", fs=14.5, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(92, 158, "230 V", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Toroid magnetic ring
    parts.append(f'<ellipse cx="330" cy="142" rx="48" ry="62" fill="none" stroke="{SLATE}" stroke-width="12"/>')
    parts.append(f'<ellipse cx="330" cy="142" rx="48" ry="62" fill="none" stroke="{INK}" stroke-width="1.4"/>')
    parts.append(txt(330, 136, "Tore", fs=14, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(330, 154, "ΔI = 0", fs=14, fill=GREEN, weight="700", anchor="middle"))

    # Phase line (red) going right: 10.00 A
    parts.append(arrow(140, 108, 594, 108, TERRA, "terra", sw=4))
    parts.append(txt(222, 98, "Phase : 10,00 A →", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(484, 98, "10,00 A →", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    # Neutral line (slate/blue) returning left: 10.00 A
    parts.append(arrow(594, 176, 140, 176, SLATE, "slate", sw=4))
    parts.append(txt(484, 198, "← Neutre : 10,00 A", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(222, 198, "← 10,00 A", fs=13.5, fill=SLATE, weight="700", anchor="middle"))

    # Appliance box
    parts.append(box(602, 88, 128, 108, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=10))
    parts.append(txt(666, 138, "Appareil", fs=15.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(666, 160, "isolé · sain", fs=13, fill=INK_SOFT, anchor="middle"))

    # Verdict right
    parts.append(box(756, 78, 206, 126, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=10))
    parts.append(lines_txt(
        859, 112,
        ["Flux magnétiques", "opposés = 0", "→ Le circuit reste", "fermé (courant OK)."],
        fs=14, lh=22, fill=GREEN, weight="700", anchor="middle",
    ))

    # Middle/Bottom-left: Fault / Human Contact -> Instant Trip!
    parts.append(box(18, 242, 704, 400, fill=CARD, stroke=TERRA, sw=2.0))
    parts.append(pill(232, 272, "⚠  FUITE ≥ 30 mA : COUPURE EN < 30 ms !", TERRA, TERRA_LT, fs=14.5, w=396, h=30))

    parts.append(box(44, 336, 86, 108, fill=CREAM, stroke=INK, sw=1.8, rx=8))
    parts.append(txt(87, 396, "230 V", fs=14, fill=INK, weight="700", anchor="middle"))

    # Switch contacts OPEN (tripped!)
    parts.append(f'<line x1="130" y1="358" x2="176" y2="358" stroke="{TERRA}" stroke-width="4"/>')
    parts.append(f'<line x1="176" y1="358" x2="216" y2="334" stroke="{TERRA}" stroke-width="4" stroke-linecap="round"/>')
    parts.append(f'<line x1="130" y1="422" x2="176" y2="422" stroke="{SLATE}" stroke-width="4"/>')
    parts.append(f'<line x1="176" y1="422" x2="216" y2="398" stroke="{SLATE}" stroke-width="4" stroke-linecap="round"/>')
    parts.append(pill(196, 314, "OUVERT !", TERRA, TERRA_LT, fs=12.5, w=86, h=24))

    # Toroid unbalanced
    parts.append(f'<ellipse cx="320" cy="390" rx="46" ry="60" fill="none" stroke="{TERRA}" stroke-width="12"/>')
    parts.append(f'<ellipse cx="320" cy="390" rx="46" ry="60" fill="none" stroke="{INK}" stroke-width="1.4"/>')
    parts.append(txt(320, 384, "ΔI =", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(320, 404, "40 mA !", fs=15, fill=TERRA, weight="700", anchor="middle"))
    # Relay trip link back to switch
    parts.append(f'<path d="M 320,452 L 320,486 L 196,486 L 196,432" fill="none" stroke="{TERRA}" stroke-width="2.6" stroke-dasharray="5 3" marker-end="url(#arr-terra)"/>')
    parts.append(txt(260, 506, "Relais déclenche instantanément", fs=13, fill=TERRA, weight="700", anchor="middle"))

    # Phase 10.04 A right, Neutral only 10.00 A back
    parts.append(arrow(222, 358, 502, 358, TERRA, "terra", sw=4))
    parts.append(txt(438, 346, "10,04 A →", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(arrow(502, 422, 222, 422, SLATE, "slate", sw=4))
    parts.append(txt(438, 444, "← 10,00 A", fs=13.5, fill=SLATE, weight="700", anchor="middle"))

    # Faulty appliance + leakage path to Earth
    parts.append(box(510, 336, 118, 108, fill=TERRA_LT, stroke=TERRA, sw=2, rx=10))
    parts.append(txt(569, 378, "Défaut ou", fs=14, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(569, 398, "contact", fs=14, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(569, 418, "humain", fs=14, fill=TERRA, weight="700", anchor="middle"))

    # Leakage arrow down to Earth
    parts.append(arrow(569, 446, 569, 536, TERRA, "terra", sw=4, dash="5 3"))
    parts.append(txt(584, 496, "Fuite 40 mA", fs=14, fill=TERRA, weight="700"))
    parts.append(txt(584, 515, "vers la terre", fs=13, fill=INK_SOFT))
    # Earth symbol bottom
    parts.append(f'<line x1="546" y1="546" x2="592" y2="546" stroke="{INK}" stroke-width="2.6"/>')
    parts.append(f'<line x1="554" y1="554" x2="584" y2="554" stroke="{INK}" stroke-width="2.4"/>')
    parts.append(f'<line x1="562" y1="562" x2="576" y2="562" stroke="{INK}" stroke-width="2.2"/>')

    # Physiological scale at bottom of left fault box
    parts.append(box(38, 578, 664, 48, fill=CREAM, stroke=LINE, sw=1.2, rx=8))
    parts.append(txt(56, 607, "Effets du courant :", fs=13.5, fill=INK, weight="700"))
    parts.append(txt(196, 607, "10 mA : contraction", fs=13, fill=OCHRE, weight="700"))
    parts.append(txt(354, 607, "30 mA : SEUIL COUPURE", fs=13.5, fill=GREEN, weight="700"))
    parts.append(txt(540, 607, "50–100 mA : fibrillation !", fs=13, fill=TERRA, weight="700"))

    # Bottom-right panel: Front face + Monthly "T" Test button
    parts.append(box(738, 242, 244, 400, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(860, 276, "Test mensuel « T »", fs=19, fill=SLATE, weight="700", anchor="middle", serif=True))
    # Stylized DIN rail module front
    parts.append(box(782, 298, 156, 198, fill="#FFFDF8", stroke=INK, sw=2.2, rx=8))
    parts.append(txt(860, 326, "40 A · 30 mA", fs=14, fill=INK, weight="700", anchor="middle"))
    # Blue/Ochre T test button
    parts.append(box(804, 344, 44, 38, fill=OCHRE, stroke=INK, sw=1.6, rx=5))
    parts.append(txt(826, 370, "T", fs=20, fill="#FFFDF8", weight="700", anchor="middle"))
    parts.append(txt(888, 360, "Bouton", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(888, 376, "TEST", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))
    # Toggle lever
    parts.append(box(822, 412, 76, 48, fill=CREAM, stroke=INK, sw=1.6, rx=5))
    parts.append(f'<rect x="832" y="422" width="56" height="20" rx="4" fill="{SLATE}"/>')
    parts.append(txt(860, 480, "Type A / AC", fs=12.5, fill=INK_SOFT, anchor="middle"))

    parts.append(lines_txt(
        860, 526,
        [
            "Appuyer sur « T »",
            "1× par mois : simule",
            "une fuite et vérifie",
            "que la mécanique",
            "n'est pas grippée !",
        ],
        fs=13.5, lh=21, fill=INK, anchor="middle",
    ))

    parts.append(
        takeaway_bar(
            656,
            "Ne pas confondre :",
            "le disjoncteur protège les CÂBLES (surcharge/court-circuit) ; le différentiel 30 mA protège les HUMAINS !",
            "Sécurité vitale",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_contreventement_triangulation() -> str:
    parts = []
    # Left panel: Unbraced Rectangle -> Collapses into Parallelogram!
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(255, 48, "✗  RECTANGLE SANS DIAGONALE : INSTABLE", TERRA, TERRA_LT, fs=14, w=364, h=30))

    # Ghost upright rectangle (dashed)
    parts.append(f'<rect x="116" y="138" width="234" height="220" fill="none" stroke="{LINE}" stroke-width="2.4" stroke-dasharray="6 5"/>')
    # Collapsed tilted parallelogram under wind push!
    parts.append(
        f'<polygon points="116,358 350,358 424,158 190,158" fill="{TERRA_LT}" fill-opacity="0.65" '
        f'stroke="{TERRA}" stroke-width="8" stroke-linejoin="round"/>'
    )
    # Hinge pin circles at 4 corners
    for hx, hy in [(116, 358), (350, 358), (424, 158), (190, 158)]:
        parts.append(f'<circle cx="{hx}" cy="{hy}" r="9" fill="#FFFDF8" stroke="{INK}" stroke-width="2.4"/>')
    # Ground anchor line
    parts.append(f'<line x1="66" y1="362" x2="444" y2="362" stroke="{INK}" stroke-width="3"/>')

    # Wind arrows pushing top-left corner
    parts.append(arrow(42, 158, 168, 158, SLATE, "slate", sw=4.5))
    parts.append(arrow(42, 198, 150, 198, SLATE, "slate", sw=3.2, dash="5 3"))
    parts.append(txt(96, 144, "Poussée du vent →", fs=14.5, fill=SLATE, weight="700", anchor="middle"))

    # Collapse shift arc cleanly separated from heading
    parts.append(txt(264, 98, "Effondrement en parallélogramme !", fs=14.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(arrow(122, 120, 184, 120, TERRA, "terra", sw=3))

    # Mechanics explanation box
    parts.append(box(42, 404, 426, 214, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=10))
    parts.append(txt(62, 436, "Pourquoi un carré / rectangle plie :", fs=16.5, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        62, 466,
        [
            "• Les 4 longueurs de poutres restent identiques,",
            "  mais les 4 angles peuvent tourner librement.",
            "• Les simples vis ou tenons d'angle ne suffisent",
            "  pas face au bras de levier d'une rafale.",
            "• Résultat : mise en losange et basculement",
            "  de la serre, de l'abri ou de la charpente.",
        ],
        fs=14, lh=23, fill=INK,
    ))

    # Right panel: Triangulated Rigid Solutions!
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(745, 48, "✓  TRIANGLE VERROUILLÉ : INDÉFORMABLE", GREEN, GREEN_LT, fs=14, w=360, h=30))

    # Rigid main braced frame (diagonal wooden brace)
    parts.append(arrow(536, 148, 620, 148, SLATE, "slate", sw=4.5))
    parts.append(txt(578, 134, "Vent →", fs=14, fill=SLATE, weight="700", anchor="middle"))

    parts.append(f'<rect x="636" y="138" width="234" height="220" fill="{GREEN_LT}" fill-opacity="0.55" stroke="{GREEN}" stroke-width="8"/>')
    # Bold wooden diagonal brace (écharpe)
    parts.append(f'<line x1="636" y1="358" x2="870" y2="138" stroke="{OCHRE}" stroke-width="12" stroke-linecap="round"/>')
    parts.append(f'<line x1="636" y1="358" x2="870" y2="138" stroke="{INK}" stroke-width="2" stroke-dasharray="6 4" opacity="0.55"/>')
    for hx, hy in [(636, 358), (870, 358), (870, 138), (636, 138)]:
        parts.append(f'<circle cx="{hx}" cy="{hy}" r="9" fill="#FFFDF8" stroke="{INK}" stroke-width="2.4"/>')
    parts.append(f'<line x1="566" y1="362" x2="940" y2="362" stroke="{INK}" stroke-width="3"/>')
    parts.append(pill(753, 248, "Écharpe oblique", OCHRE, "#FFFDF8", fs=14, w=142, h=28))
    parts.append(txt(892, 232, "Traction /", fs=13, fill=GREEN, weight="700"))
    parts.append(txt(892, 250, "compression", fs=13, fill=GREEN, weight="700"))
    parts.append(txt(892, 268, "bloquée ✓", fs=13, fill=GREEN, weight="700"))

    # 3 practical carpentry solutions below
    sols = [
        (["1. Écharpe /", "croix St-André"], "Diagonale bois / câble", 530),
        (["2. Bracons", "obliques"], "Triangule chaque angle", 682),
        (["3. Panneau", "OSB cloué"], "Voile rigide continu", 834),
    ]
    for title_lines, desc, sx in sols:
        parts.append(box(sx, 404, 138, 214, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=9))
        mx = sx + 22
        my = 424
        parts.append(f'<rect x="{mx}" y="{my}" width="94" height="86" fill="#FFFDF8" stroke="{INK}" stroke-width="2"/>')
        if "Écharpe" in title_lines[0]:
            parts.append(f'<line x1="{mx}" y1="{my+86}" x2="{mx+94}" y2="{my}" stroke="{OCHRE}" stroke-width="4.5"/>')
            parts.append(f'<line x1="{mx}" y1="{my}" x2="{mx+94}" y2="{my+86}" stroke="{OCHRE}" stroke-width="2.5" stroke-dasharray="4 3"/>')
        elif "Bracons" in title_lines[0]:
            parts.append(f'<line x1="{mx}" y1="{my+36}" x2="{mx+36}" y2="{my}" stroke="{OCHRE}" stroke-width="5"/>')
            parts.append(f'<line x1="{mx+58}" y1="{my}" x2="{mx+94}" y2="{my+36}" stroke="{OCHRE}" stroke-width="5"/>')
        else:
            parts.append(f'<rect x="{mx+3}" y="{my+3}" width="88" height="80" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.5"/>')
            parts.append(f'<rect x="{mx+3}" y="{my+3}" width="88" height="80" fill="url(#hatch-wood)"/>')
            for nx in [mx + 10, mx + 47, mx + 84]:
                for ny in [my + 10, my + 43, my + 76]:
                    parts.append(f'<circle cx="{nx}" cy="{ny}" r="2.2" fill="{INK}"/>')
        parts.append(lines_txt(sx + 69, 536, title_lines, fs=13, lh=17, fill=GREEN, weight="700", anchor="middle"))
        parts.append(txt(sx + 69, 588, desc, fs=11.6, fill=INK_SOFT, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Principe géométrique :",
            "le triangle est le seul polygone indéformable — contrevente dans les 2 plans !",
            "Charpente & serre",
            accent=GREEN,
        )
    )
    return "".join(parts)


# ===========================================================================
# GROUP 3 — URBANISME, FONCIER, STATUTS, ÉCONOMIE, BIO & INSTITUTIONS (23 plates)
# ===========================================================================

def plate_homologation_vasp() -> str:
    parts = []
    # Main Van cutaway diagram (top 476 px)
    parts.append(box(18, 18, 964, 476, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Les 5 équipements fixes obligatoires d'un fourgon VASP Caravane", fs=20, fill=INK, weight="700", serif=True))

    # Stylized cutaway van profile centered (x=145..855, y=134..372)
    parts.append(
        f'<g transform="translate(155,134)">'
        # Van outer silhouette
        f'<path d="M 30,224 L 30,52 Q 30,26 62,26 L 456,26 Q 492,26 520,56 L 578,108 L 642,126 Q 664,132 664,160 L 664,224 Z" '
        f'fill="{CREAM}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
        # Cab windshield & seat
        f'<path d="M 482,42 L 566,112 L 482,112 Z" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2"/>'
        f'<line x1="468" y1="28" x2="468" y2="222" stroke="{INK}" stroke-width="2" stroke-dasharray="5 4"/>'
        f'{txt(550, 168, "Cabine", fs=14, fill=INK_SOFT, weight="600", anchor="middle")}'
        # 1. Fixed Bed (rear left)
        f'<rect x="44" y="128" width="160" height="32" rx="6" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2"/>'
        f'<rect x="44" y="160" width="160" height="54" rx="4" fill="{UMBER_LT}" stroke="{UMBER}" stroke-width="1.6"/>'
        f'{txt(124, 149, "1. Couchage fixe", fs=13.5, fill=SLATE, weight="700", anchor="middle")}'
        f'{txt(124, 178, "4. Rangements fermés", fs=12.5, fill=UMBER, weight="700", anchor="middle")}'
        # 2. Table + Bench (center-left)
        f'<rect x="220" y="138" width="84" height="14" rx="3" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.8"/>'
        f'<line x1="262" y1="152" x2="262" y2="214" stroke="{OCHRE}" stroke-width="3"/>'
        f'<rect x="218" y="176" width="32" height="38" rx="4" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.5"/>'
        f'{txt(262, 128, "3. Table + assise", fs=13, fill=OCHRE, weight="700", anchor="middle")}'
        # 3. Fixed Kitchenette (center-right)
        f'<rect x="322" y="114" width="132" height="100" rx="5" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>'
        f'<circle cx="358" cy="126" r="9" fill="#FFFDF8" stroke="{TERRA}" stroke-width="2"/>'
        f'<rect x="392" y="118" width="48" height="14" rx="3" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="1.5"/>'
        f'{txt(388, 162, "2. Cuisine fixe", fs=13.5, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(388, 182, "réchaud + gaz/élec", fs=12, fill=INK_SOFT, anchor="middle")}'
        f'{txt(388, 198, "homologués", fs=12, fill=INK_SOFT, anchor="middle")}'
        # Overhead lockers
        f'<rect x="52" y="38" width="220" height="36" rx="5" fill="{UMBER_LT}" stroke="{UMBER}" stroke-width="1.6"/>'
        f'{txt(162, 61, "Placards fermés (loquets anti-ouverture)", fs=12, fill=UMBER, weight="700", anchor="middle")}'
        # 5. Roof vent (top) + Floor vent (bottom)
        f'<rect x="324" y="16" width="76" height="14" rx="4" fill="{GREEN}" stroke="{INK}" stroke-width="1.4"/>'
        f'{arrow(362, 14, 362, -16, GREEN, "green", sw=2.6)}'
        f'{txt(362, -24, "5. Aération haute permanente", fs=13.5, fill=GREEN, weight="700", anchor="middle")}'
        f'<rect x="312" y="218" width="44" height="12" rx="3" fill="{SLATE}" stroke="{INK}" stroke-width="1.2"/>'
        f'{arrow(334, 256, 334, 234, SLATE, "slate", sw=2.6)}'
        f'{txt(334, 274, "5. Aération basse + issue de secours", fs=13.5, fill=SLATE, weight="700", anchor="middle")}'
        # Wheels
        f'<circle cx="146" cy="226" r="36" fill="#3B342D" stroke="{INK}" stroke-width="2.4"/>'
        f'<circle cx="146" cy="226" r="17" fill="{CREAM}" stroke="{INK}" stroke-width="1.8"/>'
        f'<circle cx="558" cy="226" r="36" fill="#3B342D" stroke="{INK}" stroke-width="2.4"/>'
        f'<circle cx="558" cy="226" r="17" fill="{CREAM}" stroke="{INK}" stroke-width="1.8"/>'
        f'</g>'
    )
    parts.append(pill(850, 92, "Répartition masses / PTAC", OCHRE, OCHRE_LT, fs=13, w=206, h=28))

    # Bottom administrative certification workflow
    parts.append(box(18, 508, 964, 134, fill=CARD, stroke=GREEN, sw=1.6))
    parts.append(txt(40, 536, "Démarche administrative pour passer de CTTE (utilitaire) à VASP Caravane :", fs=15.5, fill=GREEN, weight="700"))
    steps = [
        (40, 206, "1. Fourgon CTTE", "Aménagement fixe", INK_SOFT, CREAM),
        (280, 212, "2. Certificat Gaz/Élec", "Veritas ou Qualigaz", OCHRE, OCHRE_LT),
        (526, 206, "3. Contrôle DREAL", "Pesée & visite RTI", SLATE, SLATE_LT),
        (766, 196, "4. Carte grise VASP", "CT & assurance OK ✓", GREEN, GREEN_LT),
    ]
    for sx, sw, t1, t2, col, bg in steps:
        parts.append(box(sx, 552, sw, 72, fill=bg, stroke=col, sw=1.6, rx=9))
        parts.append(txt(sx + sw / 2, 581, t1, fs=14.5, fill=col, weight="700", anchor="middle"))
        parts.append(txt(sx + sw / 2, 605, t2, fs=13, fill=INK_SOFT, anchor="middle"))
    for ax1, ax2 in [(248, 276), (494, 522), (734, 762)]:
        parts.append(arrow(ax1, 588, ax2, 588, INK_SOFT, "soft", sw=2.8))

    parts.append(
        takeaway_bar(
            656,
            "Contrôle technique :",
            "un fourgon aménagé fixe resté en carte grise utilitaire (CTTE) est recalé en contre-visite depuis 2018.",
            "Véhicule Automoteur Spécialisé",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_pastille_stecal() -> str:
    parts = []
    # Left: Stylized French PLU Zoning Map with STECAL inset!
    parts.append(box(18, 18, 608, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(40, 50, "Plan Local d'Urbanisme (PLU) : les 4 zones & la pastille STECAL", fs=19, fill=INK, weight="700", serif=True))

    # Map canvas x=40..604, y=72..566
    # Zone N (Naturelle — green forest right/top)
    parts.append(f'<rect x="40" y="72" width="564" height="492" rx="10" fill="#DDE9DC" stroke="{GREEN}" stroke-width="1.8"/>')
    # Zone A (Agricole — warm ochre bottom-left/center)
    parts.append(f'<path d="M 40,234 Q 210,210 382,256 L 398,564 L 40,564 Z" fill="#F2E7CA" stroke="{OCHRE}" stroke-width="2"/>')
    # Zone AU (À urbaniser — soft terracotta strip)
    parts.append(f'<path d="M 40,180 Q 150,174 224,228 L 40,238 Z" fill="#F4DFD8" stroke="{TERRA_MID}" stroke-width="1.6"/>')
    # Zone U (Urbaine — slate village top-left)
    parts.append(f'<path d="M 40,72 L 242,72 L 220,184 Q 140,182 40,184 Z" fill="#DCE5EC" stroke="{SLATE}" stroke-width="2"/>')
    # Road winding through map
    parts.append(f'<path d="M 136,72 Q 160,184 268,266 T 346,564" fill="none" stroke="#FFFDF8" stroke-width="8"/>')
    parts.append(f'<path d="M 136,72 Q 160,184 268,266 T 346,564" fill="none" stroke="{INK_MUTE}" stroke-width="1.4" stroke-dasharray="6 5"/>')

    # Zone labels
    parts.append(pill(116, 114, "Zone U", SLATE, "#FFFDF8", fs=15, w=92, h=28))
    parts.append(txt(116, 144, "Urbaine (constructible)", fs=12, fill=SLATE, weight="600", anchor="middle"))
    parts.append(pill(122, 206, "AU (à urbaniser)", TERRA, "#FFFDF8", fs=12.5, w=122, h=24))
    parts.append(pill(144, 304, "Zone A · Agricole", OCHRE, "#FFFDF8", fs=15, w=156, h=28))
    parts.append(txt(144, 336, "Inconstructible hors ferme", fs=12.5, fill=UMBER, weight="600", anchor="middle"))
    parts.append(pill(496, 126, "Zone N · Naturelle", GREEN, "#FFFDF8", fs=15, w=156, h=28))
    parts.append(txt(496, 158, "Forêts, prairies protégées", fs=12.5, fill=GREEN, weight="600", anchor="middle"))

    # Highlighted PASTILLE STECAL sitting in Zone A/N border!
    parts.append(f'<ellipse cx="446" cy="390" rx="126" ry="104" fill="#FFFDF8" fill-opacity="0.92" stroke="{TERRA}" stroke-width="3.2" stroke-dasharray="9 5"/>')
    parts.append(pill(446, 308, "PASTILLE STECAL", TERRA, TERRA_LT, fs=14.5, w=164, h=28))
    # Cute minimal vector icons inside STECAL: Yurt + Tiny House!
    # Yurt left
    parts.append(
        f'<g transform="translate(362,366)">'
        f'<polygon points="0,28 38,4 76,28" fill="{OCHRE_LT}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="4" y="28" width="68" height="34" rx="2" fill="{CREAM}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="30" y="40" width="16" height="22" fill="{UMBER_LT}" stroke="{INK}" stroke-width="1.4"/>'
        f'{txt(38, 82, "Yourte", fs=13, fill=INK, weight="700", anchor="middle")}'
        f'</g>'
    )
    # Tiny house right
    parts.append(
        f'<g transform="translate(462,366)">'
        f'<polygon points="0,26 42,6 84,26" fill="{GREEN_LT}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="8" y="26" width="68" height="36" fill="{UMBER_LT}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="20" y="34" width="16" height="14" fill="{SLATE_LT}" stroke="{INK}" stroke-width="1.3"/>'
        f'<circle cx="24" cy="64" r="6" fill="#3B342D"/>'
        f'<circle cx="60" cy="64" r="6" fill="#3B342D"/>'
        f'{txt(42, 84, "Tiny house", fs=13, fill=INK, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(pill(446, 514, "Habitat réversible permanent autorisé ✓", GREEN, GREEN_LT, fs=12.5, w=258, h=26))

    parts.append(txt(322, 600, "STECAL = Secteur de Taille et de Capacité d'Accueil Limitées (loi ALUR, 2014)", fs=13.5, fill=INK_SOFT, weight="600", anchor="middle"))

    # Right panel: Legal Framework & Conditions
    parts.append(box(642, 18, 340, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(txt(812, 54, "Cadre légal (loi ALUR)", fs=20, fill=TERRA, weight="700", anchor="middle", serif=True))

    cards = [
        ("1. Caractère exceptionnel", "Créée uniquement par la commune ou l'intercommunalité lors d'une révision du PLU.", OCHRE, OCHRE_LT),
        ("2. Avis de la CDPENAF", "Commission départementale veillant à ne pas grignoter les terres agricoles fertiles.", SLATE, SLATE_LT),
        ("3. Résidences démontables", "Yourtes, tiny houses, cabanes sans fondation béton : habitat permanent (≥ 8 mois/an).", GREEN, GREEN_LT),
        ("4. Règlement sur mesure", "Le PLU fixe hauteur, emprise, intégration paysagère et autonomie eau/assainissement.", UMBER, UMBER_LT),
    ]
    for i, (ct, cd, col, bg) in enumerate(cards):
        cy = 78 + i * 136
        parts.append(box(662, cy, 300, 122, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(680, cy + 30, ct, fs=15.5, fill=col, weight="700", serif=True))
        # Wrap description cleanly in 3 lines
        words = cd.split()
        lines, cur = [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 36:
                cur = (cur + " " + w).strip()
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        parts.append(lines_txt(680, cy + 56, lines, fs=13.5, lh=20, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Réflexe terrain :",
            "hors pastille STECAL ou zone U, habiter à l'année en yourte/tiny house en zone A ou N reste illégal.",
            "Urbanisme & habitat léger",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_certificat_urbanisme_cub() -> str:
    parts = []
    # Top comparison: CUa (informatif) vs CUb (opérationnel)
    parts.append(box(18, 18, 356, 376, fill=CARD, stroke=LINE, sw=1.6))
    parts.append(pill(196, 50, "CUa · Informatif (simple)", INK_SOFT, CREAM, fs=14.5, w=230, h=30))
    parts.append(txt(196, 86, "Donne uniquement l'état général du terrain :", fs=13.5, fill=INK_SOFT, anchor="middle"))
    parts.append(lines_txt(
        46, 124,
        [
            "• Zonage PLU (U, AU, A ou N)",
            "• Servitudes d'utilité publique",
            "• Taxes d'urbanisme applicables",
            "• Droit de préemption urbain",
            "",
            "✗ Ne dit PAS si VOTRE projet",
            "  précis est réalisable !",
        ],
        fs=14.5, lh=26, fill=INK,
    ))
    parts.append(pill(196, 356, "Instruction : 1 mois (gratuit)", INK_SOFT, CREAM, fs=13, w=224, h=28))

    # Right highlight: CUb Opérationnel
    parts.append(box(392, 18, 590, 376, fill=GREEN_LT, stroke=GREEN, sw=2.2))
    parts.append(pill(687, 50, "✓  CUb · OPÉRATIONNEL (recommandé avant achat !)", GREEN, "#FFFDF8", fs=14.5, w=414, h=32))
    parts.append(txt(687, 88, "Vérifie la faisabilité concrète d'un projet précis sur la parcelle :", fs=14.5, fill=GREEN, weight="700", anchor="middle"))

    checks = [
        ("Faisabilité du projet", "Maison, hangar agricole, serre, réhabilitation d'une grange"),
        ("État réel des réseaux", "Eau potable, électricité (Enedis), voirie, assainissement"),
        ("Règles & servitudes", "PLU, zone inondable (PPRI), périmètre ABF, reculs"),
        ("Sécurité juridique", "Fige les règles d'urbanisme et taxes pendant 18 mois !"),
    ]
    for i, (t1, t2) in enumerate(checks):
        cy = 108 + i * 64
        parts.append(box(418, cy, 538, 54, fill="#FFFDF8", stroke=GREEN, sw=1.4, rx=8))
        parts.append(f'<circle cx="444" cy="{cy+27}" r="12" fill="{GREEN}"/>')
        parts.append(txt(444, cy + 32, "✓", fs=14, fill="#fff", weight="700", anchor="middle"))
        parts.append(txt(468, cy + 23, t1, fs=15, fill=GREEN, weight="700"))
        parts.append(txt(468, cy + 43, t2, fs=13.2, fill=INK_SOFT))

    # Bottom Timeline: Before Compromis -> 2 months -> 18 months lock!
    parts.append(box(18, 412, 964, 230, fill=CARD, stroke=SLATE, sw=1.6))
    parts.append(txt(42, 446, "Calendrier stratégique avant de signer l'achat d'un terrain rural", fs=19, fill=SLATE, weight="700", serif=True))

    tl = [
        (42, 204, "1. Dépôt en mairie", "Cerfa 13410 · Gratuit", "Plan + note descriptive", SLATE, SLATE_LT),
        (280, 204, "2. Instruction", "Délai : 2 mois", "Silence = CUb négatif !", OCHRE, OCHRE_LT),
        (518, 204, "3. CUb positif", "Droits figés 18 mois", "Clause suspensive au compromis", GREEN, GREEN_LT),
        (756, 204, "4. Permis / DP", "Déposé sereinement", "Le CUb ≠ autorisation travaux", GREEN, GREEN_LT),
    ]
    for tx0, tw, a, b, c, col, bg in tl:
        parts.append(box(tx0, 472, tw, 134, fill=bg, stroke=col, sw=1.8, rx=10))
        parts.append(txt(tx0 + tw / 2, 504, a, fs=15.5, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(pill(tx0 + tw / 2, 536, b, col, "#FFFDF8", fs=13, w=tw - 24, h=26))
        parts.append(txt(tx0 + tw / 2, 580, c, fs=12.6, fill=INK_SOFT, anchor="middle"))
    for ax1, ax2 in [(248, 276), (486, 514), (724, 752)]:
        parts.append(arrow(ax1, 538, ax2, 538, INK_SOFT, "soft", sw=3))

    parts.append(
        takeaway_bar(
            656,
            "À ne jamais oublier :",
            "tout le monde (même non propriétaire) peut demander un CUb gratuit avant de s'engager !",
            "Cerfa 13410 · Valable 18 mois",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_reglementation_re2020() -> str:
    parts = []
    # Top lintel banner (3 pillars roof)
    parts.append(box(18, 18, 964, 78, fill=GREEN_LT, stroke=GREEN, sw=1.8))
    parts.append(txt(500, 52, "Les 3 piliers réglementaires des constructions neuves depuis 2022", fs=21, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(500, 78, "Énergie sobre (Bbio)  +  Bas carbone sur 50 ans (Ic)  +  Résilience canicule (DH)", fs=14.5, fill=INK_SOFT, weight="600", anchor="middle"))

    # Pillar 1: Sobriété énergétique (Bbio / Cep)
    parts.append(box(18, 112, 308, 530, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(pill(172, 146, "1 · ÉNERGIE (Bbio & Cep)", SLATE, SLATE_LT, fs=14, w=234, h=30))
    # Bioclimatic envelope diagram
    parts.append(
        f'<g transform="translate(56,178)">'
        f'<polygon points="116,12 12,78 220,78" fill="{OCHRE_LT}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="30" y="78" width="172" height="114" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2.2"/>'
        f'<rect x="74" y="102" width="84" height="54" fill="#FFFDF8" stroke="{OCHRE}" stroke-width="2"/>'
        f'{sun_icon(202, 26, r=12, color=OCHRE)}'
        f'{arrow(188, 42, 134, 116, OCHRE, "ochre", sw=2.6, dash="4 3")}'
        f'{txt(116, 178, "Enveloppe compacte & isolée", fs=12.5, fill=SLATE, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(lines_txt(
        40, 412,
        [
            "• Bbio (Besoin Bioclimatique) :",
            "  réduit de −30 % vs RT2012",
            "  (orientation sud, compacité,",
            "  isolation forte, étanchéité).",
            "",
            "• Fin du gaz fossile seul en",
            "  maison neuve : bois, PAC,",
            "  solaire privilégiés.",
        ],
        fs=13.8, lh=22, fill=INK,
    ))

    # Pillar 2: Carbone cycle de vie (Ic_construction staircase!)
    parts.append(box(346, 112, 308, 530, fill=CARD, stroke=GREEN, sw=2.0))
    parts.append(pill(500, 146, "2 · CARBONE (Ic_construction)", GREEN, GREEN_LT, fs=14, w=254, h=30))
    parts.append(txt(500, 186, "Plafond kg CO₂éq / m² (en baisse !)", fs=13.5, fill=INK_SOFT, weight="600", anchor="middle"))

    # Stepped descending bar chart 2022 -> 2025 -> 2028 -> 2031
    steps = [
        ("2022", 640, 150, OCHRE),
        ("2025", 530, 124, OCHRE_MID),
        ("2028", 475, 110, GREEN_MID),
        ("2031", 415, 96, GREEN),
    ]
    base_y = 382
    for i, (yr, val, bh, col) in enumerate(steps):
        bx = 374 + i * 66
        parts.append(f'<rect x="{bx}" y="{base_y - bh}" width="48" height="{bh}" rx="6" fill="{col}" opacity="0.82" stroke="{INK}" stroke-width="1.4"/>')
        parts.append(txt(bx + 24, base_y - bh - 8, str(val), fs=13.5, fill=col, weight="700", anchor="middle"))
        parts.append(txt(bx + 24, base_y + 20, yr, fs=13.5, fill=INK, weight="700", anchor="middle"))
    parts.append(f'<line x1="364" y1="{base_y}" x2="634" y2="{base_y}" stroke="{INK}" stroke-width="1.8"/>')

    parts.append(lines_txt(
        368, 424,
        [
            "• Analyse sur 50 ans (ACV) :",
            "  extraction → chantier → fin de vie.",
            "",
            "• Avantage majeur aux matériaux",
            "  BIOSOURCÉS (bois, paille, chanvre,",
            "  terre crue) qui stockent du CO₂",
            "  face au béton et à l'acier.",
        ],
        fs=13.8, lh=22, fill=INK,
    ))

    # Pillar 3: Confort d'été (DH - Degrés-Heures)
    parts.append(box(674, 112, 308, 530, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(828, 146, "3 · CONFORT D'ÉTÉ (DH)", TERRA, TERRA_LT, fs=14, w=224, h=30))
    parts.append(txt(828, 186, "Indicateur Degrés-Heures d'inconfort", fs=13.5, fill=INK_SOFT, weight="600", anchor="middle"))

    # Mini DH gauge bar (0 -> 350 -> 1250 DH)
    parts.append(f'<rect x="702" y="218" width="84" height="36" rx="5" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="1.8"/>')
    parts.append(f'<rect x="786" y="218" width="94" height="36" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.8"/>')
    parts.append(f'<rect x="880" y="218" width="76" height="36" rx="5" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="1.8"/>')
    parts.append(txt(744, 241, "< 350", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(833, 241, "350–1250", fs=13, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(918, 241, "> 1250", fs=13, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(744, 274, "✓ Confort", fs=12.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(833, 274, "Toléré", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(918, 274, "✗ Refusé", fs=12.5, fill=TERRA, weight="700", anchor="middle"))

    # Summer shading visual
    parts.append(box(702, 302, 254, 82, fill=OCHRE_LT, stroke=OCHRE, sw=1.4, rx=8))
    parts.append(txt(829, 329, "Leviers passifs anti-canicule :", fs=14, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(829, 353, "Brise-soleil · Déphasage (12 h)", fs=13.2, fill=INK, anchor="middle"))
    parts.append(txt(829, 373, "Inertie intérieure · Surventilation nuit", fs=13.2, fill=INK, anchor="middle"))

    parts.append(lines_txt(
        696, 424,
        [
            "• Mesure la durée ET l'intensité",
            "  des heures au-dessus de 26–28 °C",
            "  pendant une vague de chaleur.",
            "",
            "• Évite les maisons « thermos »",
            "  invivables en été sans",
            "  climatisation énergivore.",
        ],
        fs=13.8, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Champ d'application :",
            "obligatoire pour toute maison neuve (permis de construire) ; hors rénovation d'ancien.",
            "En vigueur depuis 2022",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_safer() -> str:
    parts = []
    # Full flowchart of rural land sale + SAFER preemption
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Circuit d'une vente de terre agricole ou naturelle : le rôle pivot de la SAFER", fs=19.5, fill=INK, weight="700", serif=True))

    # Node 1: Vendeur + Notaire (top-left)
    parts.append(box(42, 92, 232, 118, fill=CREAM, stroke=INK, sw=1.8, rx=12))
    parts.append(txt(158, 126, "1. Vente d'un terrain", fs=16.5, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(txt(158, 152, "Agricole ou naturel", fs=14, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(158, 174, "(zone A, N ou bâti rural)", fs=13.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(158, 196, "Notaire prépare la vente", fs=13, fill=UMBER, weight="700", anchor="middle"))

    parts.append(arrow(276, 151, 356, 151, INK, "ink", sw=3.4))
    parts.append(txt(316, 138, "DIA", fs=14, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(316, 174, "obligatoire", fs=12, fill=INK_SOFT, anchor="middle"))

    # Node 2: SAFER Hub (top-center)
    parts.append(box(362, 82, 276, 138, fill=GREEN_LT, stroke=GREEN, sw=2.4, rx=14))
    parts.append(txt(500, 118, "2. SAFER informée", fs=20, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(500, 146, "Délai légal : 2 mois", fs=15, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(500, 170, "Évalue prix, usage agricole et", fs=13.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(500, 190, "risque de spéculation foncière", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Two branches from SAFER
    # Branch A (Right): No preemption -> direct sale
    parts.append(arrow(640, 151, 718, 151, SLATE, "slate", sw=3.4))
    parts.append(box(724, 92, 234, 118, fill=SLATE_LT, stroke=SLATE, sw=1.8, rx=12))
    parts.append(txt(841, 126, "Cas A · Pas de préemption", fs=15.5, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(841, 152, "(majorité des ventes)", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(841, 176, "La vente se conclut", fs=13.5, fill=INK, anchor="middle"))
    parts.append(txt(841, 196, "avec l'acheteur initial ✓", fs=13.5, fill=SLATE, weight="700", anchor="middle"))

    # Branch B (Down): Preemption -> Call for candidates -> Retrocession!
    parts.append(arrow(500, 222, 500, 278, OCHRE, "ochre", sw=4))
    parts.append(pill(626, 250, "Cas B : Droit de préemption exercé", OCHRE, OCHRE_LT, fs=13.5, w=238, h=28))

    parts.append(box(42, 286, 916, 154, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=12))
    parts.append(txt(500, 318, "3. Rétrocession d'intérêt général (appel à candidatures public)", fs=18, fill=OCHRE, weight="700", anchor="middle", serif=True))

    sub_steps = [
        (68, 260, "Achat prioritaire SAFER", "Peut contester un prix spéculatif abusif", TERRA),
        (370, 260, "Comité technique local", "Examine les dossiers (viabilité, bio, local)", OCHRE),
        (672, 260, "Attribution au porteur", "Jeune agriculteur, micro-ferme bio, prairie", GREEN),
    ]
    for sx, sw, t1, t2, col in sub_steps:
        parts.append(box(sx, 338, sw, 82, fill="#FFFDF8", stroke=col, sw=1.6, rx=9))
        parts.append(txt(sx + sw / 2, 368, t1, fs=14.8, fill=col, weight="700", anchor="middle"))
        parts.append(txt(sx + sw / 2, 396, t2, fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(330, 379, 366, 379, OCHRE, "ochre", sw=3))
    parts.append(arrow(632, 379, 668, 379, GREEN, "green", sw=3))

    # Bottom 3 strategic missions
    missions = [
        ("Installer des agriculteurs", "Favorise l'accès au foncier des jeunes et des projets en agriculture biologique.", GREEN, GREEN_LT),
        ("Freiner la spéculation", "Maintient des prix agricoles accessibles face aux achats purement résidentiels.", OCHRE, OCHRE_LT),
        ("Protéger les terres", "Lutte contre le morcellement et l'artificialisation des sols nourriciers.", SLATE, SLATE_LT),
    ]
    for i, (mt, md, col, bg) in enumerate(missions):
        mx = 42 + i * 312
        parts.append(box(mx, 464, 292, 154, fill=bg, stroke=col, sw=1.5, rx=10))
        parts.append(txt(mx + 146, 496, mt, fs=16.5, fill=col, weight="700", anchor="middle", serif=True))
        # wrap md
        words, lns, cur = md.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 33:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(mx + 146, 528, lns, fs=13.6, lh=22, fill=INK, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Conseil installation :",
            "se faire connaître très tôt auprès du conseiller SAFER local et suivre les appels à candidatures.",
            "Mission d'intérêt général",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_bail_rural_fermage() -> str:
    parts = []
    # Top 9-year renewable timeline
    parts.append(box(18, 18, 964, 178, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 52, "Durée minimale 9 ans & renouvellement automatique de droit", fs=20, fill=GREEN, weight="700", serif=True))

    # Timeline bar
    parts.append(f'<rect x="52" y="84" width="440" height="44" rx="8" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.2"/>')
    parts.append(txt(272, 112, "Bail initial : 9 ans minimum", fs=16, fill=GREEN, weight="700", anchor="middle"))
    parts.append(arrow(496, 106, 540, 106, GREEN, "green", sw=3.6))
    parts.append(f'<rect x="546" y="84" width="320" height="44" rx="8" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2" stroke-dasharray="6 3"/>')
    parts.append(txt(706, 112, "Renouvellement de droit (+9 ans)", fs=15.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(arrow(870, 106, 916, 106, GREEN, "green", sw=3.6))
    parts.append(txt(944, 113, "…", fs=26, fill=GREEN, weight="700", anchor="middle"))

    parts.append(txt(52, 158, "An 0 (signature)", fs=13, fill=INK_SOFT, weight="600"))
    parts.append(txt(492, 158, "An 9", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(866, 158, "An 18", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(272, 176, "Sécurité indispensable pour planter haies, vergers, serres et sol vivant", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Middle 4 Protection Medallions (2x2 grid)
    prots = [
        ("1. Loyer encadré (fermage)", "Fixé par arrêté préfectoral (mini / maxi à l'hectare) selon la qualité agronomique — jamais de loyer libre abusif.", SLATE, SLATE_LT),
        ("2. Droit de préemption", "Si le propriétaire vend la terre, le fermier en place est prioritaire pour l'acheter (au prix du marché ou révisé).", OCHRE, OCHRE_LT),
        ("3. Indemnité d'améliorations", "En fin de bail, les investissements durables (drainage, plantations, bâtiments autorisés) sont indemnisés.", GREEN, GREEN_LT),
        ("4. Clauses environnementales (BRE)", "Option Bail Rural Environnemental : cahier des charges bio, maintien des haies, prairies, zéro labour.", GREEN, GREEN_LT),
    ]
    for i, (pt, pd, col, bg) in enumerate(prots):
        col_i = i % 2
        row_i = i // 2
        px = 18 + col_i * 490
        py = 212 + row_i * 172
        parts.append(box(px, py, 474, 156, fill=CARD, stroke=col, sw=1.8, rx=12))
        parts.append(box(px + 16, py + 16, 442, 36, fill=bg, stroke=col, sw=1.2, rx=7))
        parts.append(txt(px + 30, py + 40, pt, fs=16.5, fill=col, weight="700", serif=True))
        # Wrap pd
        words, lns, cur = pd.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 54:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(px + 22, py + 80, lns, fs=14.2, lh=22, fill=INK))

    # Bottom mini comparison strip: Bail rural vs Bail long terme (18/25 ans)
    parts.append(box(18, 558, 964, 84, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=10))
    parts.append(txt(42, 588, "Bon à savoir :", fs=15.5, fill=OCHRE, weight="700"))
    parts.append(txt(158, 588, "même un accord ORAL avec paiement d'un loyer ou contrepartie en nature crée un bail rural légal !", fs=14.5, fill=INK, weight="600"))
    parts.append(txt(42, 616, "Des baux à long terme (18 ans, 25 ans, de carrière) offrent en plus des avantages fiscaux importants au propriétaire.", fs=13.8, fill=INK_SOFT))

    parts.append(
        takeaway_bar(
            656,
            "Statut du fermage :",
            "le contrat le plus protecteur pour bâtir sereinement une micro-ferme sur terre louée.",
            "Code rural · Ordre public",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_commodat_pret_usage() -> str:
    parts = []
    # Left panel: Strict Zero-Fee Gratuitous Loan (True Commodat)
    parts.append(box(18, 18, 466, 420, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(251, 50, "✓  VRAI COMMODAT (100 % GRATUIT)", GREEN, GREEN_LT, fs=14.5, w=324, h=30))

    # Balance scale / 0 € visual emblem
    parts.append(f'<circle cx="251" cy="148" r="56" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(txt(251, 152, "0 €", fs=36, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(251, 178, "0 contrepartie", fs=13, fill=GREEN, weight="700", anchor="middle"))

    parts.append(lines_txt(
        44, 240,
        [
            "• Le propriétaire prête un terrain sans",
            "  AUCUN loyer financier.",
            "• Aucune contrepartie exigée en légumes,",
            "  foin, bois ou entretien obligé.",
            "• Contrat écrit conseillé (durée, usage,",
            "  préavis de restitution).",
            "• Parfait pour démarrer un potager annuel",
            "  ou tester un terrain sans frais.",
        ],
        fs=14.2, lh=23, fill=INK,
    ))

    # Right panel: Precariousness & Requalification Trap!
    parts.append(box(516, 18, 466, 420, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(749, 50, "⚠  PRÉCARITÉ & PIÈGE JURIDIQUE", TERRA, TERRA_LT, fs=14.5, w=320, h=30))

    # Warning box 1: Requalification trap
    parts.append(box(540, 88, 418, 156, fill=TERRA_LT, stroke=TERRA, sw=1.6, rx=10))
    parts.append(txt(560, 118, "Piège de la requalification :", fs=16, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        560, 146,
        [
            "Dès qu'existe une contrepartie régulière",
            "(ex. « tu me donnes 1 panier par semaine »",
            "ou « tu paies la taxe foncière ») :",
            "→ Requalifiable en BAIL RURAL de 9 ans !",
        ],
        fs=14, lh=23, fill=INK,
    ))

    # Warning box 2: No long-term security
    parts.append(box(540, 262, 418, 156, fill=OCHRE_LT, stroke=OCHRE, sw=1.6, rx=10))
    parts.append(txt(560, 292, "Risque majeur de précarité :", fs=16, fill=OCHRE, weight="700", serif=True))
    parts.append(lines_txt(
        560, 320,
        [
            "• Aucun droit au renouvellement garanti.",
            "• Reprise possible au terme ou en cas de",
            "  besoin pressant / succession / vente.",
            "• ✗ Risqué pour verger, serre, puits, haies !",
        ],
        fs=14, lh=23, fill=INK,
    ))

    # Bottom visual decision spectrum: Annuals -> Perennials
    parts.append(box(18, 454, 964, 188, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 488, "Quel contrat choisir selon l'horizon de vos plantations ?", fs=18.5, fill=INK, weight="700", serif=True))

    horizons = [
        (42, 286, "1 – 2 ans · Légumes annuels", "Potager test, engrais verts, planches mobiles", "Commodat OK ✓", GREEN, GREEN_LT),
        (356, 288, "3 – 9 ans · Micro-ferme", "Serres tunnels, irrigation, sol vivant bâti", "Bail rural recommandé", OCHRE, OCHRE_LT),
        (672, 286, "10 – 40 ans · Verger / Bâti", "Arbres fruitiers, haies, hangar, maison", "Bail long terme ou achat", SLATE, SLATE_LT),
    ]
    for hx, hw, t1, t2, badge, col, bg in horizons:
        parts.append(box(hx, 508, hw, 114, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(hx + hw / 2, 536, t1, fs=14.8, fill=col, weight="700", anchor="middle"))
        parts.append(txt(hx + hw / 2, 560, t2, fs=12.8, fill=INK_SOFT, anchor="middle"))
        parts.append(pill(hx + hw / 2, 594, badge, col, "#FFFDF8", fs=13, w=hw - 36, h=26))

    parts.append(
        takeaway_bar(
            656,
            "Code civil (art. 1875) :",
            "le prêt à usage est « essentiellement gratuit » — la moindre contrepartie change sa nature légale.",
            "Prêt à usage",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_msa_cotisant_solidaire() -> str:
    parts = []
    # Top threshold meter (0 -> 1/4 SMA -> 1 SMA)
    parts.append(box(18, 18, 964, 248, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Échelle d'affiliation à la MSA : où se situe le cotisant solidaire ?", fs=20, fill=INK, weight="700", serif=True))

    # 3 contiguous threshold blocks
    zones = [
        (42, 244, "Jardinier amateur", "< 1/4 SMA", "< 150 h / an", "Pas de statut agricole", INK_SOFT, CREAM),
        (294, 376, "COTISANT SOLIDAIRE", "1/4 SMA  à  < 1 SMA", "150 à 1 199 h / an", "Statut agricole intermédiaire", OCHRE, OCHRE_LT),
        (678, 280, "Chef d'exploitation", "≥ 1 SMA", "≥ 1 200 h / an", "Affiliation complète MSA", GREEN, GREEN_LT),
    ]
    for zx, zw, title, sma_s, hrs_s, note, col, bg in zones:
        sw = 2.8 if "COTISANT" in title else 1.5
        parts.append(box(zx, 84, zw, 152, fill=bg, stroke=col, sw=sw, rx=10))
        parts.append(txt(zx + zw / 2, 118, title, fs=18 if "COTISANT" in title else 16, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(pill(zx + zw / 2, 152, sma_s, col, "#FFFDF8", fs=14, w=zw - 36, h=28))
        parts.append(txt(zx + zw / 2, 190, hrs_s, fs=14, fill=INK, weight="700", anchor="middle"))
        parts.append(txt(zx + zw / 2, 216, note, fs=13, fill=INK_SOFT, anchor="middle"))

    # Bottom 2-column Rights vs Limits for Cotisant Solidaire
    parts.append(box(18, 284, 474, 358, fill=GREEN_LT, stroke=GREEN, sw=1.8))
    parts.append(pill(255, 318, "✓  CE QUE LE STATUT PERMET", GREEN, "#FFFDF8", fs=14.5, w=278, h=30))
    parts.append(lines_txt(
        46, 366,
        [
            "✓ Obtenir un n° SIRET agricole officiel",
            "   et vendre légalement sa production",
            "   (marchés, paniers, AMAP, épiceries).",
            "",
            "✓ Cotisation allégée (cotisation de",
            "   solidarité proportionnelle au revenu).",
            "",
            "✓ Idéal en pluriactivité (salarié à",
            "   temps partiel, artisan, démarrage",
            "   progressif de micro-ferme).",
        ],
        fs=14.5, lh=24, fill=INK,
    ))

    parts.append(box(508, 284, 474, 358, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(pill(745, 318, "✗  LIMITES IMPORTANTES À CONNAÎTRE", TERRA, "#FFFDF8", fs=14.5, w=328, h=30))
    parts.append(lines_txt(
        536, 366,
        [
            "✗ AUCUN trimestre de retraite validé",
            "   par la cotisation de solidarité.",
            "",
            "✗ AUCUNE couverture maladie propre",
            "   (rester affilié via un autre emploi",
            "   ou la PUMa / régime général).",
            "",
            "✗ Pas d'accès direct aux aides",
            "   d'installation (DJA) réservées aux",
            "   chefs d'exploitation (≥ 1 SMA).",
        ],
        fs=14.5, lh=24, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Cotisation de solidarité :",
            "ouvre la vente légale dès 1/4 SMA, mais prévoir une couverture sociale principale à côté.",
            "MSA · Statut intermédiaire",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_sma_surface_minimale() -> str:
    parts = []
    # Left panel: Proportional Land Surface Scale by Production Type!
    parts.append(box(18, 18, 566, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(40, 52, "1 SMA varie énormément selon le type de culture", fs=20, fill=INK, weight="700", serif=True))
    parts.append(txt(40, 76, "Seuil fixé par arrêté préfectoral dans chaque département (ordres de grandeur).", fs=13.8, fill=INK_SOFT))

    # Proportional area boxes stacked cleanly (relative visual areas)
    # 1. Grandes cultures (~20 ha)
    parts.append(box(44, 102, 514, 152, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=10))
    parts.append(txt(64, 134, "Grandes cultures (céréales)", fs=17, fill=OCHRE, weight="700", serif=True))
    parts.append(txt(536, 134, "~15 à 25 ha", fs=19, fill=OCHRE, weight="700", anchor="end", serif=True))
    parts.append(txt(64, 160, "Surface de référence départementale (coeff. 1)", fs=13.5, fill=INK_SOFT))
    # Subtle field furrow lines
    for fy in range(180, 240, 14):
        parts.append(f'<line x1="64" y1="{fy}" x2="536" y2="{fy}" stroke="{OCHRE}" stroke-width="1" stroke-dasharray="10 6" opacity="0.45"/>')

    # 2. Polyculture / élevage (~10–15 ha)
    parts.append(box(44, 272, 368, 118, fill=UMBER_LT, stroke=UMBER, sw=1.8, rx=10))
    parts.append(txt(64, 304, "Polyculture-élevage herbager", fs=15.5, fill=UMBER, weight="700", serif=True))
    parts.append(txt(394, 304, "~10–15 ha", fs=16.5, fill=UMBER, weight="700", anchor="end", serif=True))
    parts.append(txt(64, 332, "Prairies, fourrage & troupeaux", fs=13.5, fill=INK_SOFT))

    # 3. Maraîchage plein champ (0.5 à 2 ha)
    parts.append(box(44, 408, 224, 104, fill=GREEN_LT, stroke=GREEN, sw=2.2, rx=10))
    parts.append(txt(60, 438, "Maraîchage plein champ", fs=15.5, fill=GREEN, weight="700", serif=True))
    parts.append(txt(60, 466, "0,5 à 2 ha", fs=22, fill=GREEN, weight="700", serif=True))
    parts.append(txt(60, 494, "Haute valeur au m²", fs=13, fill=INK_SOFT))

    # 4. Serres / PPAM / Champignons (0.15 à 0.5 ha)
    parts.append(box(286, 408, 272, 104, fill=SLATE_LT, stroke=SLATE, sw=2.0, rx=10))
    parts.append(txt(304, 438, "Sous serre / PPAM / pépinière", fs=15, fill=SLATE, weight="700", serif=True))
    parts.append(txt(304, 466, "0,15 à 0,5 ha", fs=22, fill=SLATE, weight="700", serif=True))
    parts.append(txt(304, 494, "Coefficient d'équivalence fort !", fs=13, fill=INK_SOFT))

    # Mini explanation note
    parts.append(box(44, 530, 514, 92, fill=CREAM, stroke=LINE, sw=1.3, rx=8))
    parts.append(txt(62, 558, "Principe d'équivalence :", fs=14.5, fill=INK, weight="700"))
    parts.append(txt(62, 582, "1000 m² de serre chauffée ou 1 ha de maraîchage diversifié équivalent", fs=13.8, fill=INK_SOFT))
    parts.append(txt(62, 604, "socialement à 15–20 ha de blé pour atteindre 1 SMA.", fs=13.8, fill=INK_SOFT))

    # Right panel: The 3 alternative pathways to Chef d'exploitation
    parts.append(box(600, 18, 382, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(791, 54, "3 voies vers 1 SMA (Chef MSA)", fs=19.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(791, 78, "Il suffit d'atteindre UN SEUL critère :", fs=14, fill=INK_SOFT, anchor="middle"))

    voies = [
        ("Voie 1 · Surface", "≥ 1 SMA départementale", "Cumul pondéré des surfaces (plein champ + serres + ruches + animaux).", GREEN, GREEN_LT),
        ("Voie 2 · Temps de travail", "≥ 1 200 heures / an", "Utile en production hors-sol, micropousses, transformation ou pépinière.", SLATE, SLATE_LT),
        ("Voie 3 · Revenu agricole", "≥ 800 SMIC horaires / an", "Déclenche l'affiliation complète si l'activité dégage un revenu pro suffisant.", OCHRE, OCHRE_LT),
    ]
    for i, (vt, vm, vd, col, bg) in enumerate(voies):
        vy = 102 + i * 134
        parts.append(box(622, vy, 338, 114, fill=bg, stroke=col, sw=1.7, rx=10))
        parts.append(txt(640, vy + 28, vt, fs=14.5, fill=col, weight="700"))
        parts.append(txt(640, vy + 54, vm, fs=18, fill=INK, weight="700", serif=True))
        # wrap vd
        words, lns, cur = vd.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 44:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(640, vy + 78, lns, fs=12.8, lh=18, fill=INK_SOFT))
        if i < 2:
            parts.append(pill(791, vy + 124, "OU", INK, "#FFFDF8", fs=12, w=42, h=22))

    # Outcome box bottom-right
    parts.append(box(622, 520, 338, 102, fill=GREEN, stroke=INK, sw=1.4, rx=10))
    parts.append(txt(791, 550, "Statut Chef d'exploitation MSA ✓", fs=16, fill="#FFFDF8", weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(
        791, 578,
        ["Maladie · Retraite · Accidents du travail", "Accès aides agricoles (DJA, PAC, subventions)"],
        fs=13, lh=20, fill=GREEN_LT, anchor="middle",
    ))

    parts.append(
        takeaway_bar(
            656,
            "Vérifier localement :",
            "consulter l'arrêté préfectoral SMA de votre département (Chambre d'Agriculture / MSA).",
            "Surface Minimale d'Assujettissement",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_micro_ba() -> str:
    parts = []
    # Top threshold bar: 3-year average < 120 000 € HT
    parts.append(box(18, 18, 964, 128, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(42, 52, "Plafond d'accès : moyenne des recettes HT sur 3 ans ≤ 120 000 €", fs=20, fill=SLATE, weight="700", serif=True))

    # Progress meter 0 -> 120k €
    parts.append(f'<rect x="42" y="74" width="664" height="36" rx="8" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(txt(374, 98, "Éligible au régime simplifié Micro-BA  (0 → 120 000 € HT / an en moyenne sur 3 ans)", fs=14.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(f'<rect x="712" y="74" width="246" height="36" rx="8" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.8"/>')
    parts.append(txt(835, 98, "> 120 000 € → Régime Réel", fs=14, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(42, 132, "Le lissage sur 3 années consécutives (N, N−1, N−2) amortit les aléas climatiques (gel, grêle, sécheresse).", fs=13.5, fill=INK_SOFT))

    # Center star visual: Proportional 87% / 13% Abatement Bar!
    parts.append(box(18, 162, 964, 246, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 198, "Calcul forfaitaire du bénéfice imposable : exemple sur 40 000 € de recettes HT", fs=19, fill=INK, weight="700", serif=True))

    # Full 100% proportional bar (width = 916 px: 87% = 797 px, 13% = 119 px)
    bx0, bw_tot = 42, 916
    w87 = round(bw_tot * 0.87)  # 797
    w13 = bw_tot - w87          # 119
    parts.append(f'<rect x="{bx0}" y="226" width="{w87}" height="96" rx="10" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(f'<rect x="{bx0 + w87 + 4}" y="226" width="{w13 - 4}" height="96" rx="10" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2.4"/>')

    parts.append(txt(bx0 + w87 / 2, 268, "87 %  ABATTEMENT FORFAITAIRE AUTOMATIQUE", fs=22, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(bx0 + w87 / 2, 298, "34 800 € réputés correspondre aux charges — NON IMPOSÉS", fs=15, fill=INK, weight="600", anchor="middle"))

    parts.append(txt(bx0 + w87 + w13 / 2 + 2, 266, "13 %", fs=24, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(bx0 + w87 + w13 / 2 + 2, 292, "5 200 €", fs=14, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(bx0 + w87 + w13 / 2 + 2, 310, "Imposable", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))

    parts.append(dim_h(bx0, bx0 + bw_tot, 344, "100 % des recettes encaissées (moyenne triennale : 40 000 €)", INK_SOFT, fs=13.5, above=False))
    parts.append(txt(500, 392, "Base d'imposition (IR) et d'assiette MSA = 13 % seulement des recettes (mini 305 € d'abattement).", fs=14.2, fill=INK, weight="600", anchor="middle"))

    # Bottom split: Advantages vs When to choose Régime Réel
    parts.append(box(18, 424, 474, 218, fill=GREEN_LT, stroke=GREEN, sw=1.6))
    parts.append(txt(42, 456, "✓ Atouts pour une micro-ferme sobre", fs=17.5, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        42, 488,
        [
            "• Comptabilité ultra-simple : un simple livre",
            "  journal des recettes + factures conservées.",
            "• Pas besoin d'expert-comptable coûteux.",
            "• Très avantageux en maraîchage manuel peu",
            "  mécanisé où les charges réelles < 87 % !",
        ],
        fs=14.2, lh=24, fill=INK,
    ))

    parts.append(box(508, 424, 474, 218, fill=TERRA_LT, stroke=TERRA, sw=1.6))
    parts.append(txt(532, 456, "⚠ Limites (quand préférer le Régime Réel)", fs=17.5, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        532, 488,
        [
            "• Aucune déduction des charges réelles ni",
            "  des amortissements (tracteur, serres, labo).",
            "• Impossible de constater un déficit fiscal",
            "  les premières années d'investissement lourd.",
            "• Pas de récupération de TVA (sauf option TVA).",
        ],
        fs=14.2, lh=24, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Repère fiscal :",
            "si vos charges réelles dépassent 87 % (gros investissements initiaux), le Régime Réel devient plus intéressant.",
            "Micro-Bénéfice Agricole",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_marche_en_avant_haccp() -> str:
    parts = []
    # Top Floorplan: One-way Clean/Dirty Non-Crossing Lab Flow
    parts.append(box(18, 18, 964, 420, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Plan de laboratoire alimentaire : marche en avant sans croisement", fs=20, fill=INK, weight="700", serif=True))
    parts.append(pill(834, 44, "Dans l'espace OU dans le temps", SLATE, SLATE_LT, fs=13, w=232, h=26))

    # 3 distinct zones left -> center -> right
    # Zone 1: Dirty / Receiving
    parts.append(box(38, 80, 254, 266, fill=UMBER_LT, stroke=UMBER, sw=2.0, rx=10))
    parts.append(pill(165, 108, "1 · ZONE SALE", UMBER, "#FFFDF8", fs=14.5, w=156, h=28))
    parts.append(lines_txt(
        165, 146,
        ["Réception légumes terreux", "Épluchage & lavage grossier", "Évacuation cartons / terre"],
        fs=13.5, lh=22, fill=INK, anchor="middle",
    ))
    # Waste exit DOWN (never back through clean zone!)
    parts.append(box(66, 260, 198, 66, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=8))
    parts.append(txt(165, 286, "Sortie déchets & boues", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(165, 308, "(circuit séparé ↓)", fs=12.5, fill=INK_SOFT, anchor="middle"))

    # Zone 2: Clean Processing
    parts.append(box(348, 80, 300, 266, fill=GREEN_LT, stroke=GREEN, sw=2.0, rx=10))
    parts.append(pill(498, 108, "2 · ZONE PROPRE", GREEN, "#FFFDF8", fs=14.5, w=170, h=28))
    parts.append(lines_txt(
        498, 146,
        ["Parage, découpe & pesée", "Cuisson, pasteurisation", "ou lactofermentation"],
        fs=13.8, lh=22, fill=INK, anchor="middle",
    ))
    parts.append(box(376, 260, 244, 66, fill="#FFFDF8", stroke=GREEN, sw=1.4, rx=8))
    parts.append(txt(498, 286, "Surfaces lavables (inox / carrelage)", fs=13, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(498, 308, "Lave-mains commande non manuelle", fs=12.5, fill=INK_SOFT, anchor="middle"))

    # Zone 3: Packaging & Cold Storage
    parts.append(box(704, 80, 256, 266, fill=SLATE_LT, stroke=SLATE, sw=2.0, rx=10))
    parts.append(pill(832, 108, "3 · PRODUITS FINIS", SLATE, "#FFFDF8", fs=14.5, w=186, h=28))
    parts.append(lines_txt(
        832, 146,
        ["Mise en bocaux étiquetés", "Refroidissement rapide", "Chambre froide & expédition"],
        fs=13.5, lh=22, fill=INK, anchor="middle",
    ))
    parts.append(box(732, 260, 200, 66, fill="#FFFDF8", stroke=SLATE, sw=1.4, rx=8))
    parts.append(txt(832, 286, "Lots · DLC / DDM", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(832, 308, "Traçabilité amont / aval ✓", fs=12.5, fill=INK_SOFT, anchor="middle"))

    # Bold one-way green arrows between zones
    parts.append(arrow(294, 198, 344, 198, GREEN, "green", sw=5))
    parts.append(arrow(650, 198, 700, 198, SLATE, "slate", sw=5))

    # Crossed-out forbidden backward arrow!
    parts.append(f'<path d="M 790,368 C 600,418 360,418 190,368" fill="none" stroke="{TERRA}" stroke-width="3.2" stroke-dasharray="7 4" marker-end="url(#arr-terra)"/>')
    parts.append(pill(498, 396, "✗  ZÉRO RETOUR EN ARRIÈRE / ZÉRO CROISEMENT SALE ↔ PROPRE", TERRA, TERRA_LT, fs=13.5, w=478, h=28))

    # Bottom panel: The 4 HACCP Critical Control Points (CCP)
    parts.append(box(18, 454, 964, 188, fill=CARD, stroke=OCHRE, sw=1.6))
    parts.append(txt(42, 486, "Méthode HACCP : identifier et enregistrer les Points Critiques de Contrôle (CCP)", fs=18.5, fill=OCHRE, weight="700", serif=True))

    ccps = [
        ("CCP 1 · Hygiène", "Plan nettoyage-désinfection, eau potable, mains & tenues.", GREEN, GREEN_LT),
        ("CCP 2 · Température", "Chaîne du froid (0–4 °C) et barèmes de stérilisation (> 100 °C).", TERRA, TERRA_LT),
        ("CCP 3 · pH & Aw", "Acidité < 4,5 (conserves/lacto) ou Aw < 0,90 contre botulisme.", OCHRE, OCHRE_LT),
        ("CCP 4 · Traçabilité", "Fiche de lot, dates, températures relevées chaque fabrication.", SLATE, SLATE_LT),
    ]
    for i, (ct, cd, col, bg) in enumerate(ccps):
        cx = 40 + i * 234
        parts.append(box(cx, 504, 218, 120, fill=bg, stroke=col, sw=1.6, rx=9))
        parts.append(txt(cx + 109, 532, ct, fs=15, fill=col, weight="700", anchor="middle", serif=True))
        words, lns, cur = cd.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 26:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(cx + 109, 558, lns, fs=12.8, lh=18.5, fill=INK, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Petit atelier rural :",
            "la marche en avant « dans le temps » est admise (nettoyage complet entre épluchage sale et découpe propre).",
            "Plan de Maîtrise Sanitaire",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_agriculture_biologique_ab() -> str:
    parts = []
    # Top 2-column contrast: Strictly Banned vs Living Soil Pillars
    parts.append(box(18, 18, 468, 466, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(252, 50, "✗  STRICTEMENT INTERDIT EN BIO (UE)", TERRA, TERRA_LT, fs=14.5, w=346, h=30))

    banned = [
        ("Engrais chimiques de synthèse", "Ammonitrate, urée de synthèse, superphosphates solubles."),
        ("Herbicides de synthèse", "Glyphosate, désherbants persistants (aminopyralide…)."),
        ("Pesticides de synthèse", "Néonicotinoïdes, fongicides systémiques chimiques."),
        ("OGM & graines traitées", "Organismes génétiquement modifiés, semences enrobées."),
    ]
    for i, (bt, bd) in enumerate(banned):
        by = 86 + i * 94
        parts.append(box(40, by, 424, 80, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=9))
        parts.append(f'<circle cx="66" cy="{by+40}" r="14" fill="{TERRA}"/>')
        parts.append(txt(66, by + 45, "✗", fs=15, fill="#fff", weight="700", anchor="middle"))
        parts.append(txt(92, by + 32, bt, fs=15.5, fill=TERRA, weight="700"))
        parts.append(txt(92, by + 56, bd, fs=12.4, fill=INK_SOFT))

    # Right: 4 Living Soil Pillars
    parts.append(box(514, 18, 468, 466, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(748, 50, "✓  PILIERS DU CAHIER DES CHARGES AB", GREEN, GREEN_LT, fs=14.5, w=346, h=30))

    pillars = [
        ("Fertilité par le sol vivant", "Compost, fumiers compostés, engrais verts & paillage."),
        ("Rotations & biodiversité", "Alternance des familles, haies & fleurs à auxiliaires."),
        ("Semences biologiques", "Variétés adaptées au terroir, sans traitement chimique."),
        ("Prévention & biocontrôle", "Filets, éliciteurs, Btk, auxiliaires ; cuivre plafonné."),
    ]
    for i, (pt, pd) in enumerate(pillars):
        py = 86 + i * 94
        parts.append(box(536, py, 424, 80, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=9))
        parts.append(f'<circle cx="562" cy="{py+40}" r="14" fill="{GREEN}"/>')
        parts.append(txt(562, py + 45, "✓", fs=15, fill="#fff", weight="700", anchor="middle"))
        parts.append(txt(588, py + 32, pt, fs=15.5, fill=GREEN, weight="700"))
        parts.append(txt(588, py + 56, pd, fs=12.4, fill=INK_SOFT))

    # Bottom official certification timeline + Euroleaf emblem
    parts.append(box(18, 500, 964, 142, fill=CARD, stroke=GREEN, sw=1.6))
    parts.append(txt(42, 530, "Parcours de certification officielle (Règlement européen UE 2018/848) :", fs=15.5, fill=GREEN, weight="700"))

    cert = [
        (42, 224, "1. Conversion (2 à 3 ans)", "2 ans maraîchage · 3 ans verger", OCHRE, OCHRE_LT),
        (304, 240, "2. Contrôle annuel (+ inopinés)", "Organisme agréé (Ecocert, Certipaq…)", SLATE, SLATE_LT),
        (582, 244, "3. Certificat & Logos", "Eurofeuille UE obligatoire + AB France", GREEN, GREEN_LT),
    ]
    for cx, cw, t1, t2, col, bg in cert:
        parts.append(box(cx, 548, cw, 76, fill=bg, stroke=col, sw=1.6, rx=9))
        parts.append(txt(cx + cw / 2, 578, t1, fs=14.5, fill=col, weight="700", anchor="middle"))
        parts.append(txt(cx + cw / 2, 604, t2, fs=12.8, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(268, 586, 300, 586, INK_SOFT, "soft", sw=3))
    parts.append(arrow(546, 586, 578, 586, INK_SOFT, "soft", sw=3))

    # Stylized AB + Leaf emblem right
    parts.append(box(854, 544, 108, 82, fill=GREEN, stroke=INK, sw=1.6, rx=10))
    parts.append(txt(908, 582, "AB", fs=28, fill="#FFFDF8", weight="700", anchor="middle", serif=True))
    parts.append(txt(908, 608, "BIO · UE", fs=12.5, fill=GREEN_LT, weight="700", anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Usage du mot « bio » :",
            "légalement protégé en vente commerciale — impossible sans certification officielle (même sans intrants).",
            "Contrôle indépendant",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_adivalor_spanc() -> str:
    parts = []
    # Left panel: ADIVALOR (Agricultural Plastics Recycling Circuit)
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(255, 50, "ADIVALOR · PLASTIQUES AGRICOLES", GREEN, GREEN_LT, fs=14.5, w=340, h=30))
    parts.append(txt(255, 86, "Filière française de collecte & recyclage agricole", fs=14, fill=INK_SOFT, anchor="middle"))

    # 3-step vertical recycling flow
    ad_steps = [
        ("1. Préparation à la ferme", "Bâches d'ensilage, films serre, paillage PE, filets, bidons vides : secoués, propres, secs et pliés.", OCHRE, OCHRE_LT),
        ("2. Collecte en point agréé", "Dépôt lors des collectes saisonnières (coopératives, négoces agricoles) — gratuit ou cofinancé.", SLATE, SLATE_LT),
        ("3. Recyclage matière", "Broyage, lavage et régénération en nouveaux films, gaines, piquets ou mobilier — zéro brûlage !", GREEN, GREEN_LT),
    ]
    for i, (t1, t2, col, bg) in enumerate(ad_steps):
        sy = 112 + i * 158
        parts.append(box(44, sy, 422, 128, fill=bg, stroke=col, sw=1.7, rx=10))
        parts.append(txt(64, sy + 32, t1, fs=16.5, fill=col, weight="700", serif=True))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 46:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(64, sy + 60, lns, fs=13.8, lh=21, fill=INK))
        if i < 2:
            parts.append(arrow(255, sy + 130, 255, sy + 154, col, "green" if col == GREEN else "soft", sw=3))

    parts.append(box(44, 578, 422, 46, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=8))
    parts.append(txt(255, 606, "✗ Brûler ou enfouir des plastiques agricoles est illégal !", fs=13.8, fill=TERRA, weight="700", anchor="middle"))

    # Right panel: SPANC (Domestic Non-Collective Wastewater vs Vegetable Wash Water!)
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(pill(745, 50, "SPANC · ASSAINISSEMENT HABITAT", SLATE, SLATE_LT, fs=14.5, w=340, h=30))
    parts.append(txt(745, 86, "Service Public d'Assainissement Non Collectif", fs=14, fill=INK_SOFT, anchor="middle"))

    # Circuit A: House domestic wastewater (SPANC controlled)
    parts.append(box(534, 112, 422, 232, fill=SLATE_LT, stroke=SLATE, sw=1.8, rx=10))
    parts.append(txt(745, 142, "Eaux usées DOMESTIQUES (maison)", fs=16.5, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(745, 166, "WC, douche, vaisselle, lave-linge", fs=13.5, fill=INK_SOFT, anchor="middle"))
    parts.append(box(556, 184, 152, 64, fill="#FFFDF8", stroke=SLATE, sw=1.4, rx=8))
    parts.append(txt(632, 212, "Maison rurale", fs=14, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(632, 232, "hors tout-à-l'égout", fs=12, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(710, 216, 756, 216, SLATE, "slate", sw=3.2))
    parts.append(box(762, 184, 174, 64, fill="#FFFDF8", stroke=SLATE, sw=1.6, rx=8))
    parts.append(txt(849, 210, "Fosse / Phytoépuration", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(849, 230, "agréée par le SPANC", fs=12.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(745, 282, "Contrôle conception + réalisation + suivi périodique", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(745, 304, "(obligatoire avant travaux et lors d'une vente)", fs=13, fill=INK_SOFT, anchor="middle"))

    # Distinct visual separator: NOT the same circuit!
    parts.append(pill(745, 368, "≠  CIRCUIT SÉPARÉ  ≠", OCHRE, OCHRE_LT, fs=13.5, w=208, h=28))

    # Circuit B: Clear Vegetable Washing Water (NOT SPANC!)
    parts.append(box(534, 396, 422, 228, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=10))
    parts.append(txt(745, 428, "Eau claire de LAVAGE DES LÉGUMES", fs=16.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(745, 452, "Eau froide + terre uniquement (sans détergent !)", fs=13.5, fill=INK_SOFT, anchor="middle"))
    parts.append(box(556, 472, 148, 64, fill="#FFFDF8", stroke=GREEN, sw=1.4, rx=8))
    parts.append(txt(630, 500, "Station lavage", fs=14, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(630, 520, "carottes, poireaux", fs=12, fill=INK_SOFT, anchor="middle"))
    parts.append(arrow(706, 504, 756, 504, GREEN, "green", sw=3.2))
    parts.append(box(762, 472, 174, 64, fill="#FFFDF8", stroke=GREEN, sw=1.6, rx=8))
    parts.append(txt(849, 498, "Bac décantation terre", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(849, 518, "→ arrosage / jardin ✓", fs=12.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(745, 570, "Ne JAMAIS envoyer dans la fosse domestique", fs=13.8, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(745, 594, "(la terre colmaterait rapidement le filtre !)", fs=13, fill=INK_SOFT, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Deux réflexes environnementaux :",
            "recycler ses films via ADIVALOR et séparer eau domestique (SPANC) / eau terreuse de lavage.",
            "Conformité ferme",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_cuma() -> str:
    parts = []
    # Left panel: Cooperative Hub-and-Spoke Sharing Network
    parts.append(box(18, 18, 560, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(298, 52, "Mutualisation locale de matériel entre fermes", fs=20, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(298, 76, "Une machine chère et ponctuelle sert 6 fermes au lieu de dormir 360 j/an.", fs=13.8, fill=INK_SOFT, anchor="middle"))

    # Hub center (298, 344)
    cx, cy = 298.0, 344.0
    # 6 surrounding farm nodes
    farms = [
        (0, "Ferme A", "Maraîchage"),
        (60, "Ferme B", "Verger"),
        (120, "Ferme C", "Élevage"),
        (180, "Ferme D", "PPAM"),
        (240, "Ferme E", "Céréales"),
        (300, "Ferme F", "Polyculture"),
    ]
    for deg, fname, ftype in farms:
        rad = math.radians(deg - 90)
        fx = cx + 188 * math.cos(rad)
        fy = cy + 178 * math.sin(rad)
        parts.append(f'<line x1="{cx:.1f}" y1="{cy:.1f}" x2="{fx:.1f}" y2="{fy:.1f}" stroke="{GREEN}" stroke-width="2.4" stroke-dasharray="5 4"/>')
        parts.append(box(fx - 56, fy - 30, 112, 60, fill=CREAM, stroke=INK_SOFT, sw=1.6, rx=10))
        parts.append(txt(fx, fy - 4, fname, fs=14, fill=INK, weight="700", anchor="middle"))
        parts.append(txt(fx, fy + 16, ftype, fs=12, fill=INK_SOFT, anchor="middle"))

    # Central CUMA hub circle
    parts.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="92" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="3"/>')
    parts.append(txt(cx, cy - 34, "CUMA", fs=28, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(
        cx, cy - 6,
        ["Broyeur BRF", "Décompacteur", "Arracheuse", "Remorque · Semoir"],
        fs=13, lh=19, fill=INK, weight="600", anchor="middle",
    ))

    parts.append(pill(298, 606, "Coopérative agricole (statut loi 1947 · ≥ 4 agriculteurs)", GREEN, GREEN_LT, fs=13, w=416, h=28))

    # Right panel: Investment & Cost Comparison Chart
    parts.append(box(596, 18, 386, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(txt(789, 52, "Coût d'un broyeur à 15 000 €", fs=20, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(789, 76, "Achat seul vs partage en CUMA (6 fermes)", fs=13.8, fill=INK_SOFT, anchor="middle"))

    # Bar 1: Solo purchase
    parts.append(txt(624, 128, "Achat individuel (utilisé 5 j/an)", fs=14.5, fill=TERRA, weight="700"))
    parts.append(f'<rect x="624" y="142" width="330" height="44" rx="7" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2"/>')
    parts.append(txt(789, 170, "15 000 € + entretien 100 % seul", fs=15, fill=TERRA, weight="700", anchor="middle"))

    # Bar 2: CUMA share
    parts.append(txt(624, 224, "Partage en CUMA (à 6 fermes)", fs=14.5, fill=GREEN, weight="700"))
    parts.append(f'<rect x="624" y="238" width="66" height="44" rx="7" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.2"/>')
    parts.append(txt(702, 265, "~2 500 € de parts + forfait/heure !", fs=14.5, fill=GREEN, weight="700"))

    # 4 concrete advantages
    parts.append(box(620, 316, 338, 304, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=10))
    parts.append(txt(640, 348, "Bénéfices pour une micro-ferme :", fs=16.5, fill=OCHRE, weight="700", serif=True))
    parts.append(lines_txt(
        640, 380,
        [
            "✓ Divise l'endettement par 4 à 10",
            "  dès l'installation.",
            "",
            "✓ Accès à du matériel pro robuste",
            "  (broyeur de branches, tarière,",
            "  décompacteur, planteuse, remorque).",
            "",
            "✓ Entretien, assurance et hangar",
            "  souvent mutualisés.",
            "",
            "✓ Entraide & échanges techniques",
            "  entre voisins paysans.",
        ],
        fs=13.8, lh=20.5, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Bonne stratégie :",
            "acheter en propre ses outils quotidiens manuels, partager en CUMA tout matériel ponctuel lourd !",
            "Coopérative Utilisation Matériel",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_marge_horaire() -> str:
    parts = []
    # Top formula & 5 stacked time components
    parts.append(box(18, 18, 964, 158, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 54, "Marge horaire (€/h)  =", fs=26, fill=GREEN, weight="700", serif=True))
    parts.append(txt(478, 42, "Recettes de la culture  −  Coûts directs (graines, terreau, paillis)", fs=15.5, fill=INK, weight="700", anchor="middle"))
    parts.append(f'<line x1="298" y1="53" x2="660" y2="53" stroke="{INK}" stroke-width="2.2"/>')
    parts.append(txt(478, 74, "TOTAL des heures réellement travaillées", fs=15.5, fill=TERRA, weight="700", anchor="middle"))

    # Stacked 5 time segments bar
    segs = [
        ("Implantation", 140, SLATE, SLATE_LT),
        ("Soins & désherbage", 180, OCHRE, OCHRE_LT),
        ("Récolte (souvent le + long !)", 260, TERRA, TERRA_LT),
        ("Lavage & tri", 150, GREEN_MID, GREEN_LT),
        ("Vente", 180, GREEN, GREEN_LT),
    ]
    sx = 42
    for lbl, sw, col, bg in segs:
        parts.append(f'<rect x="{sx}" y="102" width="{sw}" height="34" rx="5" fill="{bg}" stroke="{col}" stroke-width="1.6"/>')
        parts.append(txt(sx + sw / 2, 124, lbl, fs=12.5, fill=col, weight="700", anchor="middle"))
        sx += sw + 4
    parts.append(txt(500, 158, "En maraîchage manuel, la limite n'est pas la surface au m², mais VOS HEURES de travail !", fs=14, fill=INK_SOFT, weight="600", anchor="middle"))

    # Main comparative bar chart: Hourly margin across classic crops
    parts.append(box(18, 192, 964, 450, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 226, "Comparatif indicatif de marge horaire en maraîchage bio diversifié", fs=19.5, fill=INK, weight="700", serif=True))
    parts.append(txt(956, 226, "Ordres de grandeur (€ / heure)", fs=13.5, fill=INK_SOFT, weight="600", anchor="end"))

    crops = [
        ("Mesclun · jeunes pousses · épinards", "30 – 45 €/h", 40, GREEN, GREEN_LT, "Récolte rapide, forte valeur, rotations courtes"),
        ("Radis · navets botte · courgettes", "22 – 35 €/h", 30, GREEN_MID, GREEN_LT, "Peu de travail d'entretien, récolte fluide"),
        ("Tomates · concombres sous abri", "18 – 28 €/h", 24, OCHRE, OCHRE_LT, "Fort CA/m², mais taille & palissage exigeants"),
        ("Carottes · poireaux · oignons", "15 – 22 €/h", 19, SLATE, SLATE_LT, "Indispensables en panier, désherbage & lavage clés"),
        ("Haricots verts · petits pois (manuels)", "8 – 14 €/h", 11, TERRA, TERRA_LT, "Très chronophages à cueillir → culture d'appel limitée"),
    ]
    x0 = 338.0
    for v in [10, 20, 30, 40]:
        gx = x0 + (v / 46.0) * 445.0
        parts.append(f'<line x1="{gx:.1f}" y1="248" x2="{gx:.1f}" y2="594" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(gx, 616, f"{v} €/h", fs=12.5, fill=INK_MUTE, weight="600", anchor="middle"))

    # Viable target line (~20 €/h gross margin)
    gx20 = x0 + (20.0 / 46.0) * 445.0
    parts.append(f'<line x1="{gx20:.1f}" y1="248" x2="{gx20:.1f}" y2="594" stroke="{GREEN}" stroke-width="2" stroke-dasharray="6 4"/>')
    parts.append(pill(gx20, 256, "Repère viabilité ≥ 20 €/h", GREEN, GREEN_LT, fs=12, w=156, h=22))

    for i, (name, val_s, v, col, bg, note) in enumerate(crops):
        ry = 280 + i * 64
        bw = (v / 46.0) * 445.0
        parts.append(txt(42, ry + 18, name, fs=14.8, fill=INK, weight="700"))
        parts.append(txt(42, ry + 38, note, fs=12.4, fill=INK_SOFT))
        parts.append(f'<rect x="{x0:.1f}" y="{ry+8}" width="{bw:.1f}" height="28" rx="6" fill="{bg}" stroke="{col}" stroke-width="2"/>')
        parts.append(txt(x0 + bw + 12, ry + 28, val_s, fs=15.5, fill=col, weight="700"))

    parts.append(
        takeaway_bar(
            656,
            "Indicateur n° 1 :",
            "chronométrer ses temps par culture 1 saison révèle souvent où gagner 30 % de revenu sans agrandir !",
            "Économie micro-ferme",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_sigles_microferme() -> str:
    parts = []
    # Landscape Journey Roadmap across 6 key installation acronyms
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Parcours d'installation en micro-ferme : les 6 sigles essentiels", fs=20.5, fill=INK, weight="700", serif=True))

    # Winding path connecting nodes 1 -> 2 -> 3 (top row) -> down -> 4 -> 5 -> 6 (bottom row, right to left or left to right!)
    # Clean S-curve connecting 1->2->3 then 3->4->5->6!
    parts.append(
        f'<path d="M 180,210 L 820,210 Q 930,210 930,320 Q 930,440 820,440 L 180,440" '
        f'fill="none" stroke="{LINE}" stroke-width="10" stroke-linecap="round"/>'
    )
    parts.append(
        f'<path d="M 180,210 L 820,210 Q 930,210 930,320 Q 930,440 820,440 L 180,440" '
        f'fill="none" stroke="{GREEN}" stroke-width="2.6" stroke-dasharray="8 6"/>'
    )

    nodes = [
        # Top row (left -> right): 1, 2, 3
        (46, 94, "1", "BPREA", "Diplôme agricole", "Brevet Pro Responsable d'Entreprise Agricole : ouvre la capacité pro & les aides.", SLATE, SLATE_LT),
        (364, 94, "2", "RENETA", "Tester sans risque", "Réseau National des Espaces-Tests Agricoles : couveuse 1–3 ans avec terre et outils.", GREEN, GREEN_LT),
        (682, 94, "3", "DJA", "Aide au démarrage", "Dotation Jeunes Agriculteurs (< 40 ans + BPREA + plan d'entreprise viable).", OCHRE, OCHRE_LT),
        # Bottom row (right -> left following S-path): 4, 5, 6
        (682, 368, "4", "MSA", "Protection sociale", "Mutualité Sociale Agricole : sécurité sociale, retraite et cotisations agricoles.", UMBER, UMBER_LT),
        (364, 368, "5", "UTH", "Force de travail", "Unité de Travail Humain = 1 travailleur temps plein sur l'année (~1 600 h).", SLATE, SLATE_LT),
        (46, 368, "6", "AMAP", "Vente engagée", "Association pour le Maintien d'une Agriculture Paysanne : paniers prépayés direct ferme.", GREEN, GREEN_LT),
    ]
    for nx, ny, num, code, sub, desc, col, bg in nodes:
        parts.append(box(nx, ny, 272, 232, fill="#FFFDF8", stroke=col, sw=2.0, rx=12))
        parts.append(box(nx + 14, ny + 14, 244, 56, fill=bg, stroke=col, sw=1.4, rx=8))
        # Number badge
        parts.append(f'<circle cx="{nx+40}" cy="{ny+42}" r="16" fill="{col}"/>')
        parts.append(txt(nx + 40, ny + 48, num, fs=16, fill="#fff", weight="700", anchor="middle"))
        parts.append(txt(nx + 68, ny + 49, code, fs=24, fill=col, weight="700", serif=True))
        parts.append(txt(nx + 136, ny + 98, sub, fs=15, fill=INK, weight="700", anchor="middle"))
        # wrap desc cleanly
        words, lns, cur = desc.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 30:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(nx + 136, ny + 126, lns, fs=13.5, lh=20.5, fill=INK_SOFT, anchor="middle"))

    # Directional arrows along the S-path
    parts.append(arrow(320, 210, 360, 210, GREEN, "green", sw=3.6))
    parts.append(arrow(638, 210, 678, 210, GREEN, "green", sw=3.6))
    parts.append(arrow(818, 330, 818, 364, GREEN, "green", sw=3.6))
    parts.append(arrow(678, 484, 640, 484, GREEN, "green", sw=3.6))
    parts.append(arrow(360, 484, 322, 484, GREEN, "green", sw=3.6))

    parts.append(
        takeaway_bar(
            656,
            "Porte d'entrée gratuite :",
            "le Point Accueil Installation (PAI) ou les associations ADEAR accompagnent gratuitement chaque étape.",
            "Installation agricole France",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_inrae() -> str:
    parts = []
    # Top genealogy banner: INRA + Irstea -> 2020 INRAE
    parts.append(box(18, 18, 964, 152, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(500, 48, "Genèse du 1ᵉʳ organisme public français de recherche agronomique", fs=18.5, fill=INK, weight="700", anchor="middle", serif=True))

    parts.append(box(64, 68, 218, 78, fill=GREEN_LT, stroke=GREEN, sw=1.6, rx=10))
    parts.append(txt(173, 100, "INRA (1946)", fs=19, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(173, 126, "Agronomie & alimentation", fs=13, fill=INK_SOFT, anchor="middle"))

    parts.append(txt(306, 114, "+", fs=28, fill=INK_SOFT, weight="700", anchor="middle"))

    parts.append(box(330, 68, 218, 78, fill=SLATE_LT, stroke=SLATE, sw=1.6, rx=10))
    parts.append(txt(439, 100, "Irstea (1981)", fs=19, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(439, 126, "Eau, territoires & risques", fs=13, fill=INK_SOFT, anchor="middle"))

    parts.append(arrow(556, 107, 622, 107, GREEN, "green", sw=4))
    parts.append(txt(589, 94, "2020", fs=14, fill=GREEN, weight="700", anchor="middle"))

    parts.append(box(630, 62, 312, 90, fill=GREEN, stroke=INK, sw=1.8, rx=12))
    parts.append(txt(786, 100, "INRAE", fs=30, fill="#FFFDF8", weight="700", anchor="middle", serif=True))
    parts.append(txt(786, 126, "Agriculture · Alimentation · Environnement", fs=13.2, fill=GREEN_LT, weight="600", anchor="middle"))

    # Center: 4 scientific pillars arranged around central compass hub
    parts.append(box(18, 186, 964, 344, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(500, 220, "4 grands domaines de recherche utiles au jardin & à la ferme", fs=18.5, fill=INK, weight="700", anchor="middle", serif=True))

    pillars = [
        (46, 244, "1. Vie des sols & carbone", "Microbiologie, mycorhizes, stockage du carbone organique, fertilité durable.", UMBER, UMBER_LT),
        (514, 244, "2. Agroécologie & biodiversité", "Auxiliaires, paysages diversifiés, biocontrôle, sortie des pesticides.", GREEN, GREEN_LT),
        (46, 384, "3. Variétés & génétique", "Résistance aux maladies, sélection participative, adaptation sécheresse.", OCHRE, OCHRE_LT),
        (514, 384, "4. Climat, eau & santé", "Ressource en eau, stress thermique, nutrition & systèmes alimentaires.", SLATE, SLATE_LT),
    ]
    for px, py, pt, pd, col, bg in pillars:
        parts.append(box(px, py, 440, 122, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(px + 22, py + 34, pt, fs=17.5, fill=col, weight="700", serif=True))
        words, lns, cur = pd.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 48:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(px + 22, py + 64, lns, fs=14, lh=22, fill=INK))

    # Bottom R&D knowledge transfer chain: INRAE -> ITAB -> GRAB -> Maraîcher
    parts.append(box(18, 546, 964, 96, fill=CREAM, stroke=LINE, sw=1.4))
    chain = [
        (42, 206, "INRAE", "Recherche fondamentale", GREEN, "#FFFDF8"),
        (286, 206, "ITAB", "Coordination nationale bio", SLATE, "#FFFDF8"),
        (530, 206, "GRAB / Stations", "Essais terrain & parcelles", OCHRE, "#FFFDF8"),
        (774, 186, "Maraîchers", "Pratiques éprouvées ✓", GREEN, GREEN_LT),
    ]
    for cx, cw, t1, t2, col, bg in chain:
        parts.append(box(cx, 562, cw, 64, fill=bg, stroke=col, sw=1.6, rx=8))
        parts.append(txt(cx + cw / 2, 588, t1, fs=15.5, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(txt(cx + cw / 2, 610, t2, fs=12.5, fill=INK_SOFT, anchor="middle"))
    for ax1, ax2 in [(250, 282), (494, 526), (738, 770)]:
        parts.append(arrow(ax1, 594, ax2, 594, INK_SOFT, "soft", sw=2.8))

    parts.append(
        takeaway_bar(
            656,
            "Ressource ouverte :",
            "l'INRAE publie en libre accès ses fiches Ephytia (maladies/ravageurs) et rapports agroécologiques.",
            "Recherche publique",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_itab() -> str:
    parts = []
    # Top Bridge Diagram: Recherche <-> ITAB <-> Agriculteurs bio
    parts.append(box(18, 18, 964, 174, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(500, 50, "ITAB : le pont national entre science et terrain en agriculture biologique", fs=19.5, fill=GREEN, weight="700", anchor="middle", serif=True))

    parts.append(box(44, 74, 214, 92, fill=SLATE_LT, stroke=SLATE, sw=1.6, rx=10))
    parts.append(txt(151, 112, "Recherche publique", fs=15.5, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(151, 138, "(INRAE, universités)", fs=13, fill=INK_SOFT, anchor="middle"))

    parts.append(arrow(264, 120, 344, 120, GREEN, "green", sw=3.6, both=True))

    parts.append(box(352, 68, 296, 104, fill=GREEN, stroke=INK, sw=1.8, rx=12))
    parts.append(txt(500, 106, "ITAB", fs=28, fill="#FFFDF8", weight="700", anchor="middle", serif=True))
    parts.append(txt(500, 134, "Institut Technique de l'AB", fs=14, fill=GREEN_LT, weight="700", anchor="middle"))
    parts.append(txt(500, 154, "Coordination nationale & essais", fs=12.5, fill=GREEN_LT, anchor="middle"))

    parts.append(arrow(656, 120, 736, 120, GREEN, "green", sw=3.6, both=True))

    parts.append(box(744, 74, 214, 92, fill=OCHRE_LT, stroke=OCHRE, sw=1.6, rx=10))
    parts.append(txt(851, 112, "Fermes & réseaux bio", fs=15.5, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(851, 138, "(stations, conseillers)", fs=13, fill=INK_SOFT, anchor="middle"))

    # Center: 4 flagship technical domains (2x2 visual cards with crisp emblems)
    themes = [
        ("Fertilisation organique", "Minéralisation des composts, engrais verts, bilans azote & C/N en sols vivants.", UMBER, UMBER_LT),
        ("Semences paysannes & variétés", "Essais variétaux bio, populations adaptées au climat et résistances naturelles.", OCHRE, OCHRE_LT),
        ("Biocontrôle & PNPP", "Évaluation scientifique des préparations naturelles (prêle, ortie, argiles, Btk).", GREEN, GREEN_LT),
        ("Guides pratiques de référence", "Cahiers techniques maraîchage, arboriculture, élevage & transformation bio.", SLATE, SLATE_LT),
    ]
    for i, (tt, td, col, bg) in enumerate(themes):
        ci, ri = i % 2, i // 2
        tx0 = 18 + ci * 490
        ty0 = 212 + ri * 218
        parts.append(box(tx0, ty0, 474, 200, fill=CARD, stroke=col, sw=1.8, rx=12))
        parts.append(box(tx0 + 18, ty0 + 18, 438, 44, fill=bg, stroke=col, sw=1.4, rx=8))
        parts.append(txt(tx0 + 36, ty0 + 47, tt, fs=18, fill=col, weight="700", serif=True))
        words, lns, cur = td.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 46:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(tx0 + 26, ty0 + 96, lns, fs=14.8, lh=24, fill=INK))
        # Subtle corner number badge
        parts.append(pill(tx0 + 422, ty0 + 172, f"Axe {i+1}", col, bg, fs=12.5, w=68, h=24))

    parts.append(
        takeaway_bar(
            656,
            "À consulter :",
            "les cahiers techniques et fiches PNPP publiés par l'ITAB font référence chez les maraîchers bio.",
            "Institut Technique National AB",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_grab() -> str:
    parts = []
    # Top aerial schematic of Avignon experimental agroforestry & organic trial beds!
    parts.append(box(18, 18, 964, 336, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 50, "Station expérimentale bio d'Avignon (depuis 1979) : parcelles d'essais terrain", fs=19.5, fill=GREEN, weight="700", serif=True))

    # Aerial plot diagram (x=42..650, y=74..330)
    parts.append(box(42, 74, 608, 256, fill="#EDE7D6", stroke=UMBER, sw=1.6, rx=10))
    # Tree agroforestry lines + vegetable beds between them!
    for row_y in [104, 184, 264]:
        # Vegetable beds (3 strips)
        for bx in [68, 256, 444]:
            parts.append(f'<rect x="{bx}" y="{row_y}" width="166" height="44" rx="5" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="1.4"/>')
            for ly in [row_y + 14, row_y + 30]:
                parts.append(f'<line x1="{bx+10}" y1="{ly}" x2="{bx+156}" y2="{ly}" stroke="{GREEN_MID}" stroke-width="2" stroke-dasharray="6 4"/>')
    # Agroforestry fruit tree line across middle
    for tx in [100, 210, 320, 430, 540]:
        parts.append(f'<circle cx="{tx}" cy="166" r="18" fill="{GREEN}" opacity="0.28" stroke="{GREEN}" stroke-width="1.8"/>')
        parts.append(f'<circle cx="{tx}" cy="166" r="5" fill="{UMBER}"/>')
    # Flower strip bottom
    parts.append(f'<rect x="68" y="314" width="542" height="10" rx="4" fill="{OCHRE_MID}" opacity="0.7"/>')
    parts.append(pill(152, 126, "Essai sols vivants", GREEN, "#FFFDF8", fs=12, w=132, h=22))
    parts.append(pill(340, 206, "Verger–potager", OCHRE, "#FFFDF8", fs=12, w=122, h=22))
    parts.append(pill(528, 286, "Variétés rustiques", SLATE, "#FFFDF8", fs=12, w=132, h=22))

    # Right identity box (Avignon 1979)
    parts.append(box(670, 74, 290, 256, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=10))
    parts.append(txt(815, 114, "GRAB", fs=32, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(815, 140, "Groupe de Recherche", fs=14.5, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(815, 160, "en Agriculture Biologique", fs=14.5, fill=INK, weight="700", anchor="middle"))
    parts.append(pill(815, 196, "Avignon · depuis 1979", GREEN, "#FFFDF8", fs=13.5, w=196, h=28))
    parts.append(lines_txt(
        815, 238,
        [
            "Station indépendante pionnière",
            "Essais chiffrés en conditions",
            "réelles de production bio",
            "Méditerranée & France entière.",
        ],
        fs=13.2, lh=20, fill=INK_SOFT, anchor="middle",
    ))

    # Bottom 4 Research Themes
    themes = [
        ("Maraîchage sol vivant", "Zéro labour, engrais verts roulés, occultation & paillages.", GREEN, GREEN_LT),
        ("Agroforesterie verger-potager", "Associer arbres fruitiers et planches de légumes (projet SMART).", OCHRE, OCHRE_LT),
        ("Variétés rustiques", "Essais comparatifs de goût, rendement et résistance sans chimie.", SLATE, SLATE_LT),
        ("Biocontrôle & auxiliaires", "Bandes fleuries, filets anti-insectes, piégeage & habitats.", UMBER, UMBER_LT),
    ]
    for i, (t1, t2, col, bg) in enumerate(themes):
        cx = 18 + i * 245
        parts.append(box(cx, 372, 230, 270, fill=CARD, stroke=col, sw=1.7, rx=11))
        parts.append(box(cx + 12, 386, 206, 54, fill=bg, stroke=col, sw=1.3, rx=8))
        parts.append(lines_txt(cx + 115, 408 if len(t1) > 20 else 418, t1.split(" ", 1) if len(t1) > 20 else [t1], fs=15, lh=18, fill=col, weight="700", anchor="middle", serif=True))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 24:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(cx + 115, 474, lns, fs=13.6, lh=21, fill=INK, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Référence terrain :",
            "leurs comptes-rendus d'essais gratuits (grab.fr) guident les maraîchers pro sur toute la France.",
            "Station expérimentale bio",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_ede_sire_ddpp() -> str:
    parts = []
    # 2x2 Illustrated Species-to-Agency Routing Grid
    cards = [
        (
            18, 18, "EDE", "Établissement Départemental de l'Élevage",
            "Ovins · Caprins · Bovins · Porcs",
            ["• Déclaration obligatoire dès le 1ᵉʳ animal", "• Attribution n° de cheptel & boucles auriculaires", "• Tenue du registre d'élevage & mouvements."],
            GREEN, GREEN_LT, "sheep",
        ),
        (
            510, 18, "SIRE (IFCE)", "Système d'Information Relatif aux Équidés",
            "Chevaux · Poneys · Ânes",
            ["• Identification obligatoire par puce électronique", "• Livret sanitaire (passeport) tenu à jour", "• Déclaration de lieu de détention obligatoire."],
            UMBER, UMBER_LT, "horse",
        ),
        (
            18, 338, "DDPP", "Protection des Populations (ex-DSV)",
            "Vente d'œufs · Lait · Fromage · Viande",
            ["• Encadre l'hygiène sanitaire des produits animaux", "• Déclaration d'activité (Cerfa) avant vente", "• Contrôle abattage, chaîne du froid & traçabilité."],
            SLATE, SLATE_LT, "egg",
        ),
        (
            510, 338, "EANA", "Établissement d'Abattage Non Agréé",
            "Volailles & Lapins à la ferme",
            ["• Salle d'abattage déclarée à la DDPP locale", "• Plafond : < 25 000 équivalents-poulets / an", "• Vente directe consommateur ou commerce local."],
            OCHRE, OCHRE_LT, "hen",
        ),
    ]

    for cx, cy, code, full, species, bullets, col, bg, icon in cards:
        parts.append(box(cx, cy, 472, 304, fill=CARD, stroke=col, sw=2.0, rx=12))
        parts.append(box(cx + 16, cy + 16, 440, 74, fill=bg, stroke=col, sw=1.4, rx=9))
        # Vector emblem circle top-right of header
        ix, iy = cx + 412, cy + 53
        parts.append(f'<circle cx="{ix}" cy="{iy}" r="26" fill="#FFFDF8" stroke="{col}" stroke-width="1.8"/>')
        if icon == "sheep":
            parts.append(f'<ellipse cx="{ix-2}" cy="{iy+2}" rx="13" ry="9" fill="{col}" opacity="0.22" stroke="{col}" stroke-width="2"/>')
            parts.append(f'<circle cx="{ix+12}" cy="{iy-2}" r="5.5" fill="{col}"/>')
            parts.append(f'<line x1="{ix-9}" y1="{iy+10}" x2="{ix-9}" y2="{iy+17}" stroke="{col}" stroke-width="2.2"/>')
            parts.append(f'<line x1="{ix+5}" y1="{iy+10}" x2="{ix+5}" y2="{iy+17}" stroke="{col}" stroke-width="2.2"/>')
        elif icon == "horse":
            parts.append(f'<path d="M {ix-12},{iy+14} L {ix-10},{iy-2} L {ix+2},{iy-14} L {ix+14},{iy-6} L {ix+9},{iy+2} L {ix+4},{iy+14}" fill="{col}" opacity="0.24" stroke="{col}" stroke-width="2.2" stroke-linejoin="round"/>')
        elif icon == "egg":
            parts.append(f'<path d="M {ix},{iy-14} C {ix+11},{iy-4} {ix+12},{iy+14} {ix},{iy+14} C {ix-12},{iy+14} {ix-11},{iy-4} {ix},{iy-14} Z" fill="{col}" opacity="0.22" stroke="{col}" stroke-width="2.2"/>')
        else:
            parts.append(f'<path d="M {ix-12},{iy+6} Q {ix-4},{iy-10} {ix+8},{iy-6} Q {ix+14},{iy+4} {ix+4},{iy+12} Z" fill="{col}" opacity="0.24" stroke="{col}" stroke-width="2"/>')
            parts.append(f'<circle cx="{ix+8}" cy="{iy-8}" r="4.5" fill="{col}"/>')

        parts.append(txt(cx + 32, cy + 48, code, fs=24, fill=col, weight="700", serif=True))
        parts.append(txt(cx + 32, cy + 74, full, fs=12.8, fill=INK_SOFT, weight="600"))
        parts.append(pill(cx + 170, cy + 116, species, col, bg, fs=13.5, w=304, h=28))
        parts.append(lines_txt(cx + 28, cy + 162, bullets, fs=14, lh=27, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Dès le 1ᵉʳ animal :",
            "identifier un mouton, une chèvre ou un cochon nain auprès de l'EDE est obligatoire même en élevage familial !",
            "Traçabilité sanitaire",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_napi() -> str:
    parts = []
    # Top Annual Calendar Strip (Jan -> Dec) highlighting Sept 1 - Dec 31 window!
    parts.append(box(18, 18, 964, 250, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(txt(42, 52, "Fenêtre annuelle de déclaration obligatoire : 1ᵉʳ septembre → 31 décembre", fs=20, fill=OCHRE, weight="700", serif=True))
    parts.append(txt(42, 76, "Exigée dès la TOUTE PREMIÈRE RUCHE (y compris amateur sans vente de miel).", fs=14.5, fill=INK_SOFT))

    months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"]
    mw = 74
    for i, m in enumerate(months):
        mx = 42 + i * (mw + 3)
        active = i >= 8  # Sept..Dec
        bg = OCHRE_LT if active else CREAM
        col = OCHRE if active else INK_SOFT
        sw = 2.4 if active else 1.2
        parts.append(box(mx, 102, mw, 66, fill=bg, stroke=col, sw=sw, rx=8))
        parts.append(txt(mx + mw / 2, 141, m, fs=15.5, fill=col, weight="700" if active else "600", anchor="middle"))

    # Bracket underneath Sept-Dec
    parts.append(dim_h(42 + 8 * 77, 42 + 12 * 77 - 3, 186, "PÉRIODE DE DÉCLARATION NAPI (tous les ans !)", TERRA, fs=14, above=False))
    parts.append(txt(42 + 4 * 77, 224, "Saison apicole (si 1ʳᵉ installation en cours d'année : déclarer sans attendre)", fs=13.2, fill=INK_SOFT, anchor="middle"))

    # Bottom split: Beehive visual + 3 steps & purpose
    parts.append(box(18, 284, 340, 358, fill=OCHRE_LT, stroke=OCHRE, sw=1.8))
    parts.append(txt(188, 320, "Dès 1 ruche !", fs=22, fill=OCHRE, weight="700", anchor="middle", serif=True))
    # Stylized wooden Dadant hive vector drawing
    parts.append(
        f'<g transform="translate(106,348)">'
        f'<rect x="6" y="0" width="152" height="24" rx="4" fill="{SLATE_LT}" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="16" y="24" width="132" height="44" fill="#FFFDF8" stroke="{UMBER}" stroke-width="2"/>'
        f'<rect x="16" y="68" width="132" height="72" fill="{CREAM}" stroke="{UMBER}" stroke-width="2"/>'
        f'<rect x="52" y="128" width="60" height="10" rx="2" fill="{INK}"/>'
        f'<rect x="10" y="140" width="144" height="16" rx="3" fill="{UMBER_LT}" stroke="{INK}" stroke-width="1.8"/>'
        f'<line x1="24" y1="156" x2="24" y2="180" stroke="{INK}" stroke-width="4"/>'
        f'<line x1="140" y1="156" x2="140" y2="180" stroke="{INK}" stroke-width="4"/>'
        f'{txt(82, 52, "Hausse", fs=12.5, fill=UMBER, weight="700", anchor="middle")}'
        f'{txt(82, 108, "Corps · NAPI", fs=13.5, fill=INK, weight="700", anchor="middle")}'
        f'</g>'
    )
    parts.append(txt(188, 566, "Afficher son n° NAPI lisible", fs=14, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(188, 590, "sur le rucher (ou panneau) et", fs=13.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(188, 612, "respecter les distances voisinage.", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Right: How & Why
    parts.append(box(376, 284, 606, 358, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(400, 320, "Comment obtenir son NAPI & à quoi il sert ?", fs=19.5, fill=GREEN, weight="700", serif=True))

    steps = [
        ("1. En ligne (5 min, gratuit)", "Sur le portail officiel MesDémarches (Ministère de l'Agriculture) → récépissé immédiat avec numéro NAPI permanent.", SLATE, SLATE_LT),
        ("2. Veille sanitaire apicole", "Permet d'alerter rapidement les apiculteurs en cas de foyer (loque américaine, petit coléoptère, frelon asiatique).", GREEN, GREEN_LT),
        ("3. Assurance & vente du miel", "Indispensable pour souscrire une assurance responsabilité civile rucher ; n° SIRET requis en plus si vente de miel.", OCHRE, OCHRE_LT),
    ]
    for i, (t1, t2, col, bg) in enumerate(steps):
        sy = 342 + i * 96
        parts.append(box(400, sy, 558, 84, fill=bg, stroke=col, sw=1.5, rx=9))
        parts.append(txt(418, sy + 28, t1, fs=15.5, fill=col, weight="700", serif=True))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 68:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(418, sy + 52, lns, fs=13.2, lh=19, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Mémento apiculteur :",
            "NAPI = Numéro d'Apiculteur, renouvelé par déclaration simple chaque automne (sept.–déc.).",
            "Obligatoire dès 1 ruche",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_ugb() -> str:
    parts = []
    # Top Reference Equation: 1 UGB = 1 Cow = 1 to 1.5 ha pasture
    parts.append(box(18, 18, 964, 434, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 52, "Équivalences UGB (Unité Gros Bétail) : calibrer son troupeau à la prairie", fs=19.5, fill=GREEN, weight="700", serif=True))

    # Helper clean silhouette drawings
    def cow_sil(x: float, y: float, sc: float = 1.0, col: str = UMBER) -> str:
        return (
            f'<g transform="translate({x:.1f},{y:.1f}) scale({sc})">'
            f'<rect x="14" y="14" width="66" height="34" rx="11" fill="{col}" opacity="0.88"/>'
            f'<path d="M 76,18 L 96,12 L 102,24 L 92,32 L 76,30 Z" fill="{col}"/>'
            f'<path d="M 88,12 Q 92,2 84,2" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>'
            f'<line x1="24" y1="44" x2="22" y2="68" stroke="{col}" stroke-width="6" stroke-linecap="round"/>'
            f'<line x1="36" y1="44" x2="36" y2="68" stroke="{col}" stroke-width="6" stroke-linecap="round"/>'
            f'<line x1="60" y1="44" x2="60" y2="68" stroke="{col}" stroke-width="6" stroke-linecap="round"/>'
            f'<line x1="72" y1="44" x2="74" y2="68" stroke="{col}" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="M 14,22 Q 4,34 8,48" fill="none" stroke="{col}" stroke-width="3" stroke-linecap="round"/>'
            f'</g>'
        )

    def sheep_sil(x: float, y: float, sc: float = 1.0, col: str = SLATE) -> str:
        return (
            f'<g transform="translate({x:.1f},{y:.1f}) scale({sc})">'
            f'<ellipse cx="22" cy="18" rx="17" ry="11" fill="{CREAM}" stroke="{col}" stroke-width="2.2"/>'
            f'<ellipse cx="42" cy="15" rx="7" ry="5" fill="{col}"/>'
            f'<line x1="12" y1="28" x2="11" y2="40" stroke="{col}" stroke-width="3" stroke-linecap="round"/>'
            f'<line x1="20" y1="28" x2="20" y2="40" stroke="{col}" stroke-width="3" stroke-linecap="round"/>'
            f'<line x1="29" y1="28" x2="30" y2="40" stroke="{col}" stroke-width="3" stroke-linecap="round"/>'
            f'</g>'
        )

    # Row 1: Reference Cow = 1.0 UGB
    parts.append(box(42, 78, 916, 108, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=10))
    parts.append(cow_sil(62, 96, 1.0, UMBER))
    parts.append(txt(206, 122, "1 Vache laitière (référence)", fs=19, fill=INK, weight="700", serif=True))
    parts.append(txt(206, 148, "Besoins herbe & foin ≈ 1 à 1,5 hectare de prairie tempérée", fs=14, fill=INK_SOFT))
    parts.append(pill(854, 132, "= 1,00 UGB", GREEN, "#FFFDF8", fs=18, w=156, h=38))

    # Row 2: Draft Horse = 0.8 - 1.0 UGB
    parts.append(box(42, 202, 916, 102, fill=OCHRE_LT, stroke=OCHRE, sw=1.6, rx=10))
    parts.append(cow_sil(68, 220, 0.94, OCHRE))
    parts.append(txt(206, 244, "1 Cheval de trait (ou cheval adulte)", fs=18.5, fill=INK, weight="700", serif=True))
    parts.append(txt(206, 270, "Pâture sélectivement (zones de refus) : prévoir ≥ 1 ha par équidé", fs=14, fill=INK_SOFT))
    parts.append(pill(854, 253, "= 0,8–1,0 UGB", OCHRE, "#FFFDF8", fs=16.5, w=164, h=36))

    # Row 3: 6-7 Sheep or Goats = 1.0 UGB (showing 6 silhouettes!)
    parts.append(box(42, 320, 916, 114, fill=SLATE_LT, stroke=SLATE, sw=1.6, rx=10))
    for k in range(6):
        parts.append(sheep_sil(56 + k * 56, 336 + (k % 2) * 8, 0.95, SLATE))
    parts.append(txt(424, 366, "6 à 7 Brebis ou Chèvres", fs=19, fill=INK, weight="700", serif=True))
    parts.append(txt(424, 394, "0,15 UGB par animal (× 6,7 ≈ 1,0 UGB)", fs=14.5, fill=SLATE, weight="700"))
    parts.append(pill(854, 377, "0,15 UGB / tête", SLATE, "#FFFDF8", fs=15.5, w=164, h=36))

    # Bottom Pasture Stocking Gauge (Balanced vs Overgrazing)
    parts.append(box(18, 468, 474, 174, fill=GREEN_LT, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 500, "✓ Charge équilibrée (0,7 à 1,0 UGB / ha)", fs=17, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        42, 530,
        [
            "• L'herbe se régénère entre deux passages",
            "  (pâturage tournant sur plusieurs paddocks).",
            "• Autonomie en foin d'hiver, faible parasitisme.",
            "• Sol vivant protégé et fertile.",
        ],
        fs=14, lh=23, fill=INK,
    ))

    parts.append(box(508, 468, 474, 174, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(txt(532, 500, "✗ Surpâturage (> 1,5–2 UGB / ha)", fs=17, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        532, 530,
        [
            "• Herbe rasée au sol → sol compacté & boueux.",
            "• Explosion de rumex, chardons & parasites",
            "  digestifs (strongles) dans les crottins.",
            "• Dépendance coûteuse aux achats de foin.",
        ],
        fs=14, lh=23, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Pâturage tournant :",
            "diviser la prairie en 4–6 parcelles permet aux plantes de repousser et casse le cycle des parasites.",
            "Unité Gros Bétail",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_stere_bois() -> str:
    parts = []
    # Main 3-stack geometric firewood comparison: 1.0 m³ -> 0.8 m³ -> 0.7 m³
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "1 stère recoupé occupe MOINS de volume apparent — sans perdre de bois !", fs=20, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 78, "Plus les bûches sont courtes, mieux elles s'emboîtent : seuls les vides d'air diminuent.", fs=14.5, fill=INK_SOFT))

    # Draw 3 isometric-front firewood stacks resting on the SAME baseline y=492!
    # Height scale: 1.0 m = 240 px -> 0.8 m = 192 px -> 0.7 m = 168 px!
    stacks = [
        (56, 240, "1,0 m³", "Bûches de 1 m", "Hauteur : 1,00 m", "Beaucoup de vides d'air", UMBER, UMBER_LT, 22),
        (386, 192, "0,8 m³", "Recoupé en 50 cm", "Hauteur : 0,80 m", "Moins de vides (−20 %)", OCHRE, OCHRE_LT, 18),
        (716, 168, "0,7 m³", "Recoupé en 33 cm", "Hauteur : 0,70 m", "Emboîtement serré (−30 %)", GREEN, GREEN_LT, 15),
    ]
    base_y = 472

    # Dashed 1.0 m reference top line across ALL 3 stacks so the drop is unmistakable!
    parts.append(f'<line x1="42" y1="{base_y - 240}" x2="958" y2="{base_y - 240}" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="6 5"/>')
    parts.append(txt(954, base_y - 248, "Niveau 1,00 m (1 stère en 1 m)", fs=12.5, fill=INK_MUTE, weight="600", anchor="end"))

    for sx, sh, vol_s, title, h_lbl, note, col, bg, log_r in stacks:
        sw = 220
        sy = base_y - sh
        # Empty ghost box above shorter stacks showing saved air volume
        if sh < 240:
            parts.append(f'<rect x="{sx}" y="{base_y - 240}" width="{sw}" height="{240 - sh}" fill="{CREAM}" opacity="0.55" stroke="{LINE}" stroke-width="1.4" stroke-dasharray="4 4"/>')
            parts.append(txt(sx + sw / 2, base_y - 240 + (240 - sh) / 2 + 5, "Vides d'air en moins", fs=12.5, fill=INK_MUTE, italic=True, anchor="middle"))

        # Main stack frame
        parts.append(f'<rect x="{sx}" y="{sy}" width="{sw}" height="{sh}" rx="6" fill="{bg}" stroke="{col}" stroke-width="2.4"/>')

        # Draw stacked log end-circles tightly inside stack!
        step = log_r * 2
        row = 0
        ly = base_y - log_r - 3
        while ly >= sy + log_r + 2:
            offset = (log_r * 0.7) if (row % 2 == 1) else 0
            lx = sx + log_r + 5 + offset
            while lx <= sx + sw - log_r - 4:
                parts.append(f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r="{log_r - 1.8:.1f}" fill="#D9B991" stroke="{UMBER}" stroke-width="1.6"/>')
                parts.append(f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r="{(log_r - 1.8)*0.45:.1f}" fill="none" stroke="{UMBER}" stroke-width="0.9" opacity="0.55"/>')
                lx += step
            ly -= step * 0.88
            row += 1

        # Big volume pill above stack
        parts.append(pill(sx + sw / 2, 162, vol_s + " apparent", col, bg, fs=18, w=178, h=36))
        parts.append(txt(sx + sw / 2, 128, title, fs=17.5, fill=INK, weight="700", anchor="middle", serif=True))

        # Height dimension right of stack
        parts.append(dim_h(sx, sx + sw, base_y + 18, "Largeur 1 m × Prof. 1 m", INK_SOFT, fs=12, above=False))
        # Info card underneath
        parts.append(box(sx, 514, sw, 98, fill=bg, stroke=col, sw=1.5, rx=9))
        parts.append(txt(sx + sw / 2, 544, h_lbl, fs=15.5, fill=col, weight="700", anchor="middle"))
        parts.append(txt(sx + sw / 2, 570, note, fs=13, fill=INK, anchor="middle"))
        parts.append(txt(sx + sw / 2, 594, "≈ 0,65 m³ de bois plein", fs=12.5, fill=INK_SOFT, weight="600", anchor="middle"))

    # Equals signs between the 3 stacks!
    parts.append(txt(331, 370, "=", fs=44, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(661, 370, "=", fs=44, fill=GREEN, weight="700", anchor="middle", serif=True))

    parts.append(
        takeaway_bar(
            656,
            "Astuce achat bois :",
            "payer au m³ apparent (unité légale) évite toute confusion : 5 stères en 33 cm = 3,5 m³ empilés !",
            "1 stère = 1 / 0,8 / 0,7 m³",
            accent=UMBER,
        )
    )
    return "".join(parts)


# ===========================================================================
# GROUP 4A — BIOLOGIE, SEMENCES & AGRONOMIE (17 plates)
# ===========================================================================

def plate_aminopyralide() -> str:
    parts = []
    # Top persistence chain: Treated meadow -> Digestion (survives!) -> Compost (survives!) -> Garden killed!
    parts.append(box(18, 18, 964, 212, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(txt(42, 50, "Un herbicide sélectif qui traverse digestion animale ET compostage !", fs=20, fill=TERRA, weight="700", serif=True))

    chain = [
        (42, 198, "1. Prairie / foin", "Traitée sélectivement", "Graminées intactes", OCHRE, OCHRE_LT),
        (274, 202, "2. Digestion animal", "Cheval · vache · mouton", "Molécule NON détruite !", TERRA, TERRA_LT),
        (510, 202, "3. Fumier / Compost", "Même chaud (60 °C)", "Persiste 1 à 2 ans !", TERRA, TERRA_LT),
        (746, 212, "4. Solanacées / Fabacées", "Tomate · haricot · PDT", "Stérilité & feuilles vrillées", TERRA, TERRA_LT),
    ]
    for cx, cw, t1, t2, t3, col, bg in chain:
        parts.append(box(cx, 74, cw, 134, fill=bg, stroke=col, sw=1.8, rx=10))
        parts.append(txt(cx + cw / 2, 104, t1, fs=15, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(txt(cx + cw / 2, 132, t2, fs=13.2, fill=INK, anchor="middle"))
        parts.append(pill(cx + cw / 2, 174, t3, col, "#FFFDF8", fs=12, w=cw - 20, h=26))
    for ax1, ax2 in [(242, 270), (478, 506), (714, 742)]:
        parts.append(arrow(ax1, 140, ax2, 140, TERRA, "terra", sw=3.4))

    # Bottom Diagnostic: The Bean Bioassay Test (Test du haricot — 14 à 21 jours!)
    parts.append(box(18, 246, 964, 396, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 280, "Le test du haricot (bio-essai simple sur 14 à 21 jours avant épandage)", fs=19.5, fill=GREEN, weight="700", serif=True))
    parts.append(txt(42, 304, "Semer 3 haricots dans un pot de compost suspect + 3 dans un terreau témoin sain : observer les 1ʳᵉˢ feuilles trifoliées.", fs=14, fill=INK_SOFT))

    # Left pot: Healthy control bean
    parts.append(box(44, 326, 440, 296, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=12))
    parts.append(pill(264, 356, "✓  TÉMOIN SAIN (compost pur)", GREEN, "#FFFDF8", fs=14, w=282, h=28))
    # Pot + straight healthy trifoliate leaves
    parts.append(f'<polygon points="218,546 310,546 300,598 228,598" fill="#B5654D" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="264" y1="546" x2="264" y2="412" stroke="{GREEN}" stroke-width="4.5" stroke-linecap="round"/>')
    # Flat healthy trifoliate leaflets
    parts.append(leaf_icon(264, 404, 1.05, 0, "#C7E2C9", GREEN))
    parts.append(leaf_icon(222, 434, 0.95, -52, "#C7E2C9", GREEN))
    parts.append(leaf_icon(306, 434, 0.95, 52, "#C7E2C9", GREEN))
    parts.append(leaf_icon(234, 488, 0.78, -45, "#D9ECD9", GREEN))
    parts.append(leaf_icon(294, 488, 0.78, 45, "#D9ECD9", GREEN))
    parts.append(txt(264, 534, "Feuilles planes, larges et bien étalées", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    # Right pot: Contaminated curled bean
    parts.append(box(516, 326, 440, 296, fill=TERRA_LT, stroke=TERRA, sw=1.8, rx=12))
    parts.append(pill(736, 356, "✗  CONTAMINÉ AMINOPYRALIDE", TERRA, "#FFFDF8", fs=14, w=292, h=28))
    parts.append(f'<polygon points="690,546 782,546 772,598 700,598" fill="#B5654D" stroke="{INK}" stroke-width="2"/>')
    # Twisted curled stunted stem + claw/cupped deformed leaves!
    parts.append(f'<path d="M 736,546 Q 724,504 744,474 Q 726,448 738,426" fill="none" stroke="{UMBER}" stroke-width="4" stroke-linecap="round"/>')
    parts.append(f'<path d="M 738,426 C 720,412 718,434 732,438 C 742,442 752,418 738,426 Z" fill="#D5B88B" stroke="{TERRA}" stroke-width="2"/>')
    parts.append(f'<path d="M 734,460 C 700,446 692,474 718,476 C 728,476 734,468 734,460 Z" fill="#D5B88B" stroke="{TERRA}" stroke-width="2"/>')
    parts.append(f'<path d="M 740,464 C 772,450 778,478 754,480 C 744,480 740,472 740,464 Z" fill="#D5B88B" stroke="{TERRA}" stroke-width="2"/>')
    parts.append(lines_txt(
        736, 514,
        ["Feuilles trifoliées vrillées en cuillère / griffes,", "nervures parallèles, croissance bloquée !"],
        fs=13.2, lh=18, fill=TERRA, weight="700", anchor="middle",
    ))

    parts.append(
        takeaway_bar(
            656,
            "Précaution absolue :",
            "exiger un foin ou fumier certifié bio / prairie non traitée — en cas de doute, faire le test du haricot !",
            "Bio-essai 14–21 j",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_auxine() -> str:
    parts = []
    # Left panel: Intact shoot showing polar basipetal flow
    parts.append(box(18, 18, 376, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(206, 48, "1 · TRANSPORT POLAIRE (↓)", GREEN, GREEN_LT, fs=14.5, w=264, h=30))
    parts.append(txt(206, 82, "Produite au sommet, descend vers les racines", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Intact botanical stem
    parts.append(f'<rect x="196" y="138" width="20" height="390" rx="8" fill="#C7DEC8" stroke="{GREEN}" stroke-width="2.2"/>')
    # Terminal apical bud glowing ochre
    parts.append(f'<ellipse cx="206" cy="126" rx="18" ry="24" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2.4"/>')
    parts.append(pill(206, 102, "Bourgeon terminal (synthèse AIA)", OCHRE, "#FFFDF8", fs=12.5, w=236, h=24))
    # Leaves along stem
    parts.append(leaf_icon(162, 224, 1.0, -48, GREEN_LT, GREEN))
    parts.append(leaf_icon(250, 294, 1.0, 48, GREEN_LT, GREEN))
    parts.append(leaf_icon(162, 374, 1.0, -48, GREEN_LT, GREEN))
    # Downward basipetal auxin arrows INSIDE & beside stem
    for ay in [168, 250, 336, 424]:
        parts.append(arrow(206, ay, 206, ay + 54, OCHRE, "ochre", sw=3.4))
    parts.append(txt(272, 202, "Flux d'auxine", fs=14, fill=OCHRE, weight="700"))
    parts.append(txt(272, 222, "(acide indol-", fs=13, fill=INK_SOFT))
    parts.append(txt(272, 240, "acétique, AIA)", fs=13, fill=INK_SOFT))
    parts.append(txt(206, 566, "Sens unique : du haut vers le bas", fs=14.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(206, 590, "(inhibe aussi les bourgeons latéraux :", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(206, 610, "dominance apicale)", fs=13, fill=INK_SOFT, anchor="middle"))

    # Right panel: Stem Cutting -> Accumulation at Cut Node -> Callus & Adventitious Roots!
    parts.append(box(412, 18, 570, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(pill(697, 48, "2 · BOUTURAGE : ACCUMULATION AU NŒUD COUPÉ", OCHRE, OCHRE_LT, fs=14.5, w=416, h=30))

    # 3 chronological cutting stages left -> right inside right panel
    # Stage A: Fresh cut under node
    parts.append(txt(512, 102, "J0 · Coupe sous nœud", fs=14.5, fill=INK, weight="700", anchor="middle"))
    parts.append(f'<rect x="502" y="132" width="20" height="236" rx="4" fill="#C7DEC8" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(leaf_icon(470, 174, 0.85, -45, GREEN_LT, GREEN))
    parts.append(leaf_icon(554, 174, 0.85, 45, GREEN_LT, GREEN))
    parts.append(arrow(512, 198, 512, 324, OCHRE, "ochre", sw=3.6))
    # Cut bevel line under node
    parts.append(f'<line x1="484" y1="376" x2="540" y2="360" stroke="{TERRA}" stroke-width="2.6" stroke-dasharray="4 3"/>')
    parts.append(f'<circle cx="512" cy="356" r="14" fill="{OCHRE}" opacity="0.32"/>')
    parts.append(txt(512, 404, "AIA bloquée", fs=13, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(512, 422, "au nœud coupé", fs=12.5, fill=INK_SOFT, anchor="middle"))

    parts.append(arrow(566, 260, 612, 260, INK_SOFT, "soft", sw=3))

    # Stage B: Callus formation (J7-12)
    parts.append(txt(684, 102, "J7–12 · Cal cicatriciel", fs=14.5, fill=INK, weight="700", anchor="middle"))
    parts.append(f'<rect x="674" y="132" width="20" height="232" rx="4" fill="#C7DEC8" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(leaf_icon(642, 174, 0.85, -45, GREEN_LT, GREEN))
    parts.append(leaf_icon(726, 174, 0.85, 45, GREEN_LT, GREEN))
    # Moist substrate line
    parts.append(f'<rect x="624" y="294" width="120" height="106" rx="6" fill="{UMBER_LT}" opacity="0.65" stroke="{UMBER}" stroke-width="1.4"/>')
    # Swollen cream callus bulge at cut base
    parts.append(f'<ellipse cx="684" cy="364" rx="22" ry="13" fill="#F6E9C8" stroke="{OCHRE}" stroke-width="2.4"/>')
    parts.append(txt(684, 424, "Cellules indifférenciées", fs=12.5, fill=UMBER, weight="700", anchor="middle"))

    parts.append(arrow(756, 260, 800, 260, GREEN, "green", sw=3))

    # Stage C: Adventitious white roots! (J15-25)
    parts.append(txt(874, 102, "J15–25 · Racines !", fs=14.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(f'<rect x="864" y="132" width="20" height="232" rx="4" fill="#C7DEC8" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(leaf_icon(832, 174, 0.85, -45, GREEN_LT, GREEN))
    parts.append(leaf_icon(916, 174, 0.85, 45, GREEN_LT, GREEN))
    parts.append(f'<rect x="810" y="294" width="128" height="106" rx="6" fill="{UMBER_LT}" opacity="0.65" stroke="{UMBER}" stroke-width="1.4"/>')
    # White adventitious roots fanning out!
    root_paths = [
        "M 866,356 Q 840,362 824,386",
        "M 868,364 Q 848,382 842,396",
        "M 874,368 L 874,398",
        "M 880,364 Q 898,380 906,396",
        "M 882,356 Q 908,362 924,384",
    ]
    for rp in root_paths:
        parts.append(f'<path d="{rp}" fill="none" stroke="#FFFDF8" stroke-width="4.2" stroke-linecap="round"/>')
        parts.append(f'<path d="{rp}" fill="none" stroke="{GREEN}" stroke-width="1.6" stroke-linecap="round"/>')
    parts.append(txt(874, 424, "Racines adventives ✓", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    # Bottom tip box inside right panel
    parts.append(box(436, 464, 522, 154, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=10))
    parts.append(txt(456, 496, "Applications concrètes au jardin :", fs=16.5, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        456, 526,
        [
            "• Toujours couper juste SOUS UN NŒUD (zone riche en cellules actives).",
            "• Garder 2 feuilles réduites en haut : elles continuent de produire l'auxine.",
            "• Eau de saule : jeunes rameaux de saule trempés 24–48 h → hormone",
            "  de bouturage naturelle (auxine + acide salicylique).",
        ],
        fs=13.6, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Hormone clé :",
            "l'auxine (AIA) gouverne l'enracinement des boutures, le phototropisme et la dominance apicale.",
            "Phytohormone naturelle",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_bacillus_thuringiensis() -> str:
    parts = []
    # Top 3-step biological mode of action
    parts.append(box(18, 18, 964, 344, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 52, "Mode d'action biologique du Bacillus thuringiensis (souche kurstaki · Btk)", fs=19.5, fill=GREEN, weight="700", serif=True))

    # Step 1: Evening Spray (No UV!)
    parts.append(box(40, 78, 274, 260, fill=SLATE_LT, stroke=SLATE, sw=1.7, rx=11))
    parts.append(pill(177, 108, "1 · PULVÉRISER LE SOIR", SLATE, "#FFFDF8", fs=13.5, w=206, h=28))
    # Crescent moon + leaf with Btk droplets
    parts.append(f'<path d="M 104,142 A 22,22 0 1,0 132,172 A 16,16 0 1,1 104,142 Z" fill="{OCHRE}" stroke="{INK}" stroke-width="1.4"/>')
    parts.append(leaf_icon(214, 178, 1.4, 24, GREEN_LT, GREEN))
    for dx, dy in [(198, 166), (218, 176), (206, 188), (228, 166)]:
        parts.append(f'<circle cx="{dx}" cy="{dy}" r="3.5" fill="{SLATE}"/>')
    parts.append(lines_txt(
        177, 242,
        ["Les UV du soleil détruisent", "vite la bactérie et ses cristaux.", "Appliquer au crépuscule sur", "feuilles sèches (sans pluie)."],
        fs=13.2, lh=20, fill=INK, anchor="middle",
    ))

    parts.append(arrow(318, 208, 356, 208, GREEN, "green", sw=3.6))

    # Step 2: Caterpillar Ingestion + Alkaline Gut!
    parts.append(box(362, 78, 276, 260, fill=OCHRE_LT, stroke=OCHRE, sw=1.7, rx=11))
    parts.append(pill(500, 108, "2 · INGESTION (pH > 9)", OCHRE, "#FFFDF8", fs=13.5, w=206, h=28))
    # Stylized segmented caterpillar eating leaf
    for k in range(6):
        cx = 426 + k * 24
        cy = 178 - (4 if k % 2 == 0 else -4)
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="14" fill="#9BC089" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(f'<circle cx="572" cy="172" r="13" fill="{OCHRE_MID}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<circle cx="577" cy="168" r="2.5" fill="{INK}"/>')
    parts.append(lines_txt(
        500, 232,
        ["La chenille broute la feuille :", "son intestin très ALCALIN", "(pH 9–10) dissout le cristal", "protéique Cry → arrêt repas", "en quelques heures !"],
        fs=13.2, lh=19.5, fill=INK, anchor="middle",
    ))

    parts.append(arrow(642, 208, 680, 208, GREEN, "green", sw=3.6))

    # Step 3: Target Caterpillars ONLY
    parts.append(box(686, 78, 274, 260, fill=GREEN_LT, stroke=GREEN, sw=1.7, rx=11))
    parts.append(pill(823, 108, "3 · CIBLE EXCLUSIVE", GREEN, "#FFFDF8", fs=13.5, w=194, h=28))
    parts.append(lines_txt(
        823, 154,
        ["Chenilles de papillons", "(Lépidoptères) uniquement :", "", "• Piéride du chou", "• Noctuelle défoliatrice", "• Pyrale du buis / maïs", "• Teigne & tordeuses"],
        fs=13.8, lh=23, fill=INK, weight="600", anchor="middle",
    ))

    # Bottom Selectivity Comparison: Safe for Pollinators & Beneficials!
    parts.append(box(18, 378, 964, 264, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 412, "Pourquoi le Btk épargne abeilles, coccinelles, vers et humains ?", fs=19, fill=INK, weight="700", serif=True))

    sel = [
        ("Chenilles (ciblées)", "Intestin alcalin (pH > 9) + récepteurs spécifiques", "✗ Stoppe les dégâts (jeunes stades ++)", TERRA, TERRA_LT),
        ("Abeilles & bourdons", "Aucun récepteur aux cristaux Cry de la souche kurstaki", "✓ Totalement préservées", GREEN, GREEN_LT),
        ("Coccinelles, syrphes, vers", "Insectes non lépidoptères (pH digestif différent)", "✓ Auxiliaires intacts", GREEN, GREEN_LT),
        ("Humains & animaux", "Estomac acide (pH ~2) : protéine digérée sans effet", "✓ Autorisé en Agriculture Bio", SLATE, SLATE_LT),
    ]
    for i, (who, why, res, col, bg) in enumerate(sel):
        ry = 432 + i * 50
        parts.append(box(40, ry, 920, 42, fill=bg, stroke=col, sw=1.4, rx=8))
        parts.append(txt(58, ry + 26, who, fs=14.5, fill=col, weight="700"))
        parts.append(txt(280, ry + 26, why, fs=13.5, fill=INK))
        parts.append(txt(944, ry + 26, res, fs=13.5, fill=col, weight="700", anchor="end"))

    parts.append(
        takeaway_bar(
            656,
            "Astuce efficacité :",
            "traiter tôt sur jeunes chenilles (< 1 cm) le soir hors UV — inefficace sur limaces, pucerons ou doryphores !",
            "Biocontrôle ciblé",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_chilling_injury() -> str:
    parts = []
    # Top Temperature Danger Scale 0°C -> 20°C with bold 10-12°C threshold!
    parts.append(box(18, 18, 964, 180, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Seuil thermique de lésion cellulaire des légumes d'origine tropicale", fs=20, fill=INK, weight="700", serif=True))

    # Thermometer bar x=48..952 (0°C to 20°C)
    tx0, tw = 48.0, 904.0
    def gx(t: float) -> float: return tx0 + (t / 20.0) * tw

    parts.append(f'<rect x="{gx(0):.1f}" y="82" width="{gx(10)-gx(0):.1f}" height="46" rx="8" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2.2"/>')
    parts.append(f'<rect x="{gx(10):.1f}" y="82" width="{gx(12)-gx(10):.1f}" height="46" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2"/>')
    parts.append(f'<rect x="{gx(12):.1f}" y="82" width="{gx(20)-gx(12):.1f}" height="46" rx="8" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.2"/>')

    parts.append(txt(gx(5), 110, "✗  ZONE FRIGO (4–8 °C) : CHILLING INJURY !", fs=15.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(gx(11), 110, "Seuil", fs=13, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(gx(16), 110, "✓  CELLIER / CUISINE (12–16 °C) : IDÉAL", fs=15.5, fill=GREEN, weight="700", anchor="middle"))

    for t in [0, 4, 8, 10, 12, 16, 20]:
        x = gx(t)
        parts.append(f'<line x1="{x:.1f}" y1="128" x2="{x:.1f}" y2="140" stroke="{INK}" stroke-width="1.8"/>')
        parts.append(txt(x, 158, f"{t} °C", fs=13.5, fill=TERRA if t in (4, 10) else (GREEN if t == 12 else INK_SOFT), weight="700" if t in (4, 10, 12) else "400", anchor="middle"))
    parts.append(txt(500, 182, "Le froid rigidifie les membranes cellulaires lipidiques → micro-fissures, oxydation, perte irréversible d'arômes.", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Bottom split: Sensitive Tropical Crops (NEVER fridge!) vs Temperate Crops (Fridge OK!)
    parts.append(box(18, 214, 582, 428, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(pill(309, 248, "✗  HORS FRIGO (> 12 °C) · ORIGINE TROPICALE", TERRA, "#FFFDF8", fs=14.5, w=388, h=30))

    sens = [
        ("Tomate", "Arômes volatiles détruits dès < 10 °C, chair farineuse.", "13–18 °C"),
        ("Basilic frais", "Noircissement brutal des feuilles en quelques heures !", "12–18 °C"),
        ("Aubergine & Poivron", "Taches brunes en creux (pitting) et ramollissement.", "10–13 °C"),
        ("Courge & Patate douce", "Pourriture rapide des tissus internes après coup de froid.", "12–15 °C"),
        ("Concombre & Courgette", "Zones translucides molles si gardés longtemps à 4 °C.", "10–12 °C"),
    ]
    for i, (crop, symp, opt) in enumerate(sens):
        ry = 280 + i * 70
        parts.append(box(40, ry, 538, 58, fill="#FFFDF8", stroke=TERRA, sw=1.4, rx=8))
        parts.append(txt(58, ry + 25, crop, fs=15.5, fill=TERRA, weight="700", serif=True))
        parts.append(txt(58, ry + 46, symp, fs=13, fill=INK_SOFT))
        parts.append(pill(520, ry + 29, opt, GREEN, GREEN_LT, fs=13, w=88, h=26))

    # Right: Temperate crops happy in the fridge!
    parts.append(box(616, 214, 366, 428, fill=SLATE_LT, stroke=SLATE, sw=1.8))
    parts.append(pill(799, 248, "✓  FRIGO OK (2–6 °C) · TEMPÉRÉS", SLATE, "#FFFDF8", fs=14, w=292, h=30))
    parts.append(txt(799, 286, "Légumes adaptés aux climats frais :", fs=14, fill=SLATE, weight="700", anchor="middle"))

    ok_crops = [
        "• Laitues, mâche, épinards, roquette",
        "• Carottes, radis, navets, betteraves",
        "• Poireaux, choux, brocolis, fenouil",
        "• Persil, coriandre, ciboulette",
        "• Petits pois & fèves fraîches",
    ]
    parts.append(lines_txt(640, 322, ok_crops, fs=14.2, lh=28, fill=INK))

    # Mini cell membrane diagram at bottom-right
    parts.append(box(640, 480, 318, 140, fill="#FFFDF8", stroke=SLATE, sw=1.4, rx=9))
    parts.append(txt(799, 506, "Mécanisme cellulaire :", fs=14.5, fill=INK, weight="700", anchor="middle"))
    # Intact vs cracked cell
    parts.append(f'<circle cx="712" cy="560" r="28" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.5"/>')
    parts.append(txt(712, 565, "14 °C", fs=13, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(712, 606, "Membrane souple", fs=12, fill=GREEN, weight="700", anchor="middle"))
    parts.append(f'<circle cx="884" cy="560" r="28" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2.5" stroke-dasharray="7 4"/>')
    parts.append(txt(884, 565, "4 °C", fs=13, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(884, 606, "Membrane fissurée !", fs=12, fill=TERRA, weight="700", anchor="middle"))
    parts.append(arrow(754, 560, 842, 560, TERRA, "terra", sw=2.6))

    parts.append(
        takeaway_bar(
            656,
            "Réflexe récolte & vente :",
            "ne jamais entreposer tomates, basilics ou courges en chambre froide à 4 °C — préférer un local frais à 13–15 °C !",
            "Physiologie post-récolte",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_dli() -> str:
    parts = []
    # Left main graph: Daily PAR Photon Flux (PPFD curve) + Integrated Area (DLI!)
    parts.append(box(18, 18, 606, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(txt(42, 52, "PPFD (débit instantané) vs DLI (dose cumulée sur 24 h)", fs=19.5, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "Analogie : PPFD = débit du robinet (µmol/m²/s) · DLI = volume total dans le seau (mol/m²/j).", fs=13.5, fill=INK_SOFT))

    px1, px2, py1, py2 = 96.0, 594.0, 114.0, 444.0
    def gx(h: float) -> float: return px1 + ((h - 5.0) / 16.0) * (px2 - px1)  # 5h..21h
    def gy(p: float) -> float: return py2 - (p / 1000.0) * (py2 - py1)       # 0..1000 µmol/m²/s

    for pv in [200, 400, 600, 800, 1000]:
        y = gy(pv)
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px1 - 8, y + 4.5, str(pv), fs=12.5, fill=INK_SOFT, anchor="end"))
    for hv in [6, 9, 12, 15, 18, 20]:
        x = gx(hv)
        parts.append(txt(x, py2 + 22, f"{hv} h", fs=12.5, fill=INK_SOFT, anchor="middle"))

    # Smooth bell curve of spring sun PPFD (peak ~850 µmol/m²/s at 13h) + LED flat bar (~240 µmol/m²/s x 16h = 13.8 mol)
    hs = [6.0 + k * 0.25 for k in range(57)]
    sun_pts = [(gx(h), gy(max(0.0, 860.0 * math.sin(math.pi * (h - 6.0) / 14.0) ** 1.35))) for h in hs]
    poly_sun = f"M {gx(6):.1f},{py2:.1f} " + " ".join(f"L {x:.1f},{y:.1f}" for x, y in sun_pts) + f" L {gx(20):.1f},{py2:.1f} Z"
    parts.append(f'<path d="{poly_sun}" fill="{OCHRE_LT}" opacity="0.72"/>')
    parts.append(f'<path d="{curve_path(sun_pts)}" fill="none" stroke="{OCHRE}" stroke-width="3.6"/>')

    # Nursery LED flat rectangle: 240 µmol/m²/s for 16 h = 13.8 mol/m²/j!
    parts.append(f'<rect x="{gx(6):.1f}" y="{gy(240):.1f}" width="{gx(20)-gx(6):.1f}" height="{py2-gy(240):.1f}" fill="{GREEN_LT}" opacity="0.78" stroke="{GREEN}" stroke-width="2.4" stroke-dasharray="7 4"/>')
    parts.append(txt(gx(13), gy(540), "Aire sous la courbe = DLI", fs=16.5, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(gx(13), gy(470), "(soleil printemps ≈ 20–25 mol/m²/j)", fs=13, fill=UMBER, weight="600", anchor="middle"))
    parts.append(txt(gx(13), gy(118), "LED pépinière : 240 µmol/m²/s × 16 h = 13,8 mol/m²/j ✓", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<text x="34" y="{(py1+py2)/2:.1f}" text-anchor="middle" transform="rotate(-90 34 {(py1+py2)/2:.1f})" font-family="{SANS}" font-size="13.5" font-weight="700" fill="{INK}">PPFD (µmol/m²/s · PAR 400–700 nm)</text>')

    # Formula card at bottom of left panel
    parts.append(box(42, 492, 558, 128, fill=CREAM, stroke=OCHRE, sw=1.5, rx=10))
    parts.append(txt(321, 524, "Formule de conversion directe :", fs=15.5, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(321, 556, "DLI (mol/m²/j)  =  PPFD  ×  Heures d'éclairage  ×  0,0036", fs=16.5, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(321, 586, "Exemple : 220 µmol/m²/s pendant 15 h  →  220 × 15 × 0,0036  =  11,9 mol/m²/j", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(321, 608, "(3 600 s/h ÷ 1 000 000 µmol/mol = 0,0036)", fs=12.5, fill=INK_SOFT, anchor="middle"))

    # Right panel: Seedling Quality Gauge by DLI
    parts.append(box(640, 18, 342, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(811, 52, "Effet du DLI sur les plants", fs=19.5, fill=GREEN, weight="700", anchor="middle", serif=True))

    bands = [
        ("< 6 mol/m²/j", "Rebord fenêtre hiver", "Plant ÉTIOLÉ qui file : tige longue, pâle et fragile.", TERRA, TERRA_LT, "spindly"),
        ("10 – 14 mol/m²/j", "Objectif pépinière ✓", "Plant TRAPU, vert foncé, tige courte et solide.", GREEN, GREEN_LT, "sturdy"),
        ("20 – 40 mol/m²/j", "Plein soleil été", "Fructification optimale (tomates, courges, maïs).", OCHRE, OCHRE_LT, "sun"),
    ]
    for i, (rng, place, desc, col, bg, kind) in enumerate(bands):
        by = 82 + i * 182
        parts.append(box(662, by, 298, 164, fill=bg, stroke=col, sw=1.8, rx=10))
        parts.append(pill(811, by + 26, rng, col, "#FFFDF8", fs=14.5, w=178, h=28))
        parts.append(txt(811, by + 56, place, fs=14, fill=col, weight="700", anchor="middle"))
        # Mini seedling icon left of description
        if kind == "spindly":
            parts.append(f'<path d="M 698,{by+142} Q 708,{by+108} 694,{by+82}" fill="none" stroke="{TERRA}" stroke-width="2.5"/>')
            parts.append(f'<ellipse cx="688" cy="{by+80}" rx="7" ry="4" fill="#D5DEC2" stroke="{TERRA}"/>')
            parts.append(f'<ellipse cx="702" cy="{by+80}" rx="7" ry="4" fill="#D5DEC2" stroke="{TERRA}"/>')
        elif kind == "sturdy":
            parts.append(f'<line x1="698" y1="{by+142}" x2="698" y2="{by+104}" stroke="{GREEN}" stroke-width="5" stroke-linecap="round"/>')
            parts.append(leaf_icon(684, by + 102, 0.58, -45, "#B6D8B9", GREEN))
            parts.append(leaf_icon(712, by + 102, 0.58, 45, "#B6D8B9", GREEN))
        else:
            parts.append(sun_icon(698, by + 112, r=14, color=OCHRE))
        words, lns, cur = desc.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 25:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(736, by + 88, lns, fs=13.2, lh=19, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Repère semis intérieur :",
            "en février, la lumière derrière une vitre descend sous 3–4 mol/m²/j → lampe LED horticole ou couche froide !",
            "Daily Light Integral",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_eliciteur() -> str:
    parts = []
    # Main 3-step Cellular Defense Signal Transduction Diagram inside leaf!
    parts.append(box(18, 18, 964, 466, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 50, "Un éliciteur ne tue PAS le champignon : il réveille les défenses de la plante !", fs=19.5, fill=GREEN, weight="700", serif=True))

    # Step 1: Natural elicitor droplet landing on leaf surface
    parts.append(box(38, 78, 272, 382, fill=SLATE_LT, stroke=SLATE, sw=1.7, rx=11))
    parts.append(pill(174, 108, "1 · SIGNAL PRÉVENTIF", SLATE, "#FFFDF8", fs=14, w=206, h=28))
    # Leaf cuticle layer + droplets
    parts.append(f'<rect x="64" y="232" width="220" height="86" rx="8" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(txt(174, 280, "Épiderme foliaire", fs=14.5, fill=GREEN, weight="700", anchor="middle"))
    for dx, dy in [(116, 174), (174, 158), (232, 178)]:
        parts.append(f'<path d="M {dx},{dy-14} Q {dx+11},{dy+2} {dx},{dy+12} Q {dx-11},{dy+2} {dx},{dy-14} Z" fill="{SLATE_MID}" stroke="{SLATE}" stroke-width="1.6"/>')
    parts.append(arrow(174, 198, 174, 228, SLATE, "slate", sw=3))
    parts.append(lines_txt(
        174, 348,
        ["Pulvérisation préventive :", "décoction de prêle (silice),", "extraits d'algues, chitosane", "ou purins végétaux doux."],
        fs=13.5, lh=21, fill=INK, anchor="middle",
    ))

    parts.append(arrow(314, 268, 354, 268, GREEN, "green", sw=4))

    # Step 2: Membrane receptor & cellular alarm cascade
    parts.append(box(360, 78, 280, 382, fill=OCHRE_LT, stroke=OCHRE, sw=1.7, rx=11))
    parts.append(pill(500, 108, "2 · ALERTE CELLULAIRE", OCHRE, "#FFFDF8", fs=14, w=214, h=28))
    # Magnified plant cell with membrane receptors & nucleus signal
    parts.append(box(392, 148, 216, 172, fill="#FFFDF8", stroke=OCHRE, sw=3.2, rx=18))
    # Y-shaped receptor at top membrane
    parts.append(f'<path d="M 488,136 L 500,152 L 512,136 M 500,152 L 500,174" fill="none" stroke="{TERRA}" stroke-width="3.2" stroke-linecap="round"/>')
    parts.append(f'<circle cx="500" cy="134" r="6" fill="{SLATE}"/>')
    parts.append(arrow(500, 180, 500, 224, OCHRE, "ochre", sw=3, dash="4 3"))
    parts.append(f'<ellipse cx="500" cy="264" rx="54" ry="30" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(txt(500, 262, "Noyau cellulaire", fs=13, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(500, 280, "Gènes défense ON", fs=12, fill=INK_SOFT, anchor="middle"))
    parts.append(lines_txt(
        500, 348,
        ["Les récepteurs détectent", "le « faux signal » d'attaque :", "la plante active ses voies", "hormonales d'auto-défense !"],
        fs=13.5, lh=21, fill=INK, anchor="middle",
    ))

    parts.append(arrow(644, 268, 684, 268, GREEN, "green", sw=4))

    # Step 3: Thickened Silica Wall + Phytoalexins blocking fungal spore!
    parts.append(box(690, 78, 272, 382, fill=GREEN_LT, stroke=GREEN, sw=2.0, rx=11))
    parts.append(pill(826, 108, "3 · PAROIS RENFORCÉES ✓", GREEN, "#FFFDF8", fs=14, w=224, h=28))
    # Thickened armored cell wall
    parts.append(box(716, 226, 220, 92, fill="#C7E0C9", stroke=GREEN, sw=7, rx=10))
    parts.append(txt(826, 264, "Paroi épaissie", fs=15, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(826, 286, "(silice + lignine + callose)", fs=12.8, fill=INK, anchor="middle"))
    # Fungal spore bouncing off!
    parts.append(f'<circle cx="786" cy="166" r="14" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2"/>')
    parts.append(txt(786, 171, "Spore", fs=10, fill=TERRA, weight="700", anchor="middle"))
    parts.append(f'<path d="M 796,178 L 824,218 L 866,174" fill="none" stroke="{TERRA}" stroke-width="2.8" marker-end="url(#arr-terra)"/>')
    parts.append(txt(892, 168, "Bloquée !", fs=13, fill=TERRA, weight="700", anchor="middle"))
    parts.append(lines_txt(
        826, 348,
        ["Armure physique + molécules", "antifongiques naturelles", "(phytoalexines) : la spore", "peine à pénétrer la feuille."],
        fs=13.5, lh=21, fill=INK, anchor="middle",
    ))

    # Bottom contrast bar: Préventif vs Curatif
    parts.append(box(18, 500, 964, 142, fill=CARD, stroke=OCHRE, sw=1.6))
    parts.append(box(38, 518, 450, 106, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=9))
    parts.append(txt(56, 546, "✓ Quand l'utiliser : EN PRÉVENTIF", fs=15.5, fill=GREEN, weight="700"))
    parts.append(txt(56, 574, "Avant les épisodes humides (mildiou, oïdium, cloque) :", fs=13.8, fill=INK))
    parts.append(txt(56, 598, "la plante a besoin de 2 à 5 jours pour bâtir son armure.", fs=13.8, fill=INK_SOFT))

    parts.append(box(512, 518, 450, 106, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=9))
    parts.append(txt(530, 546, "✗ Ce qu'il ne fait PAS : CURATIF", fs=15.5, fill=TERRA, weight="700"))
    parts.append(txt(530, 574, "Une fois le champignon installé dans les tissus,", fs=13.8, fill=INK))
    parts.append(txt(530, 598, "un éliciteur seul ne guérit pas la feuille malade.", fs=13.8, fill=INK_SOFT))

    parts.append(
        takeaway_bar(
            656,
            "Synonyme officiel :",
            "SDP (Stimulateur de Défenses des Plantes) — ex. décoction de prêle des champs (Equisetum arvense).",
            "Biocontrôle préventif",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_enzyme() -> str:
    parts = []
    # Top split: Two catalytic functions (Découpe vs Assemblage) — reusable biocatalyst!
    parts.append(box(18, 18, 474, 376, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(255, 48, "1 · DÉCOUPE (digestion / humus)", GREEN, GREEN_LT, fs=14.5, w=322, h=30))
    parts.append(txt(255, 84, "Ex. microbes du sol digérant paille & bois", fs=13.8, fill=INK_SOFT, anchor="middle"))

    # Visual Lock-and-Key Split Diagram
    # Long substrate chain (2 pieces joined)
    parts.append(f'<rect x="52" y="130" width="54" height="32" rx="6" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2"/>')
    parts.append(f'<rect x="106" y="130" width="54" height="32" rx="6" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2"/>')
    parts.append(txt(106, 151, "Cellulose", fs=13, fill=UMBER, weight="700", anchor="middle"))
    # Pac-man / notched enzyme docking below
    parts.append(f'<path d="M 62,218 A 48,40 0 1,0 150,218 L 134,198 L 106,216 L 78,198 Z" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(txt(106, 250, "Enzyme", fs=14, fill=GREEN, weight="700", anchor="middle"))

    parts.append(arrow(176, 196, 224, 196, GREEN, "green", sw=3.6))

    # Separated small molecules + intact reusable enzyme!
    parts.append(f'<rect x="244" y="122" width="66" height="32" rx="6" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(txt(277, 143, "Sucre", fs=13, fill=GREEN, weight="700", anchor="middle"))
    parts.append(f'<rect x="332" y="122" width="112" height="32" rx="6" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(txt(388, 143, "Pré-humus", fs=13, fill=GREEN, weight="700", anchor="middle"))
    parts.append(f'<path d="M 294,218 A 48,40 0 1,0 382,218 L 366,198 L 338,216 L 310,198 Z" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(txt(338, 250, "Intacte !", fs=14, fill=GREEN, weight="700", anchor="middle"))

    parts.append(lines_txt(
        255, 316,
        ["Protéine catalyseur : accélère 1 million ×", "une réaction précise, puis recommence", "sans jamais être consommée !"],
        fs=13.8, lh=21, fill=INK, anchor="middle",
    ))

    # Right: Assembly (anabolism)
    parts.append(box(508, 18, 474, 376, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(pill(745, 48, "2 · ASSEMBLAGE (croissance végétale)", SLATE, SLATE_LT, fs=14.5, w=348, h=30))
    parts.append(txt(745, 84, "Ex. photosynthèse & réserves des graines", fs=13.8, fill=INK_SOFT, anchor="middle"))

    parts.append(f'<circle cx="576" cy="144" r="24" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2"/>')
    parts.append(txt(576, 149, "CO₂", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(f'<circle cx="634" cy="144" r="24" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2"/>')
    parts.append(txt(634, 149, "H₂O", fs=13.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(f'<path d="M 560,218 A 48,40 0 1,0 648,218 L 632,198 L 604,216 L 576,198 Z" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2.4"/>')
    parts.append(txt(604, 250, "RuBisCO", fs=13.5, fill=SLATE, weight="700", anchor="middle"))

    parts.append(arrow(676, 196, 724, 196, SLATE, "slate", sw=3.6))

    parts.append(box(744, 122, 206, 44, fill=GREEN_LT, stroke=GREEN, sw=2, rx=10))
    parts.append(txt(847, 150, "Sucres & Amidon", fs=15.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(f'<path d="M 804,218 A 48,40 0 1,0 892,218 L 876,198 L 848,216 L 820,198 Z" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="2.4"/>')
    parts.append(txt(848, 250, "Intacte !", fs=14, fill=SLATE, weight="700", anchor="middle"))

    parts.append(lines_txt(
        745, 316,
        ["Chaque enzyme a une forme 3D unique", "(clé ↔ serrure) : les oligo-éléments (Fe,", "Zn, Mg, Mn) servent souvent de déclic."],
        fs=13.8, lh=21, fill=INK, anchor="middle",
    ))

    # Bottom panel: Temperature & Vegetable Blanching before Freezing!
    parts.append(box(18, 412, 964, 230, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(txt(42, 446, "Sensibilité à la chaleur : pourquoi BLANCHIR les légumes avant congélation ?", fs=19, fill=TERRA, weight="700", serif=True))

    # 3 thermal enzyme states left -> right
    states = [
        (42, 286, "Froid (−18 °C sans blanchir)", "Enzymes RALENTIES mais vivantes", "Légume jaunit, perd goût & vitamines", SLATE, SLATE_LT),
        (356, 288, "Vie active (15 – 40 °C)", "Forme 3D repliée · activité maximale", "Digestion sol, germination, maturation", GREEN, GREEN_LT),
        (672, 286, "Blanchiment (95 – 100 °C · 2 min)", "Protéine DÉNATURÉE (dépliée !)", "Enzymes stoppées → couleur & goût figés ✓", TERRA, TERRA_LT),
    ]
    for sx, sw, t1, t2, t3, col, bg in states:
        parts.append(box(sx, 470, sw, 150, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(sx + sw / 2, 500, t1, fs=14.8, fill=col, weight="700", anchor="middle"))
        # Small folded vs unfolded protein icon
        if "100 °C" in t1:
            parts.append(f'<path d="M {sx+90},536 Q {sx+120},516 {sx+144},536 T {sx+198},536" fill="none" stroke="{TERRA}" stroke-width="3.5" stroke-linecap="round"/>')
        else:
            parts.append(f'<circle cx="{sx+sw/2}" cy="536" r="18" fill="#FFFDF8" stroke="{col}" stroke-width="2.5"/>')
            parts.append(txt(sx + sw / 2, 541, "3D", fs=12.5, fill=col, weight="700", anchor="middle"))
        parts.append(txt(sx + sw / 2, 578, t2, fs=13.2, fill=INK, weight="700", anchor="middle"))
        parts.append(txt(sx + sw / 2, 602, t3, fs=12.4, fill=INK_SOFT, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Au potager & en cuisine :",
            "les enzymes font vivre le sol et germer la graine — et se désactivent 2 min à l'eau bouillante avant congélation.",
            "Catalyseur biologique",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_espece_gregaire() -> str:
    parts = []
    # Left panel: Isolated animal = chronic stress!
    parts.append(box(18, 18, 354, 624, fill=TERRA_LT, stroke=TERRA, sw=2.0))
    parts.append(pill(195, 50, "✗  JAMAIS SEUL !", TERRA, "#FFFDF8", fs=15.5, w=206, h=32))
    parts.append(txt(195, 88, "Isolement = souffrance biologique", fs=14.5, fill=TERRA, weight="700", anchor="middle"))

    # Lone stressed sheep silhouette inside warning rings
    parts.append(f'<circle cx="195" cy="236" r="88" fill="none" stroke="{TERRA}" stroke-width="2" stroke-dasharray="6 5" opacity="0.5"/>')
    parts.append(f'<circle cx="195" cy="236" r="58" fill="#FFFDF8" stroke="{TERRA}" stroke-width="2.2"/>')
    parts.append(f'<ellipse cx="188" cy="238" rx="22" ry="14" fill="{CREAM}" stroke="{TERRA}" stroke-width="2.4"/>')
    parts.append(f'<ellipse cx="215" cy="234" rx="9" ry="7" fill="{TERRA}"/>')
    parts.append(f'<line x1="176" y1="252" x2="175" y2="268" stroke="{TERRA}" stroke-width="3.5"/>')
    parts.append(f'<line x1="196" y1="252" x2="197" y2="268" stroke="{TERRA}" stroke-width="3.5"/>')
    parts.append(txt(195, 166, "Stress · vigilance constante", fs=13, fill=TERRA, weight="700", anchor="middle"))

    parts.append(box(40, 352, 310, 266, fill="#FFFDF8", stroke=TERRA, sw=1.4, rx=10))
    parts.append(txt(60, 384, "Effets de la solitude forcée :", fs=15.5, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        60, 414,
        [
            "• Cortisol chronique élevé (stress)",
            "• Impossibilité de dormir serein",
            "  (aucun guetteur dans le groupe)",
            "• Baisse d'immunité & amaigrissement",
            "• Fugues répétées, bêlements continus",
            "  ou troubles du comportement.",
            "",
            "Une chèvre ou un âne seul « pour",
            "tondre » est une maltraitance !",
        ],
        fs=13.6, lh=21.5, fill=INK,
    ))

    # Right panel: Balanced Social Groups by Species!
    parts.append(box(390, 18, 592, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(686, 50, "✓  EFFECTIFS MINIMUMS EN ÉLEVAGE FAMILIAL", GREEN, GREEN_LT, fs=14.5, w=392, h=32))

    groups = [
        ("Poules & canards", "≥ 2 à 3 individus", "Hiérarchie apaisée, bains de poussière et alerte prédateur partagée.", 3, OCHRE, OCHRE_LT),
        ("Brebis & chèvres", "≥ 2 à 3 (idéal ≥ 5)", "Instinct de troupeau très fort : se rassurent et pâturent ensemble.", 4, GREEN, GREEN_LT),
        ("Chevaux & ânes", "≥ 2 congénères", "Toilettage mutuel (allogrooming) et repos alterné debout / couché.", 2, UMBER, UMBER_LT),
        ("Porcs & lapins*", "Vie sociale adaptée", "Porcs très sociaux (≥ 2) ; *lapins adultes mâles séparés (territoriaux).", 2, SLATE, SLATE_LT),
    ]
    for i, (sp, min_s, desc, cnt, col, bg) in enumerate(groups):
        gy = 86 + i * 134
        parts.append(box(414, gy, 544, 118, fill=bg, stroke=col, sw=1.6, rx=11))
        # Group icons (cnt small colored circles representing herd buddies)
        for k in range(cnt):
            bx = 446 + k * 24
            parts.append(f'<circle cx="{bx}" cy="{gy+44}" r="11" fill="#FFFDF8" stroke="{col}" stroke-width="2.2"/>')
            parts.append(f'<circle cx="{bx}" cy="{gy+44}" r="4.5" fill="{col}"/>')
        parts.append(txt(556, gy + 42, sp, fs=18, fill=col, weight="700", serif=True))
        parts.append(pill(862, gy + 36, min_s, col, "#FFFDF8", fs=13.5, w=164, h=28))
        parts.append(txt(434, gy + 88, desc, fs=13.8, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Bien-être animal :",
            "toujours adopter les espèces grégaires AU MINIMUM par paire de même espèce (un mouton ≠ un cheval).",
            "Éthologie de la ferme",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_hybride_f1() -> str:
    parts = []
    # Full Mendelian P1 x P2 -> F1 -> F2 Segregation Schematic!
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Croisement classique (≠ OGM) : vigueur en F1, disjonction en F2 !", fs=20, fill=INK, weight="700", serif=True))
    parts.append(pill(872, 44, "F1 ≠ OGM !", SLATE, SLATE_LT, fs=14, w=124, h=28))

    # Row 1: Parents P1 x P2
    parts.append(box(104, 76, 316, 112, fill=SLATE_LT, stroke=SLATE, sw=1.8, rx=12))
    parts.append(txt(262, 108, "Lignée pure A  (AA bb)", fs=17.5, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(262, 134, "Ex. très résistante aux maladies", fs=13.8, fill=INK, anchor="middle"))
    parts.append(txt(262, 158, "mais petits fruits peu sucrés", fs=13.2, fill=INK_SOFT, anchor="middle"))

    parts.append(txt(500, 140, "×", fs=36, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(500, 166, "Pollinisation", fs=12, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(500, 181, "manuelle", fs=12, fill=OCHRE, weight="700", anchor="middle"))

    parts.append(box(580, 76, 316, 112, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=12))
    parts.append(txt(738, 108, "Lignée pure B  (aa BB)", fs=17.5, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(738, 134, "Ex. gros fruits très savoureux", fs=13.8, fill=INK, anchor="middle"))
    parts.append(txt(738, 158, "mais sensible au mildiou", fs=13.2, fill=INK_SOFT, anchor="middle"))

    # Converging arrows to F1
    parts.append(arrow(320, 190, 440, 232, GREEN, "green", sw=3.2))
    parts.append(arrow(680, 190, 560, 232, GREEN, "green", sw=3.2))

    # Row 2: F1 Generation (100% uniform vigorous hybrids!)
    parts.append(box(122, 238, 756, 136, fill=GREEN_LT, stroke=GREEN, sw=2.4, rx=14))
    parts.append(txt(500, 270, "Génération F1  (Aa Bb) — 100 % homogène & vigoureuse (hétérosis)", fs=18, fill=GREEN, weight="700", anchor="middle", serif=True))
    # 5 identical vigorous tomato icons!
    for k in range(5):
        tx = 204 + k * 148
        parts.append(f'<circle cx="{tx}" cy="316" r="22" fill="{TERRA}" opacity="0.88" stroke="{INK}" stroke-width="1.6"/>')
        parts.append(f'<path d="M {tx-8},294 L {tx},300 L {tx+8},294 M {tx},288 L {tx},300" fill="none" stroke="{GREEN}" stroke-width="2.4" stroke-linecap="round"/>')
    parts.append(txt(500, 360, "Tous les plants cumulent résistance + saveur + calibres identiques ✓", fs=14, fill=INK, weight="700", anchor="middle"))

    # Down arrow: If you save F1 seeds -> F2!
    parts.append(arrow(500, 376, 500, 424, TERRA, "terra", sw=3.8))
    parts.append(pill(674, 400, "Si on resème les graines récoltées sur F1 :", TERRA, TERRA_LT, fs=13.5, w=304, h=26))

    # Row 3: F2 Generation (Segregation — messy diverse plants!)
    parts.append(box(42, 432, 916, 190, fill=TERRA_LT, stroke=TERRA, sw=1.8, rx=14))
    parts.append(txt(500, 464, "Génération F2 — Disjonction des caractères (ne reproduit PAS fidèlement la F1 !)", fs=18, fill=TERRA, weight="700", anchor="middle", serif=True))

    f2_fruits = [
        (164, 14, "#D9944A", "aa bb", "Petit & sensible"),
        (332, 24, TERRA, "AA BB", "Gros & résistant"),
        (500, 18, "#C75A44", "Aa bb", "Moyen peu goûteux"),
        (668, 12, "#8EA362", "aa Bb", "Tardif & petit"),
        (836, 20, "#B86E34", "AA bb", "Fade mais robuste"),
    ]
    for fx, fr, fcol, geno, lbl in f2_fruits:
        parts.append(f'<circle cx="{fx}" cy="524" r="{fr}" fill="{fcol}" stroke="{INK}" stroke-width="1.8"/>')
        parts.append(txt(fx, 566, geno, fs=13, fill=INK, weight="700", anchor="middle"))
        parts.append(txt(fx, 586, lbl, fs=12.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(500, 610, "→ Impose de racheter des graines F1 chaque année (contrairement aux variétés population reproductibles).", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Autonomie semencière :",
            "les hybrides F1 sont autorisés en bio (hors CMS), mais seules les variétés population se ressèment fidèlement.",
            "Génétique mendélienne",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_ivermectine() -> str:
    parts = []
    # Top Excretion Timeline (2 to 4 weeks active in dung!)
    parts.append(box(18, 18, 964, 134, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(txt(42, 50, "Excrétion active dans les crottins pendant 2 à 4 semaines après traitement", fs=19.5, fill=TERRA, weight="700", serif=True))

    parts.append(f'<rect x="42" y="72" width="144" height="36" rx="7" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="1.6"/>')
    parts.append(txt(114, 95, "J0 · Vermifuge", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(arrow(190, 90, 224, 90, TERRA, "terra", sw=3))
    parts.append(f'<rect x="230" y="72" width="490" height="36" rx="7" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2.2"/>')
    parts.append(txt(475, 95, "Semaines 1 à 4 : crottins & bouses TOXIQUES pour la faune du sol !", fs=14.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(arrow(724, 90, 758, 90, OCHRE, "ochre", sw=3))
    parts.append(f'<rect x="764" y="72" width="194" height="36" rx="7" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.6"/>')
    parts.append(txt(861, 95, "Persiste des mois au sol", fs=13.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(42, 132, "Famille des lactones macrocycliques (avermectines) : > 80 % de la molécule ressort intacte dans les excréments.", fs=13.5, fill=INK_SOFT))

    # Bottom Split Cutaway: Healthy Dung Pat vs Ivermectin Dung Pat!
    # Left: Healthy Dung Ecosystem
    parts.append(box(18, 168, 474, 474, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(255, 198, "✓  CROTTIN SAIN (sans ivermectine)", GREEN, GREEN_LT, fs=14.5, w=322, h=30))

    # Ground line + dung mound + beetle burrows
    parts.append(f'<rect x="40" y="346" width="430" height="162" rx="8" fill="#C7AD8B" stroke="{INK}" stroke-width="1.6"/>')
    parts.append('<rect x="40" y="346" width="430" height="162" fill="url(#hatch-soil)"/>')
    parts.append(f'<path d="M 140,346 Q 150,272 255,272 Q 360,272 370,346 Z" fill="#8B6843" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(255, 320, "Bouse vite recyclée", fs=14, fill="#FFFDF8", weight="700", anchor="middle"))

    # Tunnels dug by dung beetles & worms
    for tx in [176, 255, 334]:
        parts.append(f'<path d="M {tx},346 Q {tx-12},400 {tx+6},468" fill="none" stroke="#6E4F2F" stroke-width="10" stroke-linecap="round"/>')
        parts.append(f'<circle cx="{tx+4}" cy="468" r="10" fill="#8B6843" stroke="{INK}" stroke-width="1.4"/>')
    # Stylized dung beetle icons
    for bx, by in [(162, 260), (344, 258)]:
        parts.append(f'<ellipse cx="{bx}" cy="{by}" rx="12" ry="8" fill="#3B342D" stroke="{GREEN}" stroke-width="1.6"/>')
        parts.append(f'<circle cx="{bx+11}" cy="{by}" r="5" fill="#3B342D"/>')
    parts.append(txt(162, 242, "Bousiers", fs=12.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(344, 242, "Collemboles", fs=12.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(255, 496, "Enfouie en quelques jours → humus & aération ✓", fs=13.5, fill="#FFFDF8", weight="700", anchor="middle"))

    parts.append(box(40, 524, 430, 100, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=8))
    parts.append(lines_txt(
        58, 550,
        [
            "• Les bousiers, larves coprophages, collemboles et",
            "  nématodes recyclent l'azote et aèrent la prairie.",
            "• Les œufs de parasites sont détruits en profondeur.",
        ],
        fs=13.5, lh=22, fill=INK,
    ))

    # Right: Contaminated Dung Ecosystem
    parts.append(box(508, 168, 474, 474, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(745, 198, "✗  CROTTIN CONTAMINÉ (ivermectine)", TERRA, TERRA_LT, fs=14.5, w=332, h=30))

    parts.append(f'<rect x="530" y="346" width="430" height="162" rx="8" fill="#C9B9A3" stroke="{INK}" stroke-width="1.6"/>')
    # Hard dry persistent dung pat sitting UNDIGESTED on surface
    parts.append(f'<path d="M 622,346 Q 634,264 745,264 Q 856,264 868,346 Z" fill="#6F5943" stroke="{TERRA}" stroke-width="2.6"/>')
    parts.append(txt(745, 304, "Bouse momifiée", fs=15, fill="#FFFDF8", weight="700", anchor="middle"))
    parts.append(txt(745, 326, "(reste intacte des mois !)", fs=12.5, fill=TERRA_LT, anchor="middle"))

    # Crossed-out dead beetles/soil fauna
    for bx, by, lbl in [(610, 412, "Bousiers ✗"), (745, 412, "Collemboles ✗"), (878, 412, "Nématodes ✗")]:
        parts.append(box(bx - 56, by - 20, 112, 40, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=7))
        parts.append(txt(bx, by + 5, lbl, fs=13, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(745, 482, "Sol sous-jacent mort, pâture souillée (refus d'herbe)", fs=13.2, fill=TERRA, weight="700", anchor="middle"))

    parts.append(box(530, 524, 430, 100, fill=OCHRE_LT, stroke=OCHRE, sw=1.4, rx=8))
    parts.append(lines_txt(
        548, 550,
        [
            "✓ Alternatives durables : vermifuger uniquement sur",
            "  score FAMACHA / coproscopie ; privilégier molécules",
            "  moins écotoxiques ; garder en box 48–72 h si traité.",
        ],
        fs=13.5, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Fumier de cheval au potager :",
            "vérifier la date du dernier vermifuge avant de récupérer du crottin frais (éviter dans les 4 semaines !).",
            "Écotoxicologie du sol",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_parthenogenese() -> str:
    parts = []
    # Top-left: Exponential Spring Aphid Multiplication Diagram + Curve!
    parts.append(box(18, 18, 608, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Explosion démographique sans fécondation (pucerons au printemps)", fs=19.5, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "1 femelle fondatrice donne des clones directs vivipares, déjà gestants !", fs=14, fill=INK_SOFT))

    # Visual cloning tree at top (J0 -> J7 -> J14)
    parts.append(box(42, 96, 560, 134, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=10))
    # J0: 1 female
    parts.append(f'<circle cx="102" cy="164" r="18" fill="{GREEN}" stroke="{INK}" stroke-width="1.8"/>')
    parts.append(txt(102, 169, "♀", fs=18, fill="#fff", weight="700", anchor="middle"))
    parts.append(txt(102, 206, "J0 : 1 femelle", fs=13, fill=INK, weight="700", anchor="middle"))
    parts.append(arrow(126, 164, 186, 164, OCHRE, "ochre", sw=2.6))
    parts.append(txt(156, 152, "0 mâle", fs=11.5, fill=OCHRE, weight="700", anchor="middle"))
    # J10: cluster of 5 clones
    for cx, cy in [(226, 146), (254, 146), (212, 174), (240, 174), (268, 174)]:
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="11" fill="{GREEN_MID}" stroke="{INK}" stroke-width="1.3"/>')
    parts.append(txt(240, 206, "J10 : ~50 clones", fs=13, fill=INK, weight="700", anchor="middle"))
    parts.append(arrow(288, 164, 344, 164, TERRA, "terra", sw=3))
    # J20: dense swarm
    for r in range(3):
        for c in range(7):
            parts.append(f'<circle cx="{366 + c * 18}" cy="{134 + r * 20}" r="6.5" fill="{TERRA}" opacity="0.82"/>')
    parts.append(txt(420, 206, "J20 : ~2 500 → J30 : > 50 000 !", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    # Bottom predator-prey curve inside left panel!
    px1, px2, py1, py2 = 82.0, 594.0, 266.0, 566.0
    def gx(t: float) -> float: return px1 + (t / 45.0) * (px2 - px1)
    def gy(n: float) -> float: return py2 - (n / 100.0) * (py2 - py1)

    for day in [0, 10, 20, 30, 40]:
        x = gx(day)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(x, py2 + 22, f"J{day}", fs=12.5, fill=INK_SOFT, anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(px1 - 8, py1 + 6, "Effectif", fs=12.5, fill=INK_SOFT, weight="700", anchor="end"))

    # Aphid boom-and-bust curve (terracotta)
    aphid_pts = [(gx(t), gy(v)) for t, v in [(0, 2), (8, 8), (14, 24), (19, 62), (23, 94), (26, 78), (30, 38), (35, 14), (42, 6)]]
    # Auxiliaries lagging slightly behind (forest green)
    aux_pts = [(gx(t), gy(v)) for t, v in [(0, 1), (10, 3), (17, 12), (22, 34), (27, 74), (31, 82), (36, 46), (42, 18)]]

    parts.append(f'<path d="{curve_path(aphid_pts)}" fill="none" stroke="{TERRA}" stroke-width="3.8"/>')
    parts.append(f'<path d="{curve_path(aux_pts)}" fill="none" stroke="{GREEN}" stroke-width="3.6" stroke-dasharray="7 4"/>')

    parts.append(pill(gx(21), gy(95), "Pic pucerons (parthénogenèse)", TERRA, TERRA_LT, fs=13, w=216, h=26))
    parts.append(pill(gx(33), gy(84), "Arrivée coccinelles & syrphes !", GREEN, GREEN_LT, fs=13, w=224, h=26))
    parts.append(txt(338, py2 + 48, "Temps après réveil printanier (jours) — autorégulation naturelle en ~15 jours", fs=13.2, fill=INK_SOFT, anchor="middle"))

    # Right panel: Ecological strategy & Autumn sexual cycle
    parts.append(box(642, 18, 340, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(812, 54, "Stratégie biologique", fs=20, fill=GREEN, weight="700", anchor="middle", serif=True))

    cards = [
        ("Printemps & été : clones 100 % ♀", "Pas de temps perdu à chercher un mâle : la population colonise très vite les jeunes pousses tendres.", OCHRE, OCHRE_LT),
        ("Automne : retour du sexe (♂ + ♀)", "Quand les jours raccourcissent, des mâles naissent → ponte d'œufs d'hiver résistants au gel + brassage génétique.", SLATE, SLATE_LT),
        ("Réflexe jardinier sol vivant", "Ne PAS pulvériser d'insecticide ! Laisser 10–15 jours : larves de coccinelles (100 pucerons/j), syrphes et chrysopes nettoient la colonie.", GREEN, GREEN_LT),
    ]
    for i, (t1, t2, col, bg) in enumerate(cards):
        cy = 82 + i * 182
        parts.append(box(662, cy, 300, 164, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(680, cy + 32, t1, fs=15.5, fill=col, weight="700", serif=True))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 36:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(680, cy + 60, lns, fs=13.6, lh=20.5, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Étymologie :",
            "du grec parthenos (vierge) + genesis (naissance) — reproduction directe à partir d'un ovule non fécondé.",
            "Biologie des insectes",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_porosite() -> str:
    parts = []
    # Left panel: Exact 50% Solid / 50% Pore Volume Donut Chart!
    parts.append(box(18, 18, 494, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(265, 52, "Composition volumique d'un sol vivant idéal", fs=19.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(265, 76, "La moitié du volume d'une bonne terre… c'est du VIDE !", fs=14, fill=INK_SOFT, anchor="middle"))

    # Exact SVG pie/donut slices centered at (265, 290), R=148, r_in=62
    cx, cy, R, r_in = 265.0, 292.0, 146.0, 58.0

    def arc_slice(a1_deg: float, a2_deg: float, fill: str, stroke: str) -> str:
        a1, a2 = math.radians(a1_deg - 90), math.radians(a2_deg - 90)
        large = 1 if (a2_deg - a1_deg) > 180 else 0
        x1, y1 = cx + R * math.cos(a1), cy + R * math.sin(a1)
        x2, y2 = cx + R * math.cos(a2), cy + R * math.sin(a2)
        ix1, iy1 = cx + r_in * math.cos(a2), cy + r_in * math.sin(a2)
        ix2, iy2 = cx + r_in * math.cos(a1), cy + r_in * math.sin(a1)
        d = (
            f"M {x1:.1f},{y1:.1f} A {R},{R} 0 {large},1 {x2:.1f},{y2:.1f} "
            f"L {ix1:.1f},{iy1:.1f} A {r_in},{r_in} 0 {large},0 {ix2:.1f},{iy2:.1f} Z"
        )
        return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="2.2"/>'

    # Right half (0..180 deg) = 50% POROSITY: 25% Air (0..90) + 25% Water (90..180)
    # Left half (180..360 deg) = 50% SOLID: 45% Minerals (180..342) + 5% Organic Matter (342..360)
    parts.append(arc_slice(0, 90, "#EEF5F8", SLATE))      # 25% Air
    parts.append(arc_slice(90, 180, "#C7DCE8", SLATE))    # 25% Eau
    parts.append(arc_slice(180, 342, "#DEC8A8", UMBER))   # 45% Minéraux
    parts.append(arc_slice(342, 360, "#7E5D3B", INK))     # 5% Matière organique

    # Center label
    parts.append(txt(cx, cy - 4, "100 %", fs=22, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(txt(cx, cy + 16, "volume", fs=13, fill=INK_SOFT, anchor="middle"))

    # Slice labels cleanly placed inside or adjacent
    parts.append(txt(cx + 72, cy - 52, "25 %", fs=20, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(cx + 72, cy - 32, "AIR (O₂)", fs=13, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(cx + 72, cy + 56, "25 %", fs=20, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(cx + 72, cy + 76, "EAU", fs=13, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(cx - 78, cy + 36, "45 %", fs=21, fill=UMBER, weight="700", anchor="middle", serif=True))
    parts.append(txt(cx - 78, cy + 58, "Minéraux", fs=13.5, fill=UMBER, weight="700", anchor="middle"))
    parts.append(pill(cx - 74, cy - 166, "5 % Humus / MO", UMBER, UMBER_LT, fs=12.5, w=132, h=24))
    parts.append(arrow(cx - 42, cy - 154, cx - 18, cy - 128, UMBER, "umber", sw=2))

    # Bracket highlighting 50% Porosity right half
    parts.append(pill(265, 476, "AIR (25 %) + EAU (25 %) = 50 % POROSITÉ", GREEN, GREEN_LT, fs=14.5, w=364, h=32))

    # Macropores vs Micropores legend
    parts.append(box(40, 510, 450, 114, fill=CREAM, stroke=LINE, sw=1.4, rx=9))
    parts.append(lines_txt(
        58, 538,
        [
            "• Macropores (> 50 µm) : galeries de vers & racines",
            "  → laissent descendre la pluie et entrer l'O₂.",
            "• Micropores (< 50 µm) : éponges entre agrégats",
            "  → retiennent la réserve utile d'eau par capillarité.",
        ],
        fs=13.4, lh=22, fill=INK,
    ))

    # Right panel: Visual Soil Cross-Section — Crumby Living Soil vs Compacted Soil!
    parts.append(box(530, 18, 452, 304, fill=GREEN_LT, stroke=GREEN, sw=1.8))
    parts.append(txt(756, 50, "✓ Sol vivant grumeleux (~50 % pores)", fs=17.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    # Draw dark organic crumbs with air/water gaps between them
    crumbs = [
        (590, 128, 30), (668, 122, 34), (754, 134, 32), (836, 120, 30), (912, 136, 28),
        (618, 198, 32), (706, 206, 28), (792, 198, 34), (886, 204, 30),
        (586, 266, 26), (666, 268, 30), (752, 266, 28), (842, 268, 30), (920, 264, 24),
    ]
    for gx0, gy0, gr in crumbs:
        parts.append(f'<circle cx="{gx0}" cy="{gy0}" r="{gr}" fill="#8C6D4E" stroke="{INK}" stroke-width="1.6"/>')
    # Roots + O2/H2O weaving easily between crumbs
    parts.append(f'<path d="M 710,74 Q 716,154 748,186 Q 730,236 720,298" fill="none" stroke="#FFFDF8" stroke-width="4.5" stroke-linecap="round"/>')
    parts.append(pill(756, 296, "Infiltration rapide · Racines oxygénées ✓", GREEN, "#FFFDF8", fs=13, w=324, h=26))

    parts.append(box(530, 338, 452, 304, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(txt(756, 370, "✗ Sol compacté / tassé (< 30 % pores)", fs=17.5, fill=TERRA, weight="700", anchor="middle", serif=True))
    # Surface puddle running off
    parts.append(f'<rect x="556" y="400" width="400" height="22" rx="6" fill="{SLATE_MID}" opacity="0.72"/>')
    parts.append(txt(756, 416, "Eau stagnante & ruissellement en surface !", fs=13, fill="#FFFDF8", weight="700", anchor="middle"))
    # Dense compacted solid slab with tiny cracks
    parts.append(f'<rect x="556" y="422" width="400" height="148" rx="6" fill="#9E8A76" stroke="{INK}" stroke-width="1.8"/>')
    parts.append('<rect x="556" y="422" width="400" height="148" fill="url(#hatch-concrete)"/>')
    parts.append(txt(756, 496, "Motoculteur excessif / piétinement sol mouillé", fs=14, fill="#FFFDF8", weight="700", anchor="middle"))
    parts.append(txt(756, 520, "→ Asphyxie racinaire, zéro galerie, croûte dure", fs=13, fill=TERRA_LT, anchor="middle"))
    parts.append(pill(756, 610, "Remède : grelinette + paillage + vers de terre", GREEN, "#FFFDF8", fs=13, w=344, h=28))

    parts.append(
        takeaway_bar(
            656,
            "Clé du jardinier :",
            "ne jamais marcher sur les planches cultivées ni travailler une terre argileuse détrempée.",
            "Structure du sol vivant",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_precocite() -> str:
    parts = []
    # Main Seasonal Gantt Timeline: Avril -> Octobre with Autumn Frost Wall!
    parts.append(box(18, 18, 964, 456, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Durée de cycle (semis / plantation → 1ʳᵉ récolte) face au risque de gel", fs=20, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "Exemple sur tomates / courges plantées le 15 mai en climat frais ou d'altitude.", fs=14, fill=INK_SOFT))

    # Months header bar (Mai -> Octobre: 6 months x=220..940 -> 120 px/month)
    months = ["Mai", "Juin", "Juil.", "Août", "Sept.", "Oct."]
    mx0, mw = 220.0, 120.0
    for i, m in enumerate(months):
        x = mx0 + i * mw
        parts.append(f'<rect x="{x:.1f}" y="98" width="{mw:.1f}" height="32" fill="{CREAM}" stroke="{LINE}" stroke-width="1.2"/>')
        parts.append(txt(x + mw / 2, 119, m, fs=14, fill=INK, weight="700", anchor="middle"))
        parts.append(f'<line x1="{x:.1f}" y1="130" x2="{x:.1f}" y2="444" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')

    # Planting date line (15 Mai = mx0 + 60)
    x_plant = mx0 + 60.0
    parts.append(f'<line x1="{x_plant:.1f}" y1="130" x2="{x_plant:.1f}" y2="444" stroke="{GREEN}" stroke-width="2.4"/>')
    parts.append(pill(x_plant, 454, "Plantation 15 mai", GREEN, GREEN_LT, fs=12.5, w=136, h=24))

    # Early autumn frost danger zone (from 20 Sept = mx0 + 4.66*120 = 780 onward!)
    x_frost = mx0 + 4.65 * mw  # ~778
    parts.append(f'<rect x="{x_frost:.1f}" y="130" width="{940 - x_frost:.1f}" height="314" fill="{SLATE_LT}" opacity="0.65"/>')
    parts.append(f'<line x1="{x_frost:.1f}" y1="130" x2="{x_frost:.1f}" y2="444" stroke="{SLATE}" stroke-width="2.6" stroke-dasharray="7 4"/>')
    parts.append(txt(x_frost + 80, 154, "Gelées d'automne", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(x_frost + 80, 172, "(montagne / nord)", fs=12, fill=SLATE, anchor="middle"))

    # 3 Variety Bars
    rows = [
        ("Variété hâtive", "(précoce)", "55–65 j", 2.0, 2.5, GREEN, GREEN_LT, "Ex. Stupice, Glacier · Récolte garantie ✓"),
        ("Variété de saison", "(mi-saison)", "75–85 j", 2.65, 2.0, OCHRE, OCHRE_LT, "Ex. Cœur de Bœuf · Pic d'août–septembre"),
        ("Variété tardive", "(cycle long)", "100–120 j", 3.65, 1.3, TERRA, TERRA_LT, "Ex. Ananas · ⚠ Risque de ne pas mûrir !"),
    ]
    for i, (name, sub, days, grow_m, harv_m, col, bg, note) in enumerate(rows):
        ry = 192 + i * 82
        parts.append(txt(38, ry + 20, name, fs=15.5, fill=col, weight="700", serif=True))
        parts.append(txt(38, ry + 40, sub + " · " + days, fs=13, fill=INK_SOFT, weight="600"))

        gw = grow_m * mw
        hw = min(harv_m * mw, 940.0 - (x_plant + gw))
        # Growth phase bar
        parts.append(f'<rect x="{x_plant:.1f}" y="{ry+4}" width="{gw:.1f}" height="36" rx="6" fill="{CREAM}" stroke="{col}" stroke-width="1.8"/>')
        parts.append(txt(x_plant + gw / 2, ry + 27, f"Croissance ({days})", fs=13, fill=INK_SOFT, weight="600", anchor="middle"))
        # Harvest phase bar
        parts.append(f'<rect x="{x_plant + gw + 2:.1f}" y="{ry+4}" width="{hw:.1f}" height="36" rx="6" fill="{bg}" stroke="{col}" stroke-width="2.2"/>')
        parts.append(txt(x_plant + gw + hw / 2 + 2, ry + 27, "RÉCOLTE", fs=13.5, fill=col, weight="700", anchor="middle"))
        # Note underneath bar
        parts.append(txt(x_plant, ry + 58, note, fs=13, fill=col, weight="600"))

    # Bottom 3-column strategic advice
    parts.append(box(18, 490, 964, 152, fill=CARD, stroke=GREEN, sw=1.6))
    parts.append(txt(42, 522, "Comment jouer sur la précocité pour étaler ses récoltes :", fs=17.5, fill=GREEN, weight="700", serif=True))
    tips = [
        ("Climat frais / altitude", "Miser à 70 % sur des variétés hâtives ou très hâtives pour récolter avant les gelées.", SLATE, SLATE_LT),
        ("Étalement sans ressemer", "Planter le même jour 1 hâtive + 1 mi-saison + 1 tardive = 3 mois de récolte continue.", GREEN, GREEN_LT),
        ("Attention au goût", "Les hâtives lancent la saison en juillet ; les mi-saison/tardives brillent en août-sept.", OCHRE, OCHRE_LT),
    ]
    for i, (t1, t2, col, bg) in enumerate(tips):
        tx0 = 42 + i * 312
        parts.append(box(tx0, 538, 294, 88, fill=bg, stroke=col, sw=1.4, rx=8))
        parts.append(txt(tx0 + 14, 563, t1, fs=14.2, fill=col, weight="700"))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 37:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(tx0 + 14, 585, lns, fs=12.6, lh=17.5, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Sur les sachets :",
            "le nombre de jours indiqué est souvent compté à partir du REPIQUAGE pour les tomates/choux, et du SEMIS pour radis/haricots.",
            "Calendrier variétal",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_quiescence() -> str:
    parts = []
    # Left panel: Quiescence (Simple reversible dry pause!)
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=GREEN, sw=2.0))
    parts.append(pill(255, 50, "✓  QUIESCENCE (vie ralentie réversible)", GREEN, GREEN_LT, fs=14.5, w=346, h=30))
    parts.append(txt(255, 86, "La graine attend simplement 3 conditions de base", fs=14, fill=INK_SOFT, anchor="middle"))

    # Dry seed inside packet icon (< 10% water)
    parts.append(box(150, 108, 210, 102, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=12))
    parts.append(f'<ellipse cx="255" cy="148" rx="34" ry="20" fill="#B5834B" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(255, 194, "Graine sèche (< 10 % eau)", fs=13.5, fill=UMBER, weight="700", anchor="middle"))

    # 3 simple keys converging
    parts.append(arrow(255, 214, 255, 266, GREEN, "green", sw=3.6))
    for kx, lbl, col, bg in [(106, "Eau (imbibition)", SLATE, SLATE_LT), (255, "Oxygène (O₂)", GREEN, GREEN_LT), (404, "Chaleur douce", OCHRE, OCHRE_LT)]:
        parts.append(pill(kx, 290, lbl, col, bg, fs=13, w=134, h=30))
    parts.append(arrow(255, 310, 255, 358, GREEN, "green", sw=3.6))

    # Germinating seed!
    parts.append(box(86, 366, 338, 134, fill=GREEN_LT, stroke=GREEN, sw=2.0, rx=12))
    parts.append(f'<ellipse cx="204" cy="434" rx="26" ry="16" fill="#B5834B" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<path d="M 180,440 Q 150,466 154,484" fill="none" stroke="#FFFDF8" stroke-width="5" stroke-linecap="round"/>')
    parts.append(f'<path d="M 224,424 Q 252,396 266,386" fill="none" stroke="{GREEN}" stroke-width="4.5" stroke-linecap="round"/>')
    parts.append(leaf_icon(272, 386, 0.72, 35, "#C7E2C9", GREEN))
    parts.append(txt(322, 430, "GERME", fs=19, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(322, 454, "immédiatement !", fs=14, fill=GREEN, weight="700", anchor="middle"))

    parts.append(box(44, 520, 422, 102, fill=CREAM, stroke=LINE, sw=1.4, rx=9))
    parts.append(txt(62, 548, "Exemples (majorité des légumes domestiqués) :", fs=14, fill=GREEN, weight="700"))
    parts.append(lines_txt(
        62, 574,
        ["Tomate, radis, haricot, courgette, pois, chou…", "Conservation longue au sec, au frais et à l'obscurité."],
        fs=13.6, lh=22, fill=INK,
    ))

    # Right panel: Contrast with Physiological Dormancy (Locked!)
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(pill(745, 50, "≠  DORMANCE (verrou interne bloqué)", OCHRE, OCHRE_LT, fs=14.5, w=340, h=30))
    parts.append(txt(745, 86, "Même mouillée et au chaud, la graine REFUSE de germer !", fs=14, fill=TERRA, weight="700", anchor="middle"))

    # Locked seed with padlock icon!
    parts.append(box(640, 108, 210, 102, fill=TERRA_LT, stroke=TERRA, sw=1.8, rx=12))
    parts.append(f'<ellipse cx="722" cy="148" rx="30" ry="18" fill="#8C6D4E" stroke="{INK}" stroke-width="2"/>')
    # Padlock icon
    parts.append(f'<path d="M 776,144 L 776,134 A 10,10 0 0,1 796,134 L 796,144" fill="none" stroke="{TERRA}" stroke-width="3"/>')
    parts.append(f'<rect x="770" y="144" width="32" height="24" rx="4" fill="{TERRA}"/>')
    parts.append(txt(745, 194, "Verrou hormonal (ABA)", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    parts.append(txt(745, 242, "Eau + O₂ + Chaleur seuls → ✗ BLOQUÉ !", fs=14.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(arrow(745, 256, 745, 298, OCHRE, "ochre", sw=3.6))

    # Specific natural unlocking signals
    parts.append(box(534, 306, 422, 194, fill=SLATE_LT, stroke=SLATE, sw=1.6, rx=12))
    parts.append(txt(745, 338, "Exige un signal naturel précis de déverrouillage :", fs=14.8, fill=SLATE, weight="700", anchor="middle"))
    parts.append(lines_txt(
        556, 372,
        [
            "❄ Stratification froide (0–5 °C humide 1–3 mois)",
            "   → pépins de pomme, poire, noix, fruitiers",
            "☀ Flash de lumière rouge (surface du sol)",
            "   → laitue sauvage, adventices, céléri",
            "✂ Scarification (tégument dur) → lupin, acacia.",
        ],
        fs=13.6, lh=24, fill=INK,
    ))

    parts.append(box(534, 520, 422, 102, fill=OCHRE_LT, stroke=OCHRE, sw=1.4, rx=9))
    parts.append(txt(552, 548, "Sens évolutif de la dormance :", fs=14, fill=OCHRE, weight="700"))
    parts.append(lines_txt(
        552, 574,
        ["Empêche une graine sauvage de germer à un redoux", "d'automne juste avant le gel mortel de l'hiver !"],
        fs=13.6, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Astuce conservation :",
            "maintenir vos sachets en quiescence parfaite grâce à un bocal hermétique au frais (10–15 °C) et au sec.",
            "Physiologie de la graine",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_rusticite() -> str:
    parts = []
    # Full Horizontal Cold-Hardiness Thermometer Scale (-20°C -> +15°C) with 0°C Wall!
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Échelle de rusticité hivernale : tolérance au gel des légumes du potager", fs=20, fill=INK, weight="700", serif=True))

    # Horizontal temperature bar x=46..954 (-20°C to +15°C -> span = 35°C)
    tx0, tw = 46.0, 908.0
    def gx(t: float) -> float: return tx0 + ((t + 20.0) / 35.0) * tw

    # 3 temperature bands along main scale y=90..146
    parts.append(f'<rect x="{gx(-20):.1f}" y="90" width="{gx(-10)-gx(-20):.1f}" height="52" rx="8" fill="#D4E3EE" stroke="{SLATE}" stroke-width="2.2"/>')
    parts.append(f'<rect x="{gx(-10):.1f}" y="90" width="{gx(0)-gx(-10):.1f}" height="52" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.2"/>')
    parts.append(f'<rect x="{gx(0):.1f}" y="90" width="{gx(15)-gx(0):.1f}" height="52" rx="8" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2.2"/>')

    parts.append(txt(gx(-15), 121, "TRÈS RUSTIQUES", fs=14.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(gx(-5), 121, "SEMI-RUSTIQUES", fs=14.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(gx(7.5), 121, "GÉLIVES (mort cellulaire dès 0 °C !)", fs=15, fill=TERRA, weight="700", anchor="middle"))

    # Ticks
    for tv in [-20, -15, -10, -5, 0, 5, 10, 15]:
        x = gx(tv)
        parts.append(f'<line x1="{x:.1f}" y1="142" x2="{x:.1f}" y2="156" stroke="{INK}" stroke-width="2"/>')
        lbl = f"{tv} °C".replace("-", "−")
        parts.append(txt(x, 176, lbl, fs=13.5, fill=TERRA if tv == 0 else INK_SOFT, weight="700" if tv in (-10, 0) else "600", anchor="middle"))

    # Bold vertical 0°C freeze wall going down through cards!
    x0 = gx(0)
    parts.append(f'<line x1="{x0:.1f}" y1="84" x2="{x0:.1f}" y2="626" stroke="{TERRA}" stroke-width="3.2" stroke-dasharray="8 5"/>')
    parts.append(pill(x0, 206, "0 °C · POINT DE GEL", TERRA, "#FFFDF8", fs=14, w=164, h=28))

    # 3 detailed crop family panels aligned directly underneath their thermal zones!
    # Box 1: Very hardy (x=42..294)
    parts.append(box(42, 236, 250, 384, fill="#EEF4F8", stroke=SLATE, sw=1.8, rx=12))
    parts.append(txt(167, 268, "Survivent < −10 °C", fs=17.5, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(167, 292, "(jusqu'à −15 / −20 °C)", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(lines_txt(
        60, 326,
        [
            "• Poireau d'hiver",
            "• Mâche & épinard",
            "• Chou kale & Bruxelles",
            "• Panais (plus sucré !)",
            "• Topinambour",
            "• Ail, oignon, échalote",
            "• Oseille & ciboulette",
        ],
        fs=14.2, lh=27, fill=INK, weight="600",
    ))
    parts.append(box(58, 526, 218, 78, fill="#FFFDF8", stroke=SLATE, sw=1.2, rx=8))
    parts.append(lines_txt(167, 550, ["Secret : concentrent", "des sucres « antigel »", "dans leur sève !"], fs=13, lh=19, fill=SLATE, weight="700", anchor="middle"))

    # Box 2: Semi-hardy (x=306..556)
    parts.append(box(306, 236, 246, 384, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=12))
    parts.append(txt(429, 268, "Résistent −4 à −8 °C", fs=17.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(429, 292, "(mieux sous voile P17 / paillis)", fs=12.8, fill=INK_SOFT, anchor="middle"))
    parts.append(lines_txt(
        324, 326,
        [
            "• Laitues d'hiver",
            "• Carotte & betterave",
            "  (protégées sous paillis)",
            "• Fève & pois d'hiver",
            "• Blette & céleri-rave",
            "• Navet & radis noir",
            "• Persil plat",
        ],
        fs=14.2, lh=27, fill=INK, weight="600",
    ))
    parts.append(box(322, 526, 214, 78, fill="#FFFDF8", stroke=GREEN, sw=1.2, rx=8))
    parts.append(lines_txt(429, 550, ["Un simple voile P17 ou", "tunnel froid fait gagner", "+2 à +5 °C vitaux !"], fs=13, lh=19, fill=GREEN, weight="700", anchor="middle"))

    # Box 3: Frost-sensitive (x=580..958)
    parts.append(box(580, 236, 378, 384, fill=TERRA_LT, stroke=TERRA, sw=1.8, rx=12))
    parts.append(txt(769, 268, "Détruites dès 0 °C (gélives)", fs=17.5, fill=TERRA, weight="700", anchor="middle", serif=True))
    parts.append(txt(769, 292, "(plantes d'origine chaude / tropicale)", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(lines_txt(
        604, 326,
        [
            "✗ Tomate, aubergine, poivron, piment",
            "✗ Haricot vert & haricot sec",
            "✗ Courgette, courge, melon, concombre",
            "✗ Basilic & patate douce",
            "✗ Feuillage de pomme de terre (noircit)",
            "✗ Maïs doux (jeune pousse)",
        ],
        fs=14.2, lh=29, fill=INK, weight="600",
    ))
    parts.append(box(602, 526, 334, 78, fill="#FFFDF8", stroke=TERRA, sw=1.2, rx=8))
    parts.append(lines_txt(769, 550, ["Les cristaux de glace font éclater", "les cellules gorgées d'eau :", "planter après les Saints de Glace !"], fs=13, lh=19, fill=TERRA, weight="700", anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Facteur aggravant :",
            "un sol détrempé l'hiver fait pourrir les racines bien plus vite que le gel sec — drainage essentiel !",
            "Zones USDA · Résistance gel",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_saints_de_glace() -> str:
    parts = []
    # Left main climate risk curve: Nocturnal Frost Probability (March -> June)
    parts.append(box(18, 18, 636, 624, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(42, 52, "Probabilité de gelée nocturne tardive en plaine tempérée", fs=19.5, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "Repère traditionnel des 11, 12, 13 (et ~15) mai : Saint Mamert, Pancrace, Servais.", fs=13.8, fill=INK_SOFT))

    px1, px2, py1, py2 = 88.0, 626.0, 114.0, 526.0
    # X: 15 Mars (0) -> 15 Juin (92 days)
    def gx(d: float) -> float: return px1 + (d / 92.0) * (px2 - px1)
    def gy(p: float) -> float: return py2 - (p / 100.0) * (py2 - py1)

    # Shaded safe zone after May 15 (day 61)
    x_may15 = gx(61.0)
    parts.append(f'<rect x="{x_may15:.1f}" y="{py1}" width="{px2 - x_may15:.1f}" height="{py2 - py1}" fill="{GREEN_LT}" opacity="0.62"/>')
    parts.append(txt((x_may15 + px2) / 2, py1 + 26, "Zone sûre ✓", fs=15, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt((x_may15 + px2) / 2, py1 + 46, "Planter tomates,", fs=13, fill=GREEN, anchor="middle"))
    parts.append(txt((x_may15 + px2) / 2, py1 + 64, "courges, haricots", fs=13, fill=GREEN, anchor="middle"))

    for pv in [0, 20, 40, 60, 80, 100]:
        y = gy(pv)
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px1 - 10, y + 4.5, f"{pv} %", fs=12.5, fill=INK_SOFT, anchor="end"))

    ticks = [(0, "15 mars"), (17, "1ᵉʳ avr."), (32, "15 avr."), (47, "1ᵉʳ mai"), (61, "15 mai"), (78, "1ᵉʳ juin"), (92, "15 juin")]
    for d, lbl in ticks:
        x = gx(d)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" opacity="0.5"/>')
        parts.append(txt(x, py2 + 22, lbl, fs=12.5, fill=TERRA if d == 61 else INK_SOFT, weight="700" if d == 61 else "400", anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')

    # Sigmoid-like frost probability drop curve (temperate plains) + colder mountain/east dashed curve
    days = [k * 2.0 for k in range(47)]
    plain_pts = [(gx(d), gy(96.0 / (1.0 + math.exp((d - 34.0) / 8.5)))) for d in days]
    cold_pts = [(gx(d), gy(98.0 / (1.0 + math.exp((d - 52.0) / 8.0)))) for d in days]

    area_plain = f"M {gx(0):.1f},{py2:.1f} " + " ".join(f"L {x:.1f},{y:.1f}" for x, y in plain_pts) + f" L {gx(92):.1f},{py2:.1f} Z"
    parts.append(f'<path d="{area_plain}" fill="{SLATE_LT}" opacity="0.55"/>')
    parts.append(f'<path d="{curve_path(cold_pts)}" fill="none" stroke="{SLATE}" stroke-width="2.8" stroke-dasharray="7 4"/>')
    parts.append(f'<path d="{curve_path(plain_pts)}" fill="none" stroke="{TERRA}" stroke-width="4.0"/>')

    # Vertical Saints de Glace line
    parts.append(f'<line x1="{x_may15:.1f}" y1="{py1}" x2="{x_may15:.1f}" y2="{py2}" stroke="{TERRA}" stroke-width="2.6" stroke-dasharray="6 4"/>')
    parts.append(pill(x_may15, py1 + 98, "Saints de Glace (~15 mai)", TERRA, "#FFFDF8", fs=13.5, w=194, h=28))

    # Curve labels
    parts.append(txt(gx(24), gy(82), "Plaine tempérée", fs=14, fill=TERRA, weight="700"))
    parts.append(txt(gx(51), gy(62), "Est / Altitude", fs=13.5, fill=SLATE, weight="700"))
    parts.append(txt(355, py2 + 54, "Ce n'est pas un miracle calendaire : c'est une moyenne statistique climatique !", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Right panel: Regional Adaptation Table
    parts.append(box(670, 18, 312, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(826, 54, "Adapter à VOTRE climat", fs=19.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(txt(826, 78, "Date moyenne du dernier gel :", fs=13.5, fill=INK_SOFT, anchor="middle"))

    regions = [
        ("Littoral méditerranéen & Corse", "Début – mi-avril", "Printemps très précoce", OCHRE, OCHRE_LT),
        ("Façade atlantique & Sud-Ouest", "25 avril – 5 mai", "Influence océanique douce", GREEN_MID, GREEN_LT),
        ("Plaines tempérées (Centre, Bassin parisien)", "10 – 15 mai", "Repère classique Saints de Glace", GREEN, GREEN_LT),
        ("Nord-Est, Lorraine, Massif Central", "20 – 25 mai", "Fonds de vallée gélifs !", SLATE, SLATE_LT),
        ("Montagne (> 700–900 m)", "Fin mai – 5 juin", "Sainte-Sophie & nuits claires", SLATE, SLATE_LT),
    ]
    for i, (reg, dt, note, col, bg) in enumerate(regions):
        ry = 102 + i * 102
        parts.append(box(688, ry, 276, 88, fill=bg, stroke=col, sw=1.5, rx=9))
        parts.append(txt(704, ry + 26, reg if len(reg) <= 32 else reg[:31] + "…", fs=13.2, fill=INK, weight="700"))
        parts.append(txt(704, ry + 52, dt, fs=17.5, fill=col, weight="700", serif=True))
        parts.append(txt(704, ry + 74, note, fs=12.4, fill=INK_SOFT))

    parts.append(
        takeaway_bar(
            656,
            "Astuce météo :",
            "surveiller les nuits calmes sans nuages (gel radiatif) et garder un voile P30 prêt en mai !",
            "Climatologie du potager",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_selection_massale() -> str:
    parts = []
    # Top visual: 3-year farmer population selection bed!
    parts.append(box(18, 18, 964, 446, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 52, "Sélection paysanne en masse : adapter une variété à son sol & son climat", fs=19.5, fill=GREEN, weight="700", serif=True))

    # Stage 1: Année N (Population bed of 12 plants — select 5 best, discard weak/early bolters!)
    parts.append(box(40, 80, 326, 360, fill=CREAM, stroke=UMBER, sw=1.6, rx=11))
    parts.append(pill(203, 108, "1 · ANNÉE N (planche de 12+ plants)", UMBER, "#FFFDF8", fs=13.5, w=274, h=28))

    # 3x4 grid of plants: 5 circled green (selected), 2 crossed red (early bolter/diseased), 5 normal
    grid_spec = [
        ("ok", 102, 168), ("bad", 168, 168), ("sel", 234, 168), ("ok", 300, 168),
        ("sel", 102, 238), ("ok", 168, 238), ("sel", 234, 238), ("bad", 300, 238),
        ("ok", 102, 308), ("sel", 168, 308), ("ok", 234, 308), ("sel", 300, 308),
    ]
    for kind, px, py in grid_spec:
        if kind == "sel":
            parts.append(f'<circle cx="{px}" cy="{py}" r="24" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.6"/>')
            parts.append(leaf_icon(px, py, 0.72, 0, "#A9D3AD", GREEN))
        elif kind == "bad":
            parts.append(f'<circle cx="{px}" cy="{py}" r="20" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="1.8" stroke-dasharray="4 3"/>')
            parts.append(txt(px, py + 6, "✗", fs=18, fill=TERRA, weight="700", anchor="middle"))
        else:
            parts.append(f'<circle cx="{px}" cy="{py}" r="18" fill="#FFFDF8" stroke="{LINE}" stroke-width="1.4"/>')
            parts.append(leaf_icon(px, py, 0.56, 0, CREAM, INK_MUTE))

    parts.append(lines_txt(
        203, 368,
        ["On repère PLUSIEURS beaux porte-graines", "(sains, goûteux, tardifs à monter) et on", "élimine les malades / hâtifs à monter (✗)."],
        fs=12.8, lh=19, fill=INK, anchor="middle",
    ))

    parts.append(arrow(372, 256, 412, 256, GREEN, "green", sw=3.8))

    # Stage 2: Seed Pool (Keep genetic diversity!)
    parts.append(box(418, 128, 200, 260, fill=OCHRE_LT, stroke=OCHRE, sw=1.8, rx=11))
    parts.append(pill(518, 158, "2 · MÉLANGE GRAINES", OCHRE, "#FFFDF8", fs=13, w=174, h=26))
    # Seed jar icon
    parts.append(box(472, 186, 92, 92, fill="#FFFDF8", stroke=UMBER, sw=2, rx=12))
    for sx, sy in [(496, 224), (518, 218), (540, 226), (506, 244), (530, 244), (518, 260), (496, 258), (540, 258)]:
        parts.append(f'<ellipse cx="{sx}" cy="{sy}" rx="5.5" ry="3.5" fill="{OCHRE}" stroke="{UMBER}" stroke-width="1"/>')
    parts.append(lines_txt(
        518, 304,
        ["Mélange en MASSE", "d'au moins 10 à 30", "individus → évite", "la consanguinité !"],
        fs=13, lh=19, fill=INK, weight="600", anchor="middle",
    ))

    parts.append(arrow(624, 256, 664, 256, GREEN, "green", sw=3.8))

    # Stage 3: Année N+3..N+5 Shift of population bell curve!
    parts.append(box(670, 80, 290, 360, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=11))
    parts.append(pill(815, 108, "3 · ANNÉES N+3 → N+5", GREEN, "#FFFDF8", fs=13.5, w=204, h=28))
    parts.append(txt(815, 146, "Décalage progressif vers votre terroir :", fs=13, fill=INK_SOFT, anchor="middle"))

    # Two bell curves shifting right!
    gx1, gx2, gy2 = 696.0, 938.0, 318.0
    xs = [k / 40.0 for k in range(41)]
    c1 = [(gx1 + u * (gx2 - gx1), gy2 - 118 * math.exp(-((u - 0.34) ** 2) / 0.025)) for u in xs]
    c2 = [(gx1 + u * (gx2 - gx1), gy2 - 128 * math.exp(-((u - 0.68) ** 2) / 0.025)) for u in xs]
    parts.append(f'<line x1="{gx1}" y1="{gy2}" x2="{gx2}" y2="{gy2}" stroke="{INK}" stroke-width="1.6"/>')
    parts.append(f'<path d="{curve_path(c1)}" fill="none" stroke="{INK_MUTE}" stroke-width="2.6" stroke-dasharray="6 4"/>')
    parts.append(f'<path d="{curve_path(c2)}" fill="none" stroke="{GREEN}" stroke-width="3.8"/>')
    parts.append(arrow(gx1 + 0.38 * (gx2 - gx1), 220, gx1 + 0.62 * (gx2 - gx1), 220, GREEN, "green", sw=3))
    parts.append(txt(gx1 + 0.30 * (gx2 - gx1), 336, "Départ (N)", fs=12, fill=INK_MUTE, weight="700", anchor="middle"))
    parts.append(txt(gx1 + 0.72 * (gx2 - gx1), 336, "Adaptée (N+5)", fs=12.5, fill=GREEN, weight="700", anchor="middle"))

    parts.append(lines_txt(
        815, 368,
        ["Résistance locale accrue", "(sol, sécheresse, maladies),", "tout en gardant sa diversité !"],
        fs=13.2, lh=19.5, fill=GREEN, weight="700", anchor="middle",
    ))

    # Bottom 4 golden criteria
    parts.append(box(18, 480, 964, 162, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 512, "Les 4 critères d'or pour choisir vos porte-graines (variétés population non F1) :", fs=17.5, fill=INK, weight="700", serif=True))
    crits = [
        ("1. Santé & vigueur", "Tolérance naturelle sans traitement", GREEN, GREEN_LT),
        ("2. Saveur & calibre", "Goûter avant de garder la graine !", TERRA, TERRA_LT),
        ("3. Lenteur à monter", "Laitues, épinards, radis tardifs", OCHRE, OCHRE_LT),
        ("4. Diversité (≥ 10–30)", "Jamais 1 seul plant (sauf autogames)", SLATE, SLATE_LT),
    ]
    for i, (t1, t2, col, bg) in enumerate(crits):
        cx = 40 + i * 234
        parts.append(box(cx, 532, 218, 92, fill=bg, stroke=col, sw=1.5, rx=9))
        parts.append(txt(cx + 109, 564, t1, fs=15, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(txt(cx + 109, 594, t2, fs=12.6, fill=INK_SOFT, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Patrimoine vivant :",
            "c'est ainsi que les paysans ont créé des milliers de variétés locales adaptées à chaque vallée depuis 10 000 ans.",
            "Semences paysannes",
            accent=GREEN,
        )
    )
    return "".join(parts)


# ===========================================================================
# GROUP 4B — AGRONOMIE AVANCÉE, SOL & ARBORICULTURE (13 plates)
# ===========================================================================

def plate_sub_irrigation_fertigation() -> str:
    parts = []
    # Left panel: Sub-irrigation cutaway (capillary wicking from bottom -> dry surface!)
    parts.append(box(18, 18, 566, 624, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(pill(301, 50, "1 · SUB-IRRIGATION (arrosage par le bas)", SLATE, SLATE_LT, fs=14.5, w=366, h=30))
    parts.append(txt(301, 86, "L'eau remonte par capillarité : racines fraîches, SURFACE SÈCHE !", fs=14, fill=INK_SOFT, anchor="middle"))

    # Water tray cutaway (x=66..536, y=346..434)
    parts.append(f'<path d="M 62,334 L 62,432 Q 62,444 74,444 L 528,444 Q 540,444 540,432 L 540,334" fill="none" stroke="{INK}" stroke-width="3.2"/>')
    parts.append(f'<rect x="66" y="376" width="470" height="64" rx="4" fill="#CBE0EC" stroke="{SLATE}" stroke-width="1.4"/>')
    parts.append(txt(301, 424, "Lame d'eau peu profonde (1–2 cm · vider l'excès après 20 min)", fs=13, fill=SLATE, weight="700", anchor="middle"))

    # 3 Nursery pots sitting inside tray!
    for i, px in enumerate([114, 246, 378]):
        # Pot outline with drainage gap at bottom
        parts.append(f'<polygon points="{px},234 {px+110},234 {px+96},396 {px+14},396" fill="#6F563D" stroke="{INK}" stroke-width="2.2"/>')
        # Dry light top 5mm crust!
        parts.append(f'<polygon points="{px+2},236 {px+108},236 {px+105},264 {px+5},264" fill="#C9B293"/>')
        # Wet darker root zone below
        parts.append(f'<polygon points="{px+5},264 {px+105},264 {px+95},394 {px+15},394" fill="#5D4630"/>')
        # Drainage hole
        parts.append(f'<rect x="{px+44}" y="392" width="22" height="6" fill="{SLATE_MID}"/>')
        # Capillary upward arrows inside soil!
        parts.append(arrow(px + 34, 384, px + 34, 284, SLATE_LT, "white", sw=2.6, dash="4 3"))
        parts.append(arrow(px + 76, 384, px + 76, 284, SLATE_LT, "white", sw=2.6, dash="4 3"))
        # Sturdy seedling on top!
        cx = px + 55
        parts.append(f'<line x1="{cx}" y1="236" x2="{cx}" y2="176" stroke="{GREEN}" stroke-width="4.5" stroke-linecap="round"/>')
        parts.append(leaf_icon(cx - 22, 178, 0.72, -45, "#B5DAB8", GREEN))
        parts.append(leaf_icon(cx + 22, 178, 0.72, 45, "#B5DAB8", GREEN))

    # Callout pointing to dry surface crust
    parts.append(pill(168, 128, "Surface sèche (5 mm) ✓", GREEN, GREEN_LT, fs=13.5, w=186, h=28))
    parts.append(arrow(168, 144, 168, 240, GREEN, "green", sw=2.4, dash="4 3"))
    parts.append(pill(440, 128, "Zéro fonte · Zéro sciaride !", GREEN, GREEN_LT, fs=13.5, w=206, h=28))

    parts.append(box(44, 474, 514, 146, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=10))
    parts.append(txt(64, 504, "3 bénéfices sanitaires en pépinière :", fs=15.5, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        64, 532,
        [
            "• Collet sec → bloque les champignons de la fonte des semis (Pythium).",
            "• Surface sèche → dissuade les mouches sciarides (terreau) de pondre.",
            "• Ne tasse pas le terreau et ne couche jamais les jeunes plantules fines !",
        ],
        fs=13.6, lh=23, fill=INK,
    ))

    # Right panel: Fertigation (Gentle liquid organic feed mixed in water!)
    parts.append(box(602, 18, 380, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(792, 50, "2 · FERTIGATION ORGANIQUE", GREEN, GREEN_LT, fs=14.5, w=292, h=30))
    parts.append(txt(792, 86, "Nourrir par l'eau d'arrosage (doses douces)", fs=13.8, fill=INK_SOFT, anchor="middle"))

    # Watering can / Dosatron mixing schematic
    parts.append(box(628, 112, 144, 108, fill=SLATE_LT, stroke=SLATE, sw=1.6, rx=10))
    parts.append(txt(700, 152, "Eau de pluie", fs=15, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(700, 176, "(tempérée,", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(700, 194, "EC faible)", fs=13, fill=INK_SOFT, anchor="middle"))

    parts.append(txt(792, 174, "+", fs=28, fill=GREEN, weight="700", anchor="middle"))

    parts.append(box(812, 112, 144, 108, fill=OCHRE_LT, stroke=OCHRE, sw=1.6, rx=10))
    parts.append(txt(884, 150, "Engrais bio", fs=15, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(884, 174, "liquide doux", fs=13, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(884, 194, "(filtré fin !)", fs=13, fill=TERRA, weight="700", anchor="middle"))

    parts.append(arrow(792, 226, 792, 268, GREEN, "green", sw=3.6))

    parts.append(box(628, 276, 328, 134, fill=GREEN_LT, stroke=GREEN, sw=2.0, rx=10))
    parts.append(txt(792, 308, "Solution nutritive légère", fs=17, fill=GREEN, weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(
        792, 336,
        ["• Purin d'ortie/consoude dilué à 5–10 %", "• Ou vinasse / engrais organique liquide", "• EC douce (< 1,2 mS/cm) : zéro brûlure !"],
        fs=13.2, lh=21, fill=INK, anchor="middle",
    ))

    parts.append(box(628, 434, 328, 186, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=10))
    parts.append(txt(648, 464, "Quand l'utiliser :", fs=15.5, fill=OCHRE, weight="700", serif=True))
    parts.append(lines_txt(
        648, 492,
        [
            "• Plants en petits godets gardés",
            "  plus de 4–5 semaines (réserves",
            "  du terreau épuisées).",
            "• Sous serre via pompe doseuse",
            "  (goutte-à-goutte bien filtré).",
            "• 1× / semaine sur terreau humide.",
        ],
        fs=13.5, lh=21, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Combinaison gagnante :",
            "fertiguer EN SUB-IRRIGATION (bain de 15 min) nourrit les godets à fond sans jamais mouiller le feuillage.",
            "Pépinière maraîchère",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_symbiose() -> str:
    parts = []
    # Full Underground Bidirectional Exchange Plate (Plant <-> Mycorrhizae & Rhizobium!)
    parts.append(box(18, 18, 964, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 50, "Alliance durable à bénéfice réciproque (+ / +) : plante ↔ vie du sol", fs=20, fill=GREEN, weight="700", serif=True))

    # Sky & Sun top-center + Plant shoot performing photosynthesis!
    parts.append(sun_icon(124, 118, r=24, color=OCHRE))
    parts.append(txt(124, 168, "Énergie solaire", fs=13, fill=OCHRE, weight="700", anchor="middle"))

    # Ground surface line at y=224
    parts.append(f'<rect x="34" y="224" width="932" height="398" rx="10" fill="#D5C0A1" stroke="{UMBER}" stroke-width="1.8"/>')
    parts.append('<rect x="34" y="224" width="932" height="398" rx="10" fill="url(#hatch-soil)"/>')
    parts.append(f'<rect x="34" y="216" width="932" height="14" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="1.2"/>')

    # Plant stem & leafy canopy centered at x=500!
    parts.append(f'<line x1="500" y1="224" x2="500" y2="96" stroke="{GREEN}" stroke-width="8" stroke-linecap="round"/>')
    for lx, ly, rot in [(458, 146, -48), (542, 146, 48), (470, 108, -28), (530, 108, 28), (500, 86, 0)]:
        parts.append(leaf_icon(lx, ly, 1.05, rot, "#B7DBB9", GREEN))
    parts.append(pill(748, 134, "Photosynthèse : CO₂ → Sucres & lipides", GREEN, GREEN_LT, fs=14, w=322, h=30))
    parts.append(arrow(584, 134, 536, 134, GREEN, "green", sw=2.6, dash="4 3"))

    # Central Root System branching left & right
    roots = [
        "M 500,224 L 500,458",
        "M 500,268 Q 436,314 374,354",
        "M 500,320 Q 436,386 382,444",
        "M 500,276 Q 564,316 626,356",
        "M 500,334 Q 564,394 618,452",
    ]
    for rp in roots:
        parts.append(f'<path d="{rp}" fill="none" stroke="#F6EFE2" stroke-width="6.5" stroke-linecap="round"/>')
        parts.append(f'<path d="{rp}" fill="none" stroke="{UMBER}" stroke-width="1.8" stroke-linecap="round"/>')

    # LEFT SYMBIOSIS: Mycorrhizal Fungi Network (x=54..414)
    parts.append(box(52, 248, 344, 354, fill="#FFFDF8", fill_opacity="0.90", stroke=OCHRE, sw=2.0, rx=12))
    parts.append(pill(224, 278, "1 · MYCORHIZES (champignons)", OCHRE, OCHRE_LT, fs=14.5, w=282, h=28))
    # Fine branching fungal hyphae reaching far into soil
    for hx, hy in [(120, 356), (92, 412), (168, 434), (114, 474), (206, 488), (288, 466)]:
        parts.append(f'<line x1="370" y1="364" x2="{hx}" y2="{hy}" stroke="{OCHRE}" stroke-width="1.8" stroke-dasharray="4 3"/>')
        parts.append(f'<circle cx="{hx}" cy="{hy}" r="4.5" fill="{OCHRE_MID}"/>')
    # Bidirectional exchange badges!
    parts.append(box(74, 314, 260, 52, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=8))
    parts.append(txt(204, 336, "Plante donne →", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(204, 356, "Sucres & lipides carbonés (20–30 %)", fs=12.8, fill=INK, anchor="middle"))

    parts.append(box(74, 384, 260, 62, fill=SLATE_LT, stroke=SLATE, sw=1.5, rx=8))
    parts.append(txt(204, 408, "← Champignon rapporte", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(204, 428, "Eau + Phosphore (P) + Zinc / Cuivre", fs=12.8, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(204, 444, "(surface explorée × 100 !)", fs=12, fill=INK_SOFT, anchor="middle"))

    parts.append(lines_txt(
        224, 514,
        ["Concerne ~85 % des plantes !", "Détruites par le labour profond", "et l'excès d'engrais phosphatés."],
        fs=13.2, lh=20, fill=INK_SOFT, anchor="middle",
    ))

    # RIGHT SYMBIOSIS: Rhizobium Bacteria Nodules on Legumes (x=604..948)
    parts.append(box(604, 248, 344, 354, fill="#FFFDF8", fill_opacity="0.90", stroke=SLATE, sw=2.0, rx=12))
    parts.append(pill(776, 278, "2 · RHIZOBIUM (légumineuses)", SLATE, SLATE_LT, fs=14.5, w=282, h=28))
    # Pink-ochre root nodules anchored on right root!
    for nx, ny in [(614, 354), (632, 376), (620, 412), (636, 444)]:
        parts.append(f'<circle cx="{nx}" cy="{ny}" r="9" fill="#E39B88" stroke="{TERRA}" stroke-width="1.8"/>')

    parts.append(box(666, 314, 260, 52, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=8))
    parts.append(txt(796, 336, "← Plante donne", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(796, 356, "Sucres + abri (nodosités roses)", fs=12.8, fill=INK, anchor="middle"))

    parts.append(box(666, 384, 260, 62, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=8))
    parts.append(txt(796, 408, "Bactérie fixe N₂ →", fs=13.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(796, 428, "Azote de l'air (N₂) → NH₄⁺", fs=13, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(796, 444, "(engrais azoté 100 % gratuit !)", fs=12, fill=INK_SOFT, anchor="middle"))

    parts.append(lines_txt(
        776, 514,
        ["Pois, haricot, fève, trèfle, luzerne :", "couper une nodosité active révèle", "un cœur rose (leghémoglobine) !"],
        fs=13.2, lh=20, fill=INK_SOFT, anchor="middle",
    ))

    # Bidirectional bold arrows crossing root junction
    parts.append(arrow(464, 340, 404, 340, GREEN, "green", sw=3.2))
    parts.append(arrow(404, 414, 464, 414, SLATE, "slate", sw=3.2))
    parts.append(arrow(536, 340, 596, 340, GREEN, "green", sw=3.2))
    parts.append(arrow(596, 414, 536, 414, OCHRE, "ochre", sw=3.2))

    parts.append(
        takeaway_bar(
            656,
            "Étymologie :",
            "du grec syn (ensemble) + bios (vie) — ≠ parasitisme (+ / −) : ici les DEUX partenaires y gagnent !",
            "Écologie du sol vivant",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_thigmomorphogenese() -> str:
    parts = []
    # Left panel: No wind / No touch (spindly tall weak seedling)
    parts.append(box(18, 18, 468, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(252, 50, "✗  AIR IMMOBILE (sans vent ni toucher)", TERRA, TERRA_LT, fs=14.5, w=346, h=30))
    parts.append(txt(252, 86, "Plant élevé en intérieur confiné ou serre fermée", fs=13.8, fill=INK_SOFT, anchor="middle"))

    # Pot bottom (y=462..530)
    parts.append(f'<polygon points="196,466 308,466 296,530 208,530" fill="#B5654D" stroke="{INK}" stroke-width="2"/>')
    # Tall thin spindly bending stem (100% height: y=466 down to y=140 = 326 px!)
    parts.append(f'<path d="M 252,466 Q 262,320 242,150" fill="none" stroke="#85A67E" stroke-width="5.5" stroke-linecap="round"/>')
    parts.append(leaf_icon(214, 174, 0.85, -45, "#D9E8D6", GREEN_MID))
    parts.append(leaf_icon(272, 166, 0.85, 45, "#D9E8D6", GREEN_MID))
    parts.append(leaf_icon(222, 268, 0.72, -52, "#D9E8D6", GREEN_MID))
    parts.append(leaf_icon(278, 316, 0.72, 52, "#D9E8D6", GREEN_MID))

    # Height ruler 100%
    parts.append(dim_v(136, 150, 466, "100 % hauteur", TERRA, fs=13.5, right=False))
    parts.append(txt(348, 300, "Tige fine,", fs=14, fill=TERRA, weight="700"))
    parts.append(txt(348, 320, "allongée,", fs=14, fill=TERRA, weight="700"))
    parts.append(txt(348, 340, "verse au vent !", fs=14, fill=TERRA, weight="700"))

    parts.append(box(42, 548, 420, 74, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=8))
    parts.append(txt(252, 578, "Entre-nœuds longs, parois cellulaires minces :", fs=14, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(252, 602, "risque de casse au repiquage en plein champ.", fs=13.5, fill=INK, anchor="middle"))

    # Right panel: Daily Gentle Brushing / Breeze -> Short Sturdy Thick Stem!
    parts.append(box(514, 18, 468, 624, fill=CARD, stroke=GREEN, sw=2.0))
    parts.append(pill(748, 50, "✓  BRISE / BROSSAGE DOUX QUOTIDIEN", GREEN, GREEN_LT, fs=14.5, w=346, h=30))
    parts.append(txt(748, 86, "Signal mécanique → jasmonates + éthylène", fs=14, fill=GREEN, weight="700", anchor="middle"))

    # Dashed 100% reference top line from left
    parts.append(f'<line x1="544" y1="150" x2="950" y2="150" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="6 5"/>')
    parts.append(txt(946, 142, "Hauteur témoin (100 %)", fs=12, fill=INK_MUTE, anchor="end"))

    # Wind / hand-brushing wavy arrows across canopy at y=200..236
    for wy in [186, 212]:
        parts.append(f'<path d="M 556,{wy} Q 590,{wy-10} 624,{wy} T 692,{wy}" fill="none" stroke="{SLATE}" stroke-width="2.8" marker-end="url(#arr-slate)"/>')
    parts.append(txt(616, 170, "Brise ou caresse", fs=13, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(616, 232, "(10–20 passages / j)", fs=12, fill=INK_SOFT, anchor="middle"))

    # Pot bottom (y=466..530)
    parts.append(f'<polygon points="692,466 804,466 792,530 704,530" fill="#B5654D" stroke="{INK}" stroke-width="2"/>')
    # Short, THICK, sturdy straight stem (−25% height: y=466 down to y=232!)
    parts.append(f'<line x1="748" y1="466" x2="748" y2="236" stroke="{GREEN}" stroke-width="11" stroke-linecap="round"/>')
    parts.append(leaf_icon(708, 250, 1.05, -48, "#A7D3AC", GREEN))
    parts.append(leaf_icon(788, 250, 1.05, 48, "#A7D3AC", GREEN))
    parts.append(leaf_icon(708, 330, 0.96, -50, "#B7DBB9", GREEN))
    parts.append(leaf_icon(788, 330, 0.96, 50, "#B7DBB9", GREEN))
    parts.append(leaf_icon(748, 224, 0.85, 0, "#A7D3AC", GREEN))

    # Height reduction brace (−20 to −30%!)
    parts.append(dim_v(854, 150, 236, "−20 à −30 %", GREEN, fs=14, right=True))
    parts.append(txt(864, 212, "hauteur", fs=12.5, fill=GREEN, weight="600"))
    parts.append(pill(872, 368, "+5 à +15 % diamètre", GREEN, GREEN_LT, fs=13, w=152, h=28))
    parts.append(arrow(796, 368, 760, 368, GREEN, "green", sw=2.4))

    parts.append(box(538, 548, 420, 74, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=8))
    parts.append(txt(748, 578, "Tige épaisse, tissus lignifiés, racines denses :", fs=14, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(748, 602, "reprise fulgurante au champ sans tuteurage immédiat ✓", fs=13.5, fill=INK, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Geste pépinière gratuit :",
            "passer doucement la main (ou un petit ventilateur doux) 30 sec/jour sur les plants de tomates et choux !",
            "Thigmo = toucher",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_pollinisation_croisee_triploide() -> str:
    parts = []
    # Main Pollination Triangle Diagram (3 trees required around a Triploid!)
    parts.append(box(18, 18, 964, 488, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Pollinisation croisée au verger : pourquoi un triploïde exige DEUX partenaires", fs=19.5, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 74, "La plupart des pommiers, poiriers et cerisiers sont auto-stériles : leur propre pollen ne féconde pas leurs fleurs.", fs=14, fill=INK_SOFT))

    def tree_node(cx: float, cy: float, title: str, sub: str, badge: str, col: str, bg: str) -> str:
        return (
            f'<ellipse cx="{cx:.1f}" cy="{cy-26:.1f}" rx="84" ry="42" fill="{bg}" stroke="{col}" stroke-width="2.6"/>'
            f'<rect x="{cx-7:.1f}" y="{cy+16:.1f}" width="14" height="36" rx="3" fill="{UMBER}"/>'
            + txt(cx, cy - 30, title, fs=16, fill=col, weight="700", anchor="middle", serif=True)
            + txt(cx, cy - 10, sub, fs=12.2, fill=INK_SOFT, anchor="middle")
            + pill(cx, cy + 68, badge, col, "#FFFDF8", fs=12.5, w=210, h=26)
        )

    # Top vertex: Triploid tree (3n — sterile pollen!)
    parts.append(tree_node(500, 174, "Triploïde (3n)", "Boskoop · Jonagold", "Pollen STÉRILE (✗ ne donne pas)", TERRA, TERRA_LT))

    # Bottom-left & Bottom-right: Two synchronised Diploid trees (2n — mutually fertile!)
    parts.append(tree_node(184, 386, "Diploïde A (2n)", "Ex. Reine des Reinettes", "Pollen fertile (2n) ✓", GREEN, GREEN_LT))
    parts.append(tree_node(816, 386, "Diploïde B (2n)", "Ex. Elstar · Golden", "Pollen fertile (2n) ✓", GREEN, GREEN_LT))

    # One-way fertile arrows from Diploid A & B UP to Triploid
    parts.append(arrow(238, 320, 424, 192, GREEN, "green", sw=4.0))
    parts.append(pill(282, 232, "Pollinise ✓", GREEN, GREEN_LT, fs=13, w=104, h=24))
    parts.append(arrow(762, 320, 576, 192, GREEN, "green", sw=4.0))
    parts.append(pill(718, 232, "Pollinise ✓", GREEN, GREEN_LT, fs=13, w=104, h=24))

    # Bidirectional arrow between Diploid A <-> Diploid B!
    parts.append(arrow(290, 362, 710, 362, GREEN, "green", sw=4.0, both=True))
    parts.append(pill(500, 396, "Se pollinisent mutuellement (même floraison) ✓", GREEN, "#FFFDF8", fs=13.2, w=346, h=28))

    # Explanation of WHY 2 trees aren't enough!
    parts.append(txt(500, 294, "✗ Avec seulement 1 diploïde + 1 triploïde :", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(500, 316, "le triploïde fructifie, mais le diploïde reste SANS FRUITS (3n stérile) !", fs=12.6, fill=INK, anchor="middle"))

    # Bottom summary strip: 3 fertility cases
    cases = [
        ("Auto-fertile (rare)", "Ex. pêcher, abricotier, cognassier, griotte : 1 seul arbre suffit.", SLATE, SLATE_LT),
        ("Diploïde auto-stérile", "Pommier, poirier, cerisier : planter 2 variétés synchrones (à < 50 m).", GREEN, GREEN_LT),
        ("Variété triploïde (3n)", "3 lots de chromosomes → pollen stérile : planter 3 arbres (2 diploïdes + 1 triploïde).", TERRA, TERRA_LT),
    ]
    for i, (ct, cd, col, bg) in enumerate(cases):
        cx = 18 + i * 326
        parts.append(box(cx, 520, 312, 122, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(cx + 16, 548, ct, fs=15.5, fill=col, weight="700", serif=True))
        words, lns, cur = cd.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 36:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(cx + 16, 574, lns, fs=13, lh=19, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Astuce petit jardin :",
            "un pommier sauvage/d'ornement voisin (ou une branche diploïde greffée sur l'arbre) joue le rôle de pollinisateur !",
            "Génétique arboricole",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_heures_de_froid() -> str:
    parts = []
    # Top chart: Biological Chilling Effectiveness Curve (active window 0°C -> 7°C!)
    parts.append(box(18, 18, 964, 294, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(42, 50, "Fenêtre thermique qui lève la dormance hivernale des bourgeons : 0 °C → 7 °C", fs=19.5, fill=SLATE, weight="700", serif=True))

    px1, px2, py1, py2 = 90.0, 944.0, 82.0, 264.0
    # X: -5°C to +16°C (span 21°C)
    def gx(t: float) -> float: return px1 + ((t + 5.0) / 21.0) * (px2 - px1)
    def gy(eff: float) -> float: return py2 - (eff / 100.0) * (py2 - py1)

    # Shaded effective band 0..7.2 °C!
    parts.append(f'<rect x="{gx(0):.1f}" y="{py1}" width="{gx(7.2)-gx(0):.1f}" height="{py2-py1}" fill="{SLATE_LT}" opacity="0.82"/>')

    for tv in [-5, 0, 3.5, 7, 10, 13, 16]:
        x = gx(tv)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        lbl = f"{tv:g} °C".replace(".", ",").replace("-", "−")
        parts.append(txt(x, py2 + 22, lbl, fs=12.5, fill=SLATE if tv in (0, 7) else INK_SOFT, weight="700" if tv in (0, 7) else "400", anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(px1 - 10, py1 + 12, "100 %", fs=12, fill=INK_SOFT, anchor="end"))
    parts.append(txt(px1 - 10, py2 + 4, "0 %", fs=12, fill=INK_SOFT, anchor="end"))
    parts.append(txt(48, (py1 + py2) / 2, "Effet", fs=13, fill=INK_SOFT, weight="700", anchor="middle"))

    # Utah-like chilling effectiveness curve peaking around 3-6°C, dropping <0 and >10°C
    cpts = [(gx(t), gy(v)) for t, v in [(-5, 0), (-1, 4), (0, 22), (1.5, 65), (3.5, 96), (5.5, 98), (7.2, 82), (9.5, 35), (12, 5), (16, 0)]]
    parts.append(f'<path d="{curve_path(cpts)}" fill="none" stroke="{SLATE}" stroke-width="4.2"/>')
    parts.append(pill(gx(4.2), gy(38), "ZONE ACTIVE : 0 à 7 °C ✓", SLATE, "#FFFDF8", fs=13, w=196, h=26))
    parts.append(txt(gx(-2.8), gy(38), "Gel profond", fs=12.5, fill=INK_SOFT, weight="600", anchor="middle"))
    parts.append(txt(gx(-2.8), gy(20), "(quasi nul)", fs=12, fill=INK_MUTE, anchor="middle"))
    parts.append(txt(gx(12.5), gy(42), "Douceur hivernale (> 10 °C)", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(gx(12.5), gy(22), "ne lève PAS la dormance !", fs=12.5, fill=TERRA, anchor="middle"))

    # Bottom Species Chilling-Hours Horizontal Bar Chart (0 -> 1300 h)!
    parts.append(box(18, 326, 964, 316, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 358, "Besoins cumulés d'heures de froid selon l'espèce fruitière (nov. → fév.)", fs=19, fill=INK, weight="700", serif=True))

    species = [
        ("Amandier · Figuier", "200 – 350 h", 200, 350, OCHRE, OCHRE_LT, "Adaptés hivers doux / Sud"),
        ("Abricotier · Pêcher", "400 – 750 h", 400, 750, GREEN_MID, GREEN_LT, "Floraison précoce (risque gel)"),
        ("Poirier · Prunier", "600 – 950 h", 600, 950, GREEN, GREEN_LT, "Climat tempéré standard"),
        ("Pommier · Cerisier", "800 – 1 200 h", 800, 1200, SLATE, SLATE_LT, "Exigeants en froid hivernal"),
    ]
    bx0, bw_max = 266.0, 520.0
    for hv in [0, 300, 600, 900, 1200]:
        gx_h = bx0 + (hv / 1300.0) * bw_max
        parts.append(f'<line x1="{gx_h:.1f}" y1="376" x2="{gx_h:.1f}" y2="604" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(gx_h, 624, f"{hv} h", fs=12.5, fill=INK_MUTE, weight="600", anchor="middle"))

    for i, (sp, lbl, hmin, hmax, col, bg, note) in enumerate(species):
        ry = 386 + i * 54
        x1 = bx0 + (hmin / 1300.0) * bw_max
        x2 = bx0 + (hmax / 1300.0) * bw_max
        parts.append(txt(42, ry + 24, sp, fs=15.5, fill=INK, weight="700", serif=True))
        parts.append(f'<rect x="{bx0:.1f}" y="{ry+11}" width="{x1-bx0:.1f}" height="16" rx="4" fill="{CREAM}"/>')
        parts.append(f'<rect x="{x1:.1f}" y="{ry+5}" width="{x2-x1:.1f}" height="28" rx="6" fill="{bg}" stroke="{col}" stroke-width="2.2"/>')
        if (x2 - x1) >= 92:
            parts.append(txt((x1 + x2) / 2, ry + 24, lbl, fs=13, fill=col, weight="700", anchor="middle"))
        else:
            parts.append(txt(x2 + 10, ry + 24, lbl, fs=13, fill=col, weight="700", anchor="start"))
        parts.append(txt(802, ry + 24, note, fs=12.8, fill=INK_SOFT))

    parts.append(
        takeaway_bar(
            656,
            "Changement climatique :",
            "en région aux hivers trop doux, un pommier à fort besoin de froid débourre mal et produit peu — choisir des variétés adaptées !",
            "Dormance arboricole",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_alternance_fruitiere() -> str:
    parts = []
    # Top 4-Year Yield Graph: Sawtooth Alternance vs Regular Thinned Harvest!
    parts.append(box(18, 18, 964, 370, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Cycle d'alternance sur 4 ans : arbre non éclairci vs éclairci en juin", fs=20, fill=INK, weight="700", serif=True))

    # Single-row legend
    parts.append(f'<line x1="42" y1="76" x2="74" y2="76" stroke="{TERRA}" stroke-width="3.6" stroke-dasharray="7 4"/>')
    parts.append(txt(82, 81, "Sans éclaircissage (surcharge → année blanche)", fs=13.5, fill=TERRA, weight="700"))
    parts.append(f'<line x1="454" y1="76" x2="486" y2="76" stroke="{GREEN}" stroke-width="4"/>')
    parts.append(txt(494, 81, "Avec éclaircissage en juin (récolte régulière & gros calibre ✓)", fs=13.5, fill=GREEN, weight="700"))

    px1, px2, py1, py2 = 96.0, 940.0, 108.0, 342.0
    yrs = ["Année 1", "Année 2", "Année 3", "Année 4"]
    xs = [px1 + 88 + i * 224 for i in range(4)]

    for yv, lbl in [(0, "0 %"), (50, "50 %"), (100, "100 %")]:
        y = py2 - (yv / 100.0) * (py2 - py1)
        parts.append(f'<line x1="{px1}" y1="{y:.1f}" x2="{px2}" y2="{y:.1f}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(px1 - 10, y + 4.5, lbl, fs=12.5, fill=INK_SOFT, anchor="end"))
    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')

    alt_vals = [96, 12, 94, 14]
    reg_vals = [72, 76, 74, 78]
    alt_pts = [(xs[i], py2 - (alt_vals[i] / 100.0) * (py2 - py1)) for i in range(4)]
    reg_pts = [(xs[i], py2 - (reg_vals[i] / 100.0) * (py2 - py1)) for i in range(4)]

    parts.append(f'<path d="{curve_path(alt_pts)}" fill="none" stroke="{TERRA}" stroke-width="3.6" stroke-dasharray="8 5"/>')
    parts.append(f'<path d="{curve_path(reg_pts)}" fill="none" stroke="{GREEN}" stroke-width="4.2"/>')

    for i in range(4):
        parts.append(txt(xs[i], py2 + 24, yrs[i], fs=14, fill=INK, weight="700", anchor="middle"))
        ax, ay = alt_pts[i]
        rx, ry = reg_pts[i]
        parts.append(f'<circle cx="{ax:.1f}" cy="{ay:.1f}" r="7" fill="{TERRA}" stroke="#fff" stroke-width="2"/>')
        parts.append(f'<circle cx="{rx:.1f}" cy="{ry:.1f}" r="7.5" fill="{GREEN}" stroke="#fff" stroke-width="2"/>')
        if i in (0, 2):
            parts.append(txt(ax, ay - 14, "Surcharge petits fruits", fs=12.5, fill=TERRA, weight="700", anchor="middle"))
        else:
            parts.append(txt(ax, ay - 14, "Quasi zéro fruit !", fs=12.5, fill=TERRA, weight="700", anchor="middle"))

    # Bottom Split: Biological Mechanism (Gibberellins!) vs June Thinning Gesture!
    parts.append(box(18, 404, 474, 238, fill=TERRA_LT, stroke=TERRA, sw=1.8))
    parts.append(txt(42, 438, "Pourquoi l'arbre saute une année ?", fs=18, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        42, 468,
        [
            "1. En année de surcharge, chaque fruit contient",
            "   5 à 10 pépins en cours de formation.",
            "2. Ces milliers de pépins libèrent des hormones",
            "   (GIBBÉRELLINES) dans les rameaux en juin–juillet.",
            "3. Les gibbérellines BLOQUENT l'induction florale",
            "   des bourgeons de l'année N+1 → zéro fleur l'an",
            "   suivant (surtout pommier, poirier, olivier) !",
        ],
        fs=13.8, lh=22.5, fill=INK,
    ))

    parts.append(box(508, 404, 474, 238, fill=GREEN_LT, stroke=GREEN, sw=1.8))
    parts.append(txt(532, 438, "✓ Parade : l'éclaircissage manuel en juin", fs=18, fill=GREEN, weight="700", serif=True))

    # Visual fruit cluster thinning diagram (5 small fruits -> 1 big central fruit!)
    # Before cluster (x=612)
    parts.append(f'<line x1="566" y1="484" x2="668" y2="484" stroke="{UMBER}" stroke-width="5" stroke-linecap="round"/>')
    for dx, dy, keep in [(-32, 42, False), (-16, 52, False), (0, 56, True), (16, 52, False), (32, 42, False)]:
        fx, fy = 617 + dx, 484 + dy
        parts.append(f'<line x1="617" y1="484" x2="{fx}" y2="{fy-12}" stroke="{GREEN}" stroke-width="2"/>')
        parts.append(f'<circle cx="{fx}" cy="{fy}" r="13" fill="{GREEN if keep else TERRA_LT}" stroke="{GREEN if keep else TERRA}" stroke-width="2"/>')
        if not keep:
            parts.append(txt(fx, fy + 4, "✗", fs=12, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(617, 574, "Bouquet de 5 fruits", fs=13, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(617, 592, "(après chute de juin)", fs=12, fill=INK_SOFT, anchor="middle"))

    parts.append(arrow(696, 524, 754, 524, GREEN, "green", sw=3.8))
    parts.append(txt(725, 512, "Sécateur", fs=12, fill=GREEN, weight="700", anchor="middle"))

    # After cluster: 1 big ripe apple! (x=854)
    parts.append(f'<line x1="806" y1="484" x2="908" y2="484" stroke="{UMBER}" stroke-width="5" stroke-linecap="round"/>')
    parts.append(f'<line x1="857" y1="484" x2="857" y2="512" stroke="{GREEN}" stroke-width="3"/>')
    parts.append(f'<circle cx="857" cy="536" r="24" fill="{TERRA}" opacity="0.88" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(857, 586, "1 seul beau fruit / bouquet", fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(857, 606, "(espacés de ~10–15 cm)", fs=12.5, fill=INK_SOFT, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Triple gain :",
            "éclaircir tôt en juin supprime l'alternance, double le calibre/sucre des fruits ET évite la casse des branches !",
            "Taille & conduite fruitière",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_acrotonie() -> str:
    parts = []
    # Left panel: Vertical Branch (90°) -> Strong Acrotony -> Sterile Gourmands!
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(255, 50, "RAMEAU VERTICAL (90°) : FORTE ACROTONIE", TERRA, TERRA_LT, fs=14, w=368, h=30))
    parts.append(txt(255, 86, "La sève brute fonce tout droit vers le sommet !", fs=14, fill=INK_SOFT, anchor="middle"))

    # Vertical branch x=216, y=132..516
    parts.append(f'<rect x="208" y="142" width="18" height="366" rx="7" fill="{UMBER_LT}" stroke="{UMBER}" stroke-width="2.2"/>')
    # Big vigorous sterile shoots ONLY at top!
    parts.append(f'<path d="M 217,146 L 180,98 M 217,146 L 217,90 M 217,146 L 254,98" fill="none" stroke="{GREEN}" stroke-width="5" stroke-linecap="round"/>')
    parts.append(pill(354, 126, "Gourmands vigoureux", TERRA, TERRA_LT, fs=13, w=178, h=26))
    parts.append(txt(354, 154, "(beaucoup de bois,", fs=12.5, fill=INK_SOFT, anchor="middle"))
    parts.append(txt(354, 170, "zéro fleur !)", fs=12.5, fill=TERRA, weight="700", anchor="middle"))

    # Strong thick upward sap arrow right beside vertical stem
    parts.append(arrow(176, 488, 176, 152, SLATE, "slate", sw=5.5))
    parts.append(txt(124, 326, "Sève brute", fs=14, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(124, 346, "rapide ↑", fs=14, fill=SLATE, weight="700", anchor="middle"))

    # Downward auxin inhibiting lower buds
    parts.append(arrow(250, 172, 250, 446, OCHRE, "ochre", sw=2.6, dash="5 4"))
    parts.append(txt(348, 286, "Auxine descendante", fs=13.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(348, 306, "inhibe les bourgeons bas", fs=12.8, fill=INK_SOFT, anchor="middle"))

    # Tiny dormant inhibited buds along lower half
    for by in [348, 404, 458]:
        parts.append(f'<circle cx="204" cy="{by}" r="4.5" fill="{INK_MUTE}"/>')
        parts.append(f'<circle cx="230" cy="{by+16}" r="4.5" fill="{INK_MUTE}"/>')
    parts.append(txt(348, 434, "Base dégarnie", fs=14, fill=INK_SOFT, weight="700", anchor="middle"))
    parts.append(txt(348, 454, "(yeux latents)", fs=12.8, fill=INK_MUTE, anchor="middle"))

    parts.append(box(42, 534, 426, 88, fill=TERRA_LT, stroke=TERRA, sw=1.4, rx=9))
    parts.append(lines_txt(
        60, 562,
        [
            "• Effet « chasse d'eau » : l'arbre s'élève vite en bois",
            "  vertical (compétition forestière pour la lumière),",
            "  mais tarde des années à porter des fruits !",
        ],
        fs=13.5, lh=21, fill=INK,
    ))

    # Right panel: Bent / Arched Branch (Arcure 0-30°) -> Fruit Buds!
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=GREEN, sw=2.0))
    parts.append(pill(745, 50, "✓  ARCURE À L'HORIZONTALE (0–30°) : FRUITS !", GREEN, GREEN_LT, fs=14, w=368, h=30))
    parts.append(txt(745, 86, "Incliner le rameau freine la sève et induit les fleurs", fs=14, fill=GREEN, weight="700", anchor="middle"))

    # Main trunk left + gently arched branch bending right with tie string & weight!
    parts.append(f'<rect x="556" y="182" width="22" height="316" rx="6" fill="{UMBER_LT}" stroke="{UMBER}" stroke-width="2.2"/>')
    # Gently arched branch curving horizontally!
    parts.append(f'<path d="M 578,312 Q 674,234 918,284" fill="none" stroke="{UMBER}" stroke-width="14" stroke-linecap="round"/>')
    parts.append(f'<path d="M 578,312 Q 674,234 918,284" fill="none" stroke="{UMBER_LT}" stroke-width="9" stroke-linecap="round"/>')

    # Tie string down to stake/weight holding the arch gently!
    parts.append(f'<line x1="876" y1="282" x2="876" y2="478" stroke="{INK_SOFT}" stroke-width="2" stroke-dasharray="5 4"/>')
    parts.append(box(854, 478, 44, 24, fill=CREAM, stroke=INK, sw=1.6, rx=5))
    parts.append(txt(876, 495, "Lien", fs=11.5, fill=INK, weight="700", anchor="middle"))

    # Slowed sap arrow distributed evenly along branch
    parts.append(arrow(594, 294, 714, 256, SLATE, "slate", sw=3, dash="5 3"))
    parts.append(txt(690, 298, "Sève freinée", fs=13.5, fill=SLATE, weight="700", anchor="middle"))

    # Plump flower/fruit spurs (dards & lambourdes) sprouting evenly along arched wood!
    for fx, fy in [(642, 258), (702, 248), (762, 254), (820, 264)]:
        parts.append(f'<line x1="{fx}" y1="{fy}" x2="{fx}" y2="{fy-24}" stroke="{GREEN}" stroke-width="3.2"/>')
        parts.append(f'<circle cx="{fx}" cy="{fy-30}" r="11" fill="#F8E2DC" stroke="{TERRA}" stroke-width="2"/>')
        parts.append(f'<circle cx="{fx}" cy="{fy-30}" r="4" fill="{OCHRE}"/>')
    parts.append(pill(748, 176, "Dards & boutons à fleurs (mise à fruits !)", GREEN, GREEN_LT, fs=13.5, w=306, h=28))

    # Angle indicator arc
    parts.append(txt(660, 344, "Angle ouvert (60–90° du tronc)", fs=13.5, fill=GREEN, weight="700"))
    parts.append(txt(660, 364, "sans plier ni casser l'écorce", fs=12.8, fill=INK_SOFT))

    parts.append(box(532, 534, 426, 88, fill=GREEN_LT, stroke=GREEN, sw=1.4, rx=9))
    parts.append(lines_txt(
        550, 562,
        [
            "• Technique douce sans sécateur : attacher ou lester",
            "  les jeunes rameaux souples de juin à septembre.",
            "• Mise à fruits avancée de 2 à 3 ans sur jeunes arbres !",
        ],
        fs=13.5, lh=21, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Contraire (basitonie) :",
            "les arbustes (noisetier, cassis, framboisier) poussent prioritairement depuis la BASE ; les arbres par le SOMMET.",
            "Architecture des arbres",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_pectine_maturite_climacterique() -> str:
    parts = []
    # Left panel: Pectin Gel Chemistry (Confitures!)
    parts.append(box(18, 18, 446, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(pill(241, 50, "1 · PECTINE (gel naturel confitures)", OCHRE, OCHRE_LT, fs=14.5, w=322, h=30))
    parts.append(txt(241, 86, "Polysaccharide des parois végétales : 3 clés pour gélifier", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Equilibrium triangle of 3 factors: Pectine + Acidité + Sucre -> 3D Gel!
    parts.append(f'<polygon points="241,126 112,286 370,286" fill="{OCHRE_LT}" opacity="0.55" stroke="{OCHRE}" stroke-width="2.4"/>')
    parts.append(pill(241, 126, "Pectine", GREEN, GREEN_LT, fs=14.5, w=110, h=30))
    parts.append(pill(112, 286, "Acidité (pH ~3,2)", TERRA, TERRA_LT, fs=13, w=146, h=28))
    parts.append(pill(370, 286, "Sucre (captage H₂O)", SLATE, SLATE_LT, fs=13, w=156, h=28))
    parts.append(f'<circle cx="241" cy="230" r="34" fill="#FFFDF8" stroke="{OCHRE}" stroke-width="2.2"/>')
    parts.append(txt(241, 226, "GEL", fs=17, fill=OCHRE, weight="700", anchor="middle", serif=True))
    parts.append(txt(241, 245, "réseau 3D", fs=12, fill=INK_SOFT, anchor="middle"))

    # Rich vs Poor Pectin Fruits comparison
    parts.append(box(40, 326, 402, 140, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=10))
    parts.append(txt(58, 354, "✓ Fruits RICHES en pectine (prisent seuls) :", fs=14.5, fill=GREEN, weight="700"))
    parts.append(lines_txt(
        58, 382,
        ["• Coing, pomme (pépins & peau ++)", "• Groseille, cassis, mûre, myrtille", "• Agrumes (ziste blanc du citron & orange)."],
        fs=13.6, lh=23, fill=INK,
    ))

    parts.append(box(40, 480, 402, 140, fill=TERRA_LT, stroke=TERRA, sw=1.5, rx=10))
    parts.append(txt(58, 508, "Fruits PAUVRES en pectine (ajouter citron/pomme) :", fs=14.2, fill=TERRA, weight="700"))
    parts.append(lines_txt(
        58, 536,
        ["• Fraise, cerise, pêche, abricot, figue, poire", "• Astuce bio : glisser un nouet de pépins de", "  pomme ou un jus de citron dans la bassine !"],
        fs=13.6, lh=23, fill=INK,
    ))

    # Right panel: Climacteric vs Non-Climacteric Post-Harvest Ethylene Curve!
    parts.append(box(482, 18, 500, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(732, 50, "2 · FRUIT CLIMACTÉRIQUE (éthylène C₂H₄)", GREEN, GREEN_LT, fs=14.5, w=366, h=30))
    parts.append(txt(732, 86, "Continue-t-il de mûrir APRÈS la cueillette ?", fs=14, fill=INK_SOFT, anchor="middle"))

    # Ethylene/Respiration graph (y=114..320)
    gx1, gx2, gy1, gy2 = 532.0, 950.0, 120.0, 316.0
    parts.append(f'<line x1="{gx1}" y1="{gy1}" x2="{gx1}" y2="{gy2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{gx1}" y1="{gy2}" x2="{gx2}" y2="{gy2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(gx1 - 8, gy1 + 10, "C₂H₄", fs=12.5, fill=TERRA, weight="700", anchor="end"))
    parts.append(txt(741, gy2 + 22, "Temps après cueillette →", fs=13, fill=INK_SOFT, weight="600", anchor="middle"))

    # Harvest vertical line
    xh = gx1 + 92
    parts.append(f'<line x1="{xh}" y1="{gy1}" x2="{xh}" y2="{gy2}" stroke="{OCHRE}" stroke-width="2" stroke-dasharray="5 4"/>')
    parts.append(pill(xh, gy1 + 14, "Cueillette", OCHRE, OCHRE_LT, fs=12, w=82, h=22))

    # Climacteric sharp ethylene peak curve (terracotta)
    cl_pts = [(gx1 + u * (gx2 - gx1), gy2 - 14 - 156 * math.exp(-((u - 0.56) ** 2) / 0.025)) for u in [k / 40.0 for k in range(41)]]
    # Non-climacteric flat declining line (slate)
    ncl_pts = [(gx1 + u * (gx2 - gx1), gy2 - 22 + 6 * u) for u in [k / 40.0 for k in range(41)]]
    parts.append(f'<path d="{curve_path(cl_pts)}" fill="none" stroke="{TERRA}" stroke-width="4"/>')
    parts.append(f'<path d="{curve_path(ncl_pts)}" fill="none" stroke="{SLATE}" stroke-width="3.2" stroke-dasharray="7 4"/>')
    parts.append(txt(gx1 + 0.56 * (gx2 - gx1), gy1 + 14, "Pic d'éthylène (C₂H₄) ↑", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(gx1 + 0.72 * (gx2 - gx1), gy2 - 32, "Non-climactérique (plat)", fs=12.5, fill=SLATE, weight="700", anchor="middle"))

    # 2 lists below curve
    parts.append(box(506, 356, 452, 128, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=10))
    parts.append(txt(524, 384, "✓ Climactériques (mûrissent en cagette) :", fs=14.8, fill=OCHRE, weight="700"))
    parts.append(lines_txt(
        524, 412,
        ["Pomme, poire, pêche, abricot, prune, tomate, kiwi,", "banane, melon, avocat — l'amidon devient sucre !", "⚠ 1 pomme mûre fait mûrir (ou pourrir) tout le panier."],
        fs=13.2, lh=21, fill=INK,
    ))

    parts.append(box(506, 498, 452, 122, fill=SLATE_LT, stroke=SLATE, sw=1.5, rx=10))
    parts.append(txt(524, 526, "Non-climactériques (CUEILLIR À MATURITÉ !) :", fs=14.8, fill=SLATE, weight="700"))
    parts.append(lines_txt(
        524, 554,
        ["Cerise, fraise, framboise, raisin, agrumes, groseille :", "une fois détachés, ils ne fabriquent PLUS de sucre", "(seule la couleur peut évoluer légèrement)."],
        fs=13.2, lh=21, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Conservation verger :",
            "isoler les pommes (fortes émettrices d'éthylène) des légumes-racines et des poires qu'on veut garder fermes !",
            "Transformation & maturité",
            accent=OCHRE,
        )
    )
    return "".join(parts)


def plate_agriculture_syntropique() -> str:
    parts = []
    # Main Multi-Strata Forest-Garden Cross-Section (Ernst Götsch!)
    parts.append(box(18, 18, 964, 488, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 50, "Système agroforestier dynamique stratifié (Ernst Götsch) : imiter la forêt", fs=19.5, fill=GREEN, weight="700", serif=True))

    # Sun & Photosynthesis top-right
    parts.append(sun_icon(884, 96, r=24, color=OCHRE))
    parts.append(txt(884, 146, "Lumière captée", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(884, 162, "sur 4 étages !", fs=12.5, fill=OCHRE, weight="700", anchor="middle"))

    # Horizontal strata guides on left
    strata = [
        (114, "Émergente", "Arbres biomasse taillés", GREEN),
        (210, "Haute", "Grands fruitiers", GREEN_MID),
        (296, "Moyenne", "Arbustes & petits fruits", OCHRE),
        (366, "Basse", "Légumes annuels", SLATE),
    ]
    for sy, st, sd, col in strata:
        parts.append(f'<line x1="184" y1="{sy}" x2="796" y2="{sy}" stroke="{LINE}" stroke-width="1" stroke-dasharray="4 5"/>')
        parts.append(txt(40, sy + 4, st, fs=14.5, fill=col, weight="700", serif=True))
        parts.append(txt(40, sy + 21, sd, fs=12, fill=INK_SOFT))

    # Rich Mulch + Living Soil at bottom (y=398..486)
    parts.append(f'<rect x="184" y="394" width="626" height="24" rx="5" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.6"/>')
    parts.append('<rect x="184" y="394" width="626" height="24" fill="url(#hatch-straw)"/>')
    parts.append(txt(497, 411, "Paillis massif issu de la taille régulière (BRF + feuilles → humus rapide)", fs=12.8, fill=UMBER, weight="700", anchor="middle"))

    parts.append(f'<rect x="184" y="418" width="626" height="68" rx="6" fill="#8C6D4E" stroke="{INK}" stroke-width="1.6"/>')
    parts.append('<rect x="184" y="418" width="626" height="68" fill="url(#hatch-soil)"/>')
    parts.append(txt(497, 458, "Sol vivant hyper-actif : mycorhizes, racines étagées & stockage d'eau", fs=13.5, fill="#FFFDF8", weight="700", anchor="middle"))

    # Draw the 4 plant strata densely packed along the tree line!
    # 1. Emergent biomass trees (x=296, x=698)
    for tx in [296, 698]:
        parts.append(f'<rect x="{tx-8}" y="138" width="16" height="256" fill="{UMBER}" stroke="{INK}" stroke-width="1.6"/>')
        parts.append(f'<ellipse cx="{tx}" cy="118" rx="66" ry="38" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.2"/>')
        parts.append(txt(tx, 122, "Arbre biomasse", fs=12.5, fill=GREEN, weight="700", anchor="middle"))
    # Pruning cut arrows dropping biomass down to mulch!
    parts.append(arrow(756, 148, 756, 386, OCHRE, "ochre", sw=3.2, dash="6 4"))
    parts.append(pill(872, 266, "Taille / recépage", OCHRE, OCHRE_LT, fs=13.5, w=156, h=28))
    parts.append(lines_txt(872, 304, ["Relance la vigueur,", "donne la lumière", "et nourrit le sol !"], fs=12.8, lh=18.5, fill=INK_SOFT, anchor="middle"))

    # 2. High Fruit Tree (center x=497)
    parts.append(f'<rect x="490" y="220" width="14" height="174" fill="{UMBER}" stroke="{INK}" stroke-width="1.5"/>')
    parts.append(f'<ellipse cx="497" cy="204" rx="58" ry="34" fill="#CBE2CB" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(txt(497, 208, "Fruitier", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    # 3. Medium Shrubs (x=396, x=598)
    for sx in [396, 598]:
        parts.append(f'<line x1="{sx}" y1="306" x2="{sx}" y2="394" stroke="{UMBER}" stroke-width="4.5"/>')
        parts.append(f'<ellipse cx="{sx}" cy="296" rx="34" ry="24" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="1.8"/>')
        parts.append(txt(sx, 300, "Arbuste", fs=12, fill=UMBER, weight="700", anchor="middle"))

    # 4. Low Annual Vegetables between trunks!
    for vx in [226, 348, 446, 548, 648]:
        parts.append(leaf_icon(vx, 372, 0.72, -25, SLATE_LT, SLATE))
        parts.append(leaf_icon(vx + 14, 372, 0.72, 25, SLATE_LT, SLATE))

    # Bottom Temporal Succession Strip: An 1 -> An 3 -> An 10+
    parts.append(box(18, 520, 964, 122, fill=CARD, stroke=OCHRE, sw=1.6))
    succ = [
        (40, 272, "An 1 · Placenta (annuels)", "Radis, laitues, haricots, courges récoltés dès le 1ᵉʳ été", SLATE, SLATE_LT),
        (364, 272, "An 3–5 · Secondaire", "Petits fruits (cassis, framboise), aromatiques & biomasse", OCHRE, OCHRE_LT),
        (688, 272, "An 10+ · Climax fruitier", "Pommiers, noyers, châtaigniers + sol forestier profond ✓", GREEN, GREEN_LT),
    ]
    for sx, sw, t1, t2, col, bg in succ:
        parts.append(box(sx, 538, sw, 86, fill=bg, stroke=col, sw=1.6, rx=9))
        parts.append(txt(sx + sw / 2, 566, t1, fs=15, fill=col, weight="700", anchor="middle", serif=True))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 35:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(sx + sw / 2, 590, lns, fs=12.4, lh=17, fill=INK, anchor="middle"))
    parts.append(arrow(316, 581, 358, 581, OCHRE, "ochre", sw=3.2))
    parts.append(arrow(640, 581, 682, 581, GREEN, "green", sw=3.2))

    parts.append(
        takeaway_bar(
            656,
            "Syntropie ≠ Entropie :",
            "au lieu d'épuiser le milieu, le système accumule chaque année plus de vie, de carbone et d'eau !",
            "Agroforesterie dynamique",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_maraichage_sol_vivant_msv() -> str:
    parts = []
    # Main Stratified Living Soil Cross-Section (x=18..642) + 4 MSV Pillars Right (x=658..982)
    parts.append(box(18, 18, 624, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(42, 50, "Coupe MSV : le sol se travaille seul par sa biologie", fs=18.5, fill=GREEN, weight="700", serif=True))

    # Above ground: Vegetables growing through thick mulch + Crossed-out plow!
    for vx in [134, 276, 418]:
        parts.append(f'<line x1="{vx}" y1="184" x2="{vx}" y2="128" stroke="{GREEN}" stroke-width="5"/>')
        parts.append(leaf_icon(vx - 22, 134, 0.85, -45, "#B7DBB9", GREEN))
        parts.append(leaf_icon(vx + 22, 134, 0.85, 45, "#B7DBB9", GREEN))
    parts.append(pill(548, 128, "✗ Zéro labour / fraise", TERRA, TERRA_LT, fs=13.5, w=164, h=28))

    # Layer 1: Thick Permanent Organic Mulch (y=184..252)
    parts.append(f'<rect x="42" y="184" width="576" height="68" rx="6" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2"/>')
    parts.append('<rect x="42" y="184" width="576" height="68" fill="url(#hatch-straw)"/>')
    parts.append(txt(330, 212, "1. Couverture permanente massive (10–25 cm)", fs=15.5, fill=UMBER, weight="700", anchor="middle", serif=True))
    parts.append(txt(330, 234, "Foin · Paille · BRF · Compost déchets verts · Couverts végétaux", fs=13, fill=INK, anchor="middle"))

    # Layer 2: Humus Interface (Epigeic worms & saprophytic fungi, y=252..346)
    parts.append(f'<rect x="42" y="252" width="576" height="94" fill="#6F563D" stroke="{INK}" stroke-width="1.6"/>')
    # White fungal mycelium threads
    for mx in [76, 198, 468, 540]:
        parts.append(f'<path d="M {mx},262 Q {mx+20},274 {mx+10},290 M {mx+10},272 L {mx+34},266" fill="none" stroke="#FFFDF8" stroke-width="1.5" opacity="0.58"/>')

    # Layer 3: Deep Living Soil with Anecic Earthworm Vertical Burrows (y=346..560)
    parts.append(f'<rect x="42" y="346" width="576" height="218" rx="6" fill="#9E8061" stroke="{INK}" stroke-width="1.8"/>')
    parts.append('<rect x="42" y="346" width="576" height="218" fill="url(#hatch-soil)"/>')
    # Vertical anecic worm tunnels + pink worms + deep roots!
    for tx in [134, 276, 418, 540]:
        parts.append(f'<path d="M {tx},254 Q {tx-10},370 {tx+6},544" fill="none" stroke="#59422B" stroke-width="11" stroke-linecap="round"/>')
        if tx in (276, 540):
            parts.append(f'<path d="M {tx-2},388 Q {tx+4},418 {tx-3},450" fill="none" stroke="#E09482" stroke-width="5.5" stroke-linecap="round"/>')
    # Deep vegetable roots descending through worm channels
    for rx in [134, 418]:
        parts.append(f'<path d="M {rx},254 Q {rx-12},346 {rx+4},456 M {rx-6},336 L {rx-34},372 M {rx-2},382 L {rx+28},418" fill="none" stroke="#F7F2E6" stroke-width="3.2" stroke-linecap="round"/>')

    # Layer 2 label card ON TOP of tunnels so text is 100% legible
    parts.append(box(82, 266, 496, 62, fill="#56412D", fill_opacity="0.93", stroke=OCHRE_LT, sw=1.2, rx=10))
    parts.append(txt(330, 292, "2. Zone de digestion active (0 à −10 cm)", fs=15.5, fill="#FFFDF8", weight="700", anchor="middle", serif=True))
    parts.append(txt(330, 316, "Champignons saprophytes + vers épigés + cloportes → humus noir", fs=12.8, fill=OCHRE_LT, anchor="middle"))

    parts.append(pill(330, 504, "3. Vers anéciques = laboureurs verticaux (−40 cm+)", "#FFFDF8", INK, fs=13.5, w=388, h=28))
    parts.append(txt(330, 546, "Aération, drainage naturel, agrégats stables & réserve en eau × 2 !", fs=13.5, fill="#FFFDF8", weight="700", anchor="middle"))

    parts.append(txt(330, 604, "Apports fréquents : 100 à 300 m³/ha de matière organique (foin/compost/BRF) les 1ʳᵉˢ années.", fs=13, fill=INK_SOFT, weight="600", anchor="middle"))

    # Right panel: The 4 MSV Pillars
    parts.append(box(658, 18, 324, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(txt(820, 52, "Les 4 piliers du MSV", fs=20, fill=OCHRE, weight="700", anchor="middle", serif=True))

    pils = [
        ("1. Zéro travail mécanique", "Ni labour ni motoculteur : protège les réseaux de mycorhizes et les galeries de vers.", TERRA, TERRA_LT),
        ("2. Couverture permanente", "Jamais de sol nu ! Paillages épais (foin, paille, BRF, compost) ou bâche d'occultation.", OCHRE, OCHRE_LT),
        ("3. Couverts végétaux", "Engrais verts (seigle, vesce, phacélie) nourrissent la rhizosphère entre deux légumes.", GREEN, GREEN_LT),
        ("4. Gérer la faim d'azote", "C/N équilibré : compenser les apports très carbonés (paille/BRF) par tontes, foin ou compost.", SLATE, SLATE_LT),
    ]
    for i, (pt, pd, col, bg) in enumerate(pils):
        py = 78 + i * 138
        parts.append(box(678, py, 284, 122, fill=bg, stroke=col, sw=1.5, rx=10))
        parts.append(txt(694, py + 28, pt, fs=15, fill=col, weight="700", serif=True))
        words, lns, cur = pd.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 34:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(694, py + 54, lns, fs=13, lh=19, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Approche française :",
            "le MSV remplace le carburant mécanique par l'énergie solaire stockée dans la biomasse végétale !",
            "Maraîchage sur Sol Vivant",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_biodynamie() -> str:
    parts = []
    # Top Context Strip
    parts.append(box(18, 18, 964, 96, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(500, 52, "Distinction scientifique : socle agronomique mesuré vs pratiques non démontrées", fs=20, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(txt(500, 82, "Courant fondé en 1924 par Rudolf Steiner (anthroposophie) · Labels privés Demeter & Biodyvin (en plus du bio UE).", fs=14, fill=INK_SOFT, anchor="middle"))

    # Left panel: Proven Agronomic Base (Measured Benefits!)
    parts.append(box(18, 130, 474, 512, fill=GREEN_LT, stroke=GREEN, sw=2.0))
    parts.append(pill(255, 164, "✓  SOCLE AGRONOMIQUE MESURÉ", GREEN, "#FFFDF8", fs=14.5, w=328, h=30))
    parts.append(txt(255, 202, "Bénéfices démontrés par les essais comparatifs (ex. essai DOK, Suisse)", fs=13, fill=GREEN, weight="700", anchor="middle"))

    proven = [
        ("Cahier des charges bio très exigeant", "Zéro intrant chimique de synthèse, plafonds de cuivre encore plus bas qu'en AB standard."),
        ("Compostage soigné & matière organique", "Apports réguliers de composts mûrs bien conduits → humus élevé et activité microbienne forte."),
        ("Polyculture–élevage & autonomie", "Lien au sol strict (troupeau sur la ferme produisant son propre fumier et fourrage)."),
        ("Biodiversité & structure du sol", "Haies, bandes fleuries, rotations longues → sol vivant et biodiversité fonctionnelle riches."),
    ]
    for i, (t1, t2) in enumerate(proven):
        py = 224 + i * 100
        parts.append(box(40, py, 430, 86, fill="#FFFDF8", stroke=GREEN, sw=1.4, rx=9))
        parts.append(txt(58, py + 26, "✓ " + t1, fs=14.8, fill=GREEN, weight="700"))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 52:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(58, py + 50, lns, fs=13, lh=18.5, fill=INK))

    # Right panel: Specific Anthroposophical Practices (Unproven in controlled trials!)
    parts.append(box(508, 130, 474, 512, fill=OCHRE_LT, stroke=OCHRE, sw=2.0))
    parts.append(pill(745, 164, "?  SPÉCIFICITÉS NON DÉMONTRÉES", OCHRE, "#FFFDF8", fs=14.5, w=328, h=30))
    parts.append(txt(745, 202, "Efficacité propre NON prouvée en essais contrôlés (vs bio équivalent)", fs=13, fill=UMBER, weight="700", anchor="middle"))

    unproven = [
        ("Préparation 500 (bouse de corne)", "Bouse fermentée en corne de vache enterrée l'hiver, puis diluée en très faible dose (~100 g/ha)."),
        ("Préparation 501 (silice de corne)", "Quartz broyé pulvérisé en brouillard fin (~4 g/ha) censé capter les « forces de lumière »."),
        ("Dynamisation en vortex (1 heure)", "Brassage alterné horaire/anti-horaire dans l'eau pour « informer » la préparation."),
        ("Calendrier lunaire & planétaire", "Jours racines/feuilles/fleurs/fruits : les méta-analyses scientifiques ne montrent pas d'effet mesurable."),
    ]
    for i, (t1, t2) in enumerate(unproven):
        py = 224 + i * 100
        parts.append(box(530, py, 430, 86, fill="#FFFDF8", stroke=OCHRE, sw=1.4, rx=9))
        parts.append(txt(548, py + 26, "• " + t1, fs=14.8, fill=OCHRE, weight="700"))
        words, lns, cur = t2.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 52:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(548, py + 50, lns, fs=13, lh=18.5, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Esprit critique :",
            "les bons résultats d'une ferme biodynamique s'expliquent surtout par son haut soin agronomique (compost, sol vivant, observation) !",
            "Bilan scientifique objectif",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_phytoremediation() -> str:
    parts = []
    # Top Split: 2 Biological Mechanisms (Organic Degradation vs Slow Metal Extraction)
    # Left: Rhizodégradation (Organic pollutants — effective!)
    parts.append(box(18, 18, 474, 434, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(pill(255, 50, "1 · RHIZODÉGRADATION (hydrocarbures)", GREEN, GREEN_LT, fs=14, w=364, h=30))
    parts.append(txt(255, 84, "Molécules organiques cassées par les microbes des racines", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Plant + rhizosphere degrading organic molecules into CO2 + H2O
    parts.append(f'<rect x="44" y="204" width="422" height="156" rx="8" fill="#B89B7A" stroke="{INK}" stroke-width="1.6"/>')
    parts.append(f'<line x1="255" y1="204" x2="255" y2="118" stroke="{GREEN}" stroke-width="6"/>')
    parts.append(leaf_icon(224, 134, 0.9, -45, GREEN_LT, GREEN))
    parts.append(leaf_icon(286, 134, 0.9, 45, GREEN_LT, GREEN))
    parts.append(f'<path d="M 255,204 L 255,336 M 255,234 L 180,310 M 255,244 L 330,314" fill="none" stroke="#F6EFE2" stroke-width="4.5" stroke-linecap="round"/>')
    parts.append(pill(126, 260, "Hydrocarbures", TERRA, TERRA_LT, fs=12.5, w=124, h=24))
    parts.append(arrow(192, 260, 238, 260, GREEN, "green", sw=2.6))
    parts.append(pill(378, 260, "CO₂ + H₂O ✓", GREEN, GREEN_LT, fs=12.5, w=116, h=24))
    parts.append(arrow(274, 260, 316, 260, GREEN, "green", sw=2.6))
    parts.append(txt(255, 344, "Bactéries de la rhizosphère digèrent certains polluants organiques", fs=12.6, fill="#FFFDF8", weight="700", anchor="middle"))

    parts.append(txt(255, 396, "✓ Efficacité réelle sur hydrocarbures légers / solvants", fs=14, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(255, 422, "(en quelques mois à quelques années).", fs=13.2, fill=INK_SOFT, anchor="middle"))

    # Right: Phytoextraction (Heavy metals — VERY SLOW!)
    parts.append(box(508, 18, 474, 434, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(pill(745, 50, "2 · PHYTOEXTRACTION (métaux lourds)", OCHRE, OCHRE_LT, fs=14, w=364, h=30))
    parts.append(txt(745, 84, "Plantes hyperaccumulatrices (moutarde indienne, tabouret)", fs=13.5, fill=INK_SOFT, anchor="middle"))

    parts.append(f'<rect x="534" y="204" width="422" height="156" rx="8" fill="#A68F79" stroke="{INK}" stroke-width="1.6"/>')
    parts.append(f'<line x1="745" y1="204" x2="745" y2="118" stroke="{OCHRE}" stroke-width="6"/>')
    parts.append(leaf_icon(714, 134, 0.9, -45, OCHRE_LT, OCHRE))
    parts.append(leaf_icon(776, 134, 0.9, 45, OCHRE_LT, OCHRE))
    parts.append(f'<path d="M 745,204 L 745,332 M 745,244 L 680,314 M 745,244 L 810,314" fill="none" stroke="#F6EFE2" stroke-width="4.5" stroke-linecap="round"/>')
    # Slow upward metal arrow + disposal warning!
    parts.append(arrow(745, 316, 745, 166, TERRA, "terra", sw=3.2, dash="5 4"))
    for mx, my, sym in [(624, 286, "Pb"), (866, 286, "Cd"), (676, 330, "Zn")]:
        parts.append(f'<circle cx="{mx}" cy="{my}" r="16" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="1.8"/>')
        parts.append(txt(mx, my + 5, sym, fs=12.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(pill(872, 138, "✗ Ne PAS composter !", TERRA, TERRA_LT, fs=12.5, w=156, h=24))
    parts.append(txt(745, 344, "Récolter & évacuer en filière déchets (sinon le métal retombe au sol)", fs=12.2, fill="#FFFDF8", weight="700", anchor="middle"))

    parts.append(txt(745, 396, "⚠ Très lent pour le plomb (Pb) : 20 à 100+ ans !", fs=14, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(745, 422, "(le plomb est trop peu soluble pour être pompé vite)", fs=13.2, fill=INK_SOFT, anchor="middle"))

    # Bottom Urban-Garden Reality Check Box!
    parts.append(box(18, 468, 964, 174, fill=SLATE_LT, stroke=SLATE, sw=1.8))
    parts.append(txt(42, 502, "Réalité pratique en jardin urbain contaminé au plomb (Pb) :", fs=18, fill=SLATE, weight="700", serif=True))

    # Mini raised bed schematic + clear verdict
    parts.append(box(44, 522, 232, 102, fill="#FFFDF8", stroke=GREEN, sw=1.8, rx=8))
    parts.append(f'<rect x="64" y="538" width="192" height="44" fill="#6F563D" stroke="{INK}" stroke-width="1.4"/>')
    parts.append(txt(160, 565, "Terre saine (≥ 40 cm)", fs=13, fill="#FFFDF8", weight="700", anchor="middle"))
    parts.append(f'<line x1="56" y1="586" x2="264" y2="586" stroke="{SLATE}" stroke-width="4" stroke-dasharray="6 3"/>')
    parts.append(txt(160, 608, "Géotextile séparateur · Sol pollué dessous", fs=11, fill=TERRA, weight="700", anchor="middle"))

    parts.append(lines_txt(
        304, 536,
        [
            "• Ne comptez PAS sur 2 ans de tournesols pour dépolluer un sol urbain riche en plomb :",
            "  l'extraction réelle est de < 1 % du stock par an.",
            "• Solutions sûres et immédiates : cultiver en BACS HORS-SOL (terre saine + géotextile)",
            "  ou bloquer la biodisponibilité (pH neutre + humus + paillis anti-éclaboussures).",
        ],
        fs=13.8, lh=23, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Avant de cultiver en ville :",
            "faire analyser le sol (Pb, Cd, As, HAP) sur anciens terrains industriels, vergers ou remblais !",
            "Dépollution par les plantes",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_biodisponibilite_metaux_lourds() -> str:
    parts = []
    # Left Main Curve: Pb & Cd Solubility / Bioavailability vs Soil pH (4.5 -> 8.0)!
    parts.append(box(18, 18, 566, 624, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 52, "Mobilité du plomb (Pb) et du cadmium (Cd) selon le pH du sol", fs=19, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "Même quantité totale dans la terre — mais absorption radicalement différente !", fs=13.8, fill=INK_SOFT))

    px1, px2, py1, py2 = 86.0, 558.0, 114.0, 466.0
    def gx(ph: float) -> float: return px1 + ((ph - 4.5) / 3.5) * (px2 - px1)
    def gy(m: float) -> float: return py2 - (m / 100.0) * (py2 - py1)

    # Shaded safe neutral zone pH 6.8 - 7.3!
    parts.append(f'<rect x="{gx(6.8):.1f}" y="{py1}" width="{gx(7.4)-gx(6.8):.1f}" height="{py2-py1}" fill="{GREEN_LT}" opacity="0.82"/>')
    parts.append(pill(gx(7.1), py1 + 24, "Zone verrouillée", GREEN, "#FFFDF8", fs=12.5, w=124, h=24))
    parts.append(txt(gx(7.1), py1 + 52, "pH 6,8–7,2 ✓", fs=13, fill=GREEN, weight="700", anchor="middle"))

    # Danger acidic zone pH < 5.8
    parts.append(f'<rect x="{gx(4.5):.1f}" y="{py1}" width="{gx(5.8)-gx(4.5):.1f}" height="{py2-py1}" fill="{TERRA_LT}" opacity="0.52"/>')
    parts.append(txt(gx(5.15), py1 + 26, "Sol acide :", fs=13.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(gx(5.15), py1 + 44, "Métaux solubles !", fs=13, fill=TERRA, weight="700", anchor="middle"))

    for phv in [4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0]:
        x = gx(phv)
        parts.append(f'<line x1="{x:.1f}" y1="{py1}" x2="{x:.1f}" y2="{py2}" stroke="{LINE}" stroke-width="1" stroke-dasharray="3 4"/>')
        parts.append(txt(x, py2 + 22, f"{phv:.1f}".replace(".", ","), fs=12.5, fill=GREEN if phv == 7.0 else INK_SOFT, weight="700" if phv == 7.0 else "400", anchor="middle"))
    parts.append(txt((px1 + px2) / 2, py2 + 48, "pH du sol", fs=14, fill=INK, weight="700", anchor="middle"))

    parts.append(f'<line x1="{px1}" y1="{py1}" x2="{px1}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<line x1="{px1}" y1="{py2}" x2="{px2}" y2="{py2}" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<text x="34" y="{(py1+py2)/2:.1f}" text-anchor="middle" transform="rotate(-90 34 {(py1+py2)/2:.1f})" font-family="{SANS}" font-size="13.5" font-weight="700" fill="{INK}">Biodisponibilité / solubilité (%)</text>')

    # Exponentially dropping solubility curves for Cd (more mobile) and Pb
    phs = [4.5 + k * 0.1 for k in range(36)]
    cd_pts = [(gx(p), gy(95.0 * math.exp(-1.05 * (p - 4.5)))) for p in phs]
    pb_pts = [(gx(p), gy(82.0 * math.exp(-1.45 * (p - 4.5)))) for p in phs]
    parts.append(f'<path d="{curve_path(cd_pts)}" fill="none" stroke="{OCHRE}" stroke-width="3.6" stroke-dasharray="7 4"/>')
    parts.append(f'<path d="{curve_path(pb_pts)}" fill="none" stroke="{TERRA}" stroke-width="4.2"/>')
    parts.append(txt(gx(5.9), gy(38), "Cadmium (Cd)", fs=14, fill=OCHRE, weight="700"))
    parts.append(txt(gx(5.3), gy(18), "Plomb (Pb)", fs=14, fill=TERRA, weight="700"))

    # Bottom clarification inside left panel
    parts.append(box(42, 532, 516, 90, fill=CREAM, stroke=LINE, sw=1.3, rx=9))
    parts.append(txt(60, 560, "Stock total ≠ Fraction biodisponible :", fs=14.5, fill=INK, weight="700"))
    parts.append(txt(60, 584, "Seule la part SOLUBLE dans l'eau du sol (ou collée en poussières", fs=13.5, fill=INK_SOFT))
    parts.append(txt(60, 605, "sur les feuilles) passe réellement dans le légume ou notre assiette.", fs=13.5, fill=INK_SOFT))

    # Right panel: The 3 Protective Locks!
    parts.append(box(602, 18, 380, 624, fill=CARD, stroke=GREEN, sw=1.8))
    parts.append(txt(792, 54, "3 verrous anti-transfert", fs=20, fill=GREEN, weight="700", anchor="middle", serif=True))

    locks = [
        ("1. Maintenir pH neutre (6,8–7,2)", "En sol neutre, Pb²⁺ et Cd²⁺ précipitent sous forme de carbonates et phosphates insolubles : les racines ne peuvent plus les pomper.", GREEN, GREEN_LT),
        ("2. Humus & compost mûr élevés", "Les acides humiques complexent solidement les ions métalliques sur le complexe argilo-humique (piège durable).", UMBER, UMBER_LT),
        ("3. Paillis épais + lavage soigné", "Pour le plomb, 80 % de l'exposition vient des ÉCLABOUSSURES de terre sur les salades/épinards : pailler bloque poussières et boues !", SLATE, SLATE_LT),
    ]
    for i, (lt, ld, col, bg) in enumerate(locks):
        ly = 82 + i * 176
        parts.append(box(624, ly, 336, 158, fill=bg, stroke=col, sw=1.7, rx=11))
        parts.append(txt(644, ly + 32, lt, fs=15.5, fill=col, weight="700", serif=True))
        words, lns, cur = ld.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 40:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(644, ly + 60, lns, fs=13.4, lh=20.5, fill=INK))

    parts.append(
        takeaway_bar(
            656,
            "Choix des légumes :",
            "légumes-fruits (tomate, courge, haricot) accumulent bien moins de métaux que racines et feuilles (épinard, laitue).",
            "Santé des sols urbains",
            accent=GREEN,
        )
    )
    return "".join(parts)


# ===========================================================================
# GROUP 5 — SÉCURITÉ ALIMENTAIRE, ÉLEVAGE, ERGONOMIE & SECOURISME (7 plates)
# ===========================================================================

def plate_activite_de_l_eau_aw() -> str:
    parts = []
    # Top Horizontal Aw Scale (0.20 -> 1.00) with exact microbial thresholds!
    parts.append(box(18, 18, 964, 412, fill=CARD, stroke=LINE, sw=1.5))
    parts.append(txt(42, 50, "Échelle d'Activité de l'eau (Aw = eau libre disponible pour les microbes)", fs=20, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 74, "Différente de la simple teneur en eau (%) : le sel et le sucre « lient » l'eau et bloquent les bactéries.", fs=14, fill=INK_SOFT))

    # Scale axis x=46..954 (Aw 0.20 -> 1.00, span 0.80)
    ax0, aw = 46.0, 908.0
    def gx(v: float) -> float: return ax0 + ((v - 0.20) / 0.80) * aw

    # Color zones along Aw bar (y=124..176)
    parts.append(f'<rect x="{gx(0.20):.1f}" y="124" width="{gx(0.60)-gx(0.20):.1f}" height="52" rx="7" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(f'<rect x="{gx(0.60):.1f}" y="124" width="{gx(0.85)-gx(0.60):.1f}" height="52" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2"/>')
    parts.append(f'<rect x="{gx(0.85):.1f}" y="124" width="{gx(0.94)-gx(0.85):.1f}" height="52" fill="#F6DCD4" stroke="{TERRA_MID}" stroke-width="2"/>')
    parts.append(f'<rect x="{gx(0.94):.1f}" y="124" width="{gx(1.00)-gx(0.94):.1f}" height="52" rx="7" fill="{TERRA}" stroke="{INK}" stroke-width="2"/>')

    parts.append(txt(gx(0.40), 155, "AUCUN MICROBE (< 0,60)", fs=14.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(gx(0.725), 155, "Moisissures / levures", fs=14, fill=OCHRE, weight="700", anchor="middle"))
    parts.append(txt(gx(0.895), 155, "Bactéries", fs=12.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(gx(0.97), 155, "⚠", fs=18, fill="#FFFDF8", weight="700", anchor="middle"))

    # Ticks
    for v in [0.20, 0.40, 0.60, 0.75, 0.85, 0.90, 0.94, 1.00]:
        x = gx(v)
        parts.append(f'<line x1="{x:.1f}" y1="176" x2="{x:.1f}" y2="190" stroke="{INK}" stroke-width="2"/>')
        parts.append(txt(x, 208, f"{v:.2f}".replace(".", ","), fs=12.5, fill=TERRA if v in (0.90, 0.94) else INK_SOFT, weight="700" if v in (0.60, 0.90, 0.94) else "600", anchor="middle"))

    # Critical botulism threshold lines (kept clear of tick labels at y=208)!
    x90, x94 = gx(0.90), gx(0.94)
    parts.append(f'<line x1="{x94:.1f}" y1="114" x2="{x94:.1f}" y2="190" stroke="{TERRA}" stroke-width="2.8" stroke-dasharray="5 3"/>')
    parts.append(f'<line x1="{x94:.1f}" y1="216" x2="{x94:.1f}" y2="278" stroke="{TERRA}" stroke-width="2.8" stroke-dasharray="5 3"/>')
    parts.append(pill(gx(0.84), 102, "Seuil Clostridium botulinum : Aw = 0,94 !", TERRA, TERRA_LT, fs=13, w=292, h=26))
    parts.append(f'<line x1="{x90:.1f}" y1="216" x2="{x90:.1f}" y2="250" stroke="{OCHRE}" stroke-width="2.4" stroke-dasharray="4 3"/>')

    # Familiar Foods Anchored directly below their real Aw values!
    foods = [
        (0.28, "Grains secs · épices", "Aw 0,25–0,45", "Conservation années", GREEN, GREEN_LT),
        (0.58, "Miel · fruits secs", "Aw 0,58–0,65", "Moisissures rares", GREEN_MID, GREEN_LT),
        (0.82, "Confiture · saucisson", "Aw 0,80–0,86", "Sucre / sel + séchage", OCHRE, OCHRE_LT),
        (0.96, "Légumes & viande frais", "Aw 0,97–0,99", "Froid / stérilisation !", TERRA, TERRA_LT),
    ]
    # Place 4 clean aligned cards with pointer lines up to their true Aw tick!
    for i, (av, name, aw_s, note, col, bg) in enumerate(foods):
        cx = 42 + i * 234
        tx = gx(av)
        parts.append(f'<path d="M {tx:.1f},214 L {tx:.1f},268 L {cx+108:.1f},292" fill="none" stroke="{col}" stroke-width="1.8" stroke-dasharray="4 3"/>')
        parts.append(box(cx, 294, 216, 114, fill=bg, stroke=col, sw=1.6, rx=10))
        parts.append(txt(cx + 108, 324, name, fs=14.8, fill=col, weight="700", anchor="middle", serif=True))
        parts.append(pill(cx + 108, 354, aw_s, col, "#FFFDF8", fs=13, w=134, h=24))
        parts.append(txt(cx + 108, 392, note, fs=12.6, fill=INK_SOFT, anchor="middle"))
    parts.append(pill(x90 - 94, 246, "Sécurité salaison < 0,90", OCHRE, "#FFFDF8", fs=12.2, w=172, h=24))

    # Bottom molecular visual: Free water vs Bound water (Salt/Sugar!)
    parts.append(box(18, 446, 474, 196, fill=TERRA_LT, stroke=TERRA, sw=1.7))
    parts.append(txt(255, 478, "Eau LIBRE (Aw proche de 1,00)", fs=17.5, fill=TERRA, weight="700", anchor="middle", serif=True))
    for wx, wy in [(88, 534), (156, 560), (224, 526), (294, 564), (366, 532), (424, 562)]:
        parts.append(f'<circle cx="{wx}" cy="{wy}" r="14" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="1.8"/>')
        parts.append(txt(wx, wy + 4, "H₂O", fs=9.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(255, 616, "Molécules d'eau libres → bactéries & toxines se multiplient vite !", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    parts.append(box(508, 446, 474, 196, fill=GREEN_LT, stroke=GREEN, sw=1.7))
    parts.append(txt(745, 478, "Eau LIÉE par sel / sucre (Aw abaissée < 0,88)", fs=17.5, fill=GREEN, weight="700", anchor="middle", serif=True))
    for cx, cy, sym in [(624, 546, "Na⁺"), (745, 546, "Sucre"), (866, 546, "Cl⁻")]:
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="24" fill="{OCHRE_LT}" stroke="{OCHRE}" stroke-width="2.2"/>')
        parts.append(txt(cx, cy + 5, sym, fs=12.5, fill=UMBER, weight="700", anchor="middle"))
        for ang in [0, 90, 180, 270]:
            hx = cx + 38 * math.cos(math.radians(ang))
            hy = cy + 38 * math.sin(math.radians(ang))
            parts.append(f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="9" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="1.4"/>')
    parts.append(txt(745, 616, "L'eau est piégée autour du sel / sucre → microbes déshydratés ✓", fs=13.5, fill=GREEN, weight="700", anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Sécurité salaison & conserves :",
            "sécher, saler ou sucrer abaisse l'Aw sous 0,90 — les microbes pathogènes (botulisme) ne peuvent plus pousser.",
            "Aw ∈ [0 ; 1]",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_methode_famacha_coproscopie() -> str:
    parts = []
    # Left panel: Authentic 5-Score FAMACHA Eyelid Conjunctiva Color Card!
    parts.append(box(18, 18, 524, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(txt(42, 52, "1 · Score FAMACHA (muqueuse oculaire : brebis / chèvres)", fs=18.5, fill=INK, weight="700", serif=True))
    parts.append(txt(42, 76, "Évalue l'anémie causée par le ver hématophage Haemonchus contortus.", fs=13.5, fill=INK_SOFT))

    # 5 progressive physiological eyelid conjunctiva color bands!
    scores = [
        ("1", "#B52B2B", "#F9EAE9", "Rouge vif · Optimal", "Aucune anémie → NE PAS traiter ✓", GREEN),
        ("2", "#D95D5D", "#FAF0EF", "Rouge-rosé · Sain", "Très bon état → NE PAS traiter ✓", GREEN),
        ("3", "#E89393", "#FCF4E4", "Rose pâle · Limite", "À surveiller (traiter si agneau / gestante)", OCHRE),
        ("4", "#F2C4C4", "#FCECE8", "Rose très pâle · Anémie", "⚠ Vermifuger cet animal (ciblé !)", TERRA),
        ("5", "#F7E7E5", "#F7DDD7", "Blanc porcelaine · Danger", "✗ Anémie grave — traitement URGENT !", TERRA),
    ]
    for i, (num, swatch, bg, state, action, col) in enumerate(scores):
        ry = 98 + i * 96
        parts.append(box(40, ry, 480, 82, fill=bg, stroke=col, sw=1.6, rx=10))
        # Eye-shaped conjunctiva color swatch left!
        parts.append(
            f'<path d="M 60,{ry+41} Q 108,{ry+10} 156,{ry+41} Q 108,{ry+72} 60,{ry+41} Z" '
            f'fill="{swatch}" stroke="{INK}" stroke-width="2"/>'
        )
        parts.append(f'<circle cx="108" cy="{ry+41}" r="14" fill="#FFFDF8" stroke="{INK}" stroke-width="1.6"/>')
        parts.append(txt(108, ry + 47, num, fs=18, fill=INK, weight="700", anchor="middle", serif=True))
        parts.append(txt(176, ry + 34, state, fs=15.5, fill=INK, weight="700", serif=True))
        parts.append(txt(176, ry + 60, action, fs=13.5, fill=col, weight="700"))

    parts.append(txt(280, 616, "Observer la paupière inférieure à la lumière du jour (jamais sous néon).", fs=13, fill=INK_SOFT, weight="600", anchor="middle"))

    # Right panel: Coproscopie (Microscope Fecal Egg Count — OPG!)
    parts.append(box(560, 18, 422, 624, fill=CARD, stroke=SLATE, sw=1.8))
    parts.append(txt(771, 52, "2 · Coproscopie au microscope", fs=19.5, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(771, 76, "Comptage d'œufs par gramme de crottes (OPG)", fs=13.5, fill=INK_SOFT, anchor="middle"))

    # Microscope circular field-of-view with McMaster counting grid + parasite eggs!
    mcx, mcy, mr = 771.0, 232.0, 118.0
    parts.append(f'<circle cx="{mcx}" cy="{mcy}" r="{mr+8}" fill="{CREAM}" stroke="{INK}" stroke-width="2.6"/>')
    parts.append(f'<circle cx="{mcx}" cy="{mcy}" r="{mr}" fill="#EEF5F7" stroke="{SLATE}" stroke-width="2"/>')
    # McMaster grid lines
    for d in [-66, -22, 22, 66]:
        dx = math.sqrt(max(0, mr * mr - d * d))
        parts.append(f'<line x1="{mcx+d:.1f}" y1="{mcy-dx:.1f}" x2="{mcx+d:.1f}" y2="{mcy+dx:.1f}" stroke="{SLATE}" stroke-width="1" opacity="0.35"/>')
        parts.append(f'<line x1="{mcx-dx:.1f}" y1="{mcy+d:.1f}" x2="{mcx+dx:.1f}" y2="{mcy+d:.1f}" stroke="{SLATE}" stroke-width="1" opacity="0.35"/>')
    # Stylized strongyle eggs (ovals with dark morula cells inside!)
    for ex, ey, rot in [(722, 198, 22), (812, 188, -18), (764, 246, 10), (824, 266, 35), (716, 272, -30)]:
        parts.append(
            f'<g transform="translate({ex},{ey}) rotate({rot})">'
            f'<ellipse cx="0" cy="0" rx="14" ry="8.5" fill="#FFFDF8" stroke="{UMBER}" stroke-width="1.8"/>'
            f'<ellipse cx="0" cy="0" rx="9" ry="5" fill="{OCHRE_MID}" opacity="0.78"/>'
            f'</g>'
        )
    parts.append(pill(771, 368, "Lame McMaster : comptage OPG", SLATE, SLATE_LT, fs=13, w=234, h=26))

    # Why Targeted Selective Treatment wins!
    parts.append(box(584, 398, 374, 224, fill=GREEN_LT, stroke=GREEN, sw=1.6, rx=10))
    parts.append(txt(604, 428, "✓ Traitement sélectif ciblé (TST) :", fs=16, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        604, 458,
        [
            "• En troupeau, 20 % des animaux portent",
            "  souvent 80 % des vers parasites !",
            "• Ne traiter QUE les animaux atteints :",
            "  1. Évite les résistances aux vermifuges",
            "  2. Garde des vers sensibles en « refuge »",
            "  3. Protège les bousiers et le sol vivant",
            "  4. Identifie les brebis rustiques à garder.",
        ],
        fs=13.6, lh=22.5, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Élevage raisonné :",
            "abandonner le vermifugeage systématique du calendrier → observer (FAMACHA) + mesurer (coproscopie) !",
            "Santé ovins / caprins",
            accent=GREEN,
        )
    )
    return "".join(parts)


def plate_ppa_trichine() -> str:
    parts = []
    # Left panel: African Swine Fever (PPA) Biosecurity — Double Fence & Zero Meat Scraps!
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(255, 50, "1 · PESTE PORCINE AFRICAINE (PPA)", TERRA, TERRA_LT, fs=14.5, w=346, h=30))
    parts.append(txt(255, 84, "Virus mortel pour porcs & sangliers · INOFFENSIF humain", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    # Overhead Double-Fence Biosecurity Schematic!
    parts.append(box(42, 106, 426, 258, fill=GREEN_LT, stroke=GREEN, sw=1.6, rx=10))
    # Inner domestic pig paddock
    parts.append(box(64, 148, 178, 174, fill=OCHRE_LT, stroke=INK, sw=2.4, rx=8))
    parts.append(txt(153, 180, "Porcs plein air", fs=14.5, fill=INK, weight="700", anchor="middle", serif=True))
    # Cute pink pig silhouette
    parts.append(f'<ellipse cx="153" cy="236" rx="34" ry="22" fill="#E8B2A4" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<circle cx="188" cy="232" r="11" fill="#E8B2A4" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<rect x="195" y="230" width="8" height="7" rx="2" fill="{TERRA_MID}" stroke="{INK}" stroke-width="1.2"/>')
    parts.append(txt(153, 296, "Clôture intérieure", fs=12.5, fill=UMBER, weight="700", anchor="middle"))

    # Buffer strip (≥ 1.5 m!) with double fence line
    parts.append(f'<rect x="242" y="130" width="70" height="210" fill="url(#hatch-danger)" stroke="{TERRA}" stroke-width="2" stroke-dasharray="6 4"/>')
    parts.append(txt(277, 224, "Tampon", fs=12, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(277, 242, "zéro", fs=12, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(277, 260, "contact", fs=12, fill=TERRA, weight="700", anchor="middle"))

    # Wild boar outside
    parts.append(f'<ellipse cx="386" cy="236" rx="32" ry="20" fill="#6F5B49" stroke="{INK}" stroke-width="2"/>')
    parts.append(f'<polygon points="354,230 334,238 354,248" fill="#6F5B49" stroke="{INK}" stroke-width="1.8"/>')
    parts.append(txt(386, 180, "Sanglier sauvage", fs=13.5, fill=INK, weight="700", anchor="middle"))
    parts.append(txt(386, 296, "Clôture extérieure", fs=12.5, fill=TERRA, weight="700", anchor="middle"))
    parts.append(txt(255, 124, "DOUBLE CLÔTURE OBLIGATOIRE (zéro contact nez-à-nez !)", fs=12.5, fill=TERRA, weight="700", anchor="middle"))

    # Mandatory PPA rules
    parts.append(box(42, 384, 426, 238, fill=TERRA_LT, stroke=TERRA, sw=1.5, rx=10))
    parts.append(txt(62, 414, "Mesures réglementaires impératives :", fs=15.5, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        62, 444,
        [
            "• Double clôture (grillage + fils électriques)",
            "  interdisant tout contact avec les sangliers.",
            "• ✗ INTERDICTION ABSOLUE de donner des restes",
            "  de cuisine contenant viande / charcuterie",
            "  (« eaux grasses » : virus survit mois en jambon !).",
            "• Sas sanitaire (bottes/tenue dédiées) & registre.",
        ],
        fs=13.6, lh=23, fill=INK,
    ))

    # Right panel: Trichinella (Trichine — Human Zoonosis!)
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=OCHRE, sw=1.8))
    parts.append(pill(745, 50, "2 · TRICHINE (Trichinella · zoonose)", OCHRE, OCHRE_LT, fs=14.5, w=346, h=30))
    parts.append(txt(745, 84, "Ver parasite TRANSMISSIBLE À L'HUMAIN (maladie grave !)", fs=13.5, fill=TERRA, weight="700", anchor="middle"))

    # Magnified coiled Trichinella larva inside muscle fiber!
    parts.append(box(532, 106, 426, 258, fill=OCHRE_LT, stroke=OCHRE, sw=1.6, rx=10))
    parts.append(txt(745, 134, "Larve enkystée invisible à l'œil nu dans le muscle", fs=14, fill=UMBER, weight="700", anchor="middle"))
    # Striated muscle fibers horizontal
    for fy in [172, 206, 240, 274, 308]:
        parts.append(f'<rect x="556" y="{fy}" width="378" height="24" rx="8" fill="#E3B1A6" stroke="{TERRA_MID}" stroke-width="1.3"/>')
    # Magnifying circle over coiled cyst larva!
    parts.append(f'<circle cx="745" cy="240" r="56" fill="#FFFDF8" stroke="{INK}" stroke-width="2.8"/>')
    parts.append(f'<ellipse cx="745" cy="240" rx="38" ry="24" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="2"/>')
    # Spiral worm inside cyst!
    parts.append(f'<path d="M 728,242 C 728,224 762,224 762,240 C 762,254 734,254 736,238 C 738,230 752,232 750,242" fill="none" stroke="{TERRA}" stroke-width="4" stroke-linecap="round"/>')
    parts.append(txt(745, 348, "Transmission via rongeurs / sangliers → porc plein air → humain", fs=12.6, fill=INK_SOFT, weight="600", anchor="middle"))

    # Mandatory veterinary test + cooking rule
    parts.append(box(532, 384, 426, 238, fill=GREEN_LT, stroke=GREEN, sw=1.6, rx=10))
    parts.append(txt(552, 414, "✓ Protection obligatoire & absolue :", fs=15.5, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        552, 444,
        [
            "• ANALYSE VÉTÉRINAIRE SYSTÉMATIQUE obligatoire",
            "  en abattoir sur tout porc plein air (et sanglier)",
            "  avant consommation ou vente.",
            "• ⚠ Le salage, le séchage (saucisson, jambon cru)",
            "  et le fumage NE TUENT PAS la trichine !",
            "• Seule la cuisson à cœur ≥ 71 °C détruit la larve.",
        ],
        fs=13.6, lh=23, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Élevage porcin plein air :",
            "double clôture + zéro reste carné contre la PPA · analyse trichine systématique à l'abattage !",
            "Biosécurité porcine",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_trouble_musculo_squelettique_tms() -> str:
    parts = []
    # Top Biomechanical Lever Comparison: Rounded Back (500 kg L5-S1!) vs Neutral Back!
    # Left: Bad posture (Rounded back, crate far from body!)
    parts.append(box(18, 18, 474, 434, fill=CARD, stroke=TERRA, sw=2.0))
    parts.append(pill(255, 50, "✗  DOS ROND & CHARGE LOIN : L5–S1 ÉCRASÉ !", TERRA, TERRA_LT, fs=14, w=368, h=30))

    # Stylized side-profile biomechanical stick-figure lifting 15 kg crate with curved back!
    parts.append(
        f'<g transform="translate(88,108)">'
        # Ground
        f'<line x1="0" y1="268" x2="334" y2="268" stroke="{INK}" stroke-width="2.4"/>'
        # Straight legs
        f'<line x1="78" y1="266" x2="72" y2="146" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
        # Curved rounded spine (red danger!)
        f'<path d="M 72,146 Q 112,72 204,110" fill="none" stroke="{TERRA}" stroke-width="10" stroke-linecap="round"/>'
        # Head
        f'<circle cx="228" cy="116" r="20" fill="{CREAM}" stroke="{INK}" stroke-width="2.4"/>'
        # Outstretched arms holding crate FAR from pelvis
        f'<line x1="194" y1="112" x2="238" y2="210" stroke="{INK}" stroke-width="6.5" stroke-linecap="round"/>'
        # 15 kg crate
        f'<rect x="218" y="204" width="84" height="60" rx="6" fill="{OCHRE_LT}" stroke="{UMBER}" stroke-width="2.2"/>'
        f'{txt(260, 240, "15 kg", fs=16, fill=UMBER, weight="700", anchor="middle")}'
        # L5-S1 red stress flash at hip/lumbar pivot!
        f'<circle cx="72" cy="146" r="18" fill="{TERRA}" opacity="0.28" stroke="{TERRA}" stroke-width="2.4"/>'
        f'{txt(44, 108, "L5–S1", fs=14, fill=TERRA, weight="700", anchor="middle")}'
        # Long lever arm dimension d
        f'<line x1="72" y1="176" x2="260" y2="176" stroke="{TERRA}" stroke-width="1.8"/>'
        f'<line x1="72" y1="170" x2="72" y2="182" stroke="{TERRA}" stroke-width="1.8"/>'
        f'<line x1="260" y1="170" x2="260" y2="182" stroke="{TERRA}" stroke-width="1.8"/>'
        f'{pill(156, 176, "Grand bras de levier (d)", TERRA, "#FFFDF8", fs=12, w=160, h=22)}'
        f'</g>'
    )
    parts.append(pill(255, 412, "Pression lombaire ≈ 400 à 500 kg !", TERRA, TERRA_LT, fs=15, w=304, h=32))

    # Right: Good posture (Neutral straight back, knees bent, crate close!)
    parts.append(box(508, 18, 474, 434, fill=CARD, stroke=GREEN, sw=2.0))
    parts.append(pill(745, 50, "✓  DOS NEUTRE, JAMBES FLÉCHIES, PRÈS DU CORPS", GREEN, GREEN_LT, fs=13.5, w=390, h=30))

    parts.append(
        f'<g transform="translate(586,108)">'
        f'<line x1="0" y1="268" x2="318" y2="268" stroke="{INK}" stroke-width="2.4"/>'
        # Bent knees (quadriceps doing the work!)
        f'<path d="M 102,266 L 154,210 L 106,162" fill="none" stroke="{GREEN}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'
        # Straight neutral spine!
        f'<line x1="106" y1="162" x2="146" y2="74" stroke="{GREEN}" stroke-width="10" stroke-linecap="round"/>'
        # Head aligned
        f'<circle cx="158" cy="48" r="20" fill="{CREAM}" stroke="{INK}" stroke-width="2.4"/>'
        # Arms vertical close to torso
        f'<line x1="142" y1="90" x2="178" y2="176" stroke="{INK}" stroke-width="6.5" stroke-linecap="round"/>'
        # 15 kg crate tucked tightly against chest/thighs
        f'<rect x="156" y="168" width="84" height="60" rx="6" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.2"/>'
        f'{txt(198, 204, "15 kg", fs=16, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(62, 232, "Cuisses", fs=13.5, fill=GREEN, weight="700", anchor="middle")}'
        f'{txt(62, 250, "poussent ↑", fs=13, fill=GREEN, anchor="middle")}'
        f'<line x1="106" y1="144" x2="198" y2="144" stroke="{GREEN}" stroke-width="1.8"/>'
        f'<line x1="106" y1="138" x2="106" y2="150" stroke="{GREEN}" stroke-width="1.8"/>'
        f'<line x1="198" y1="138" x2="198" y2="150" stroke="{GREEN}" stroke-width="1.8"/>'
        f'{pill(152, 144, "Bras court", GREEN, "#FFFDF8", fs=12, w=82, h=22)}'
        f'</g>'
    )
    parts.append(pill(745, 412, "Pression divisée par 3 (~130 kg) ✓", GREEN, GREEN_LT, fs=15, w=304, h=32))

    # Bottom Panel: The 4 Ergonomic Pillars for Market Gardeners!
    parts.append(box(18, 468, 964, 174, fill=CARD, stroke=SLATE, sw=1.6))
    parts.append(txt(42, 500, "Prévenir lombalgies, tendinites (épaule/poignet) et canal carpien au maraîchage :", fs=18, fill=SLATE, weight="700", serif=True))

    erg = [
        ("1. Manches longs adaptés", "Hauteur d'épaule / menton (binette, houe) → travailler debout dos droit.", GREEN, GREEN_LT),
        ("2. Tables à bonne hauteur", "Lavage, semis et pesée à hauteur des hanches (85–95 cm), zéro dos cassé.", SLATE, SLATE_LT),
        ("3. Caisses légères & roulage", "Limiter les caisses à 12–15 kg ; brouette 2 roues ou chariot sur planches.", OCHRE, OCHRE_LT),
        ("4. Alterner les gestes", "Ne pas désherber ni cueillir 4 h d'affilée : varier les postures chaque heure.", UMBER, UMBER_LT),
    ]
    for i, (et, ed, col, bg) in enumerate(erg):
        ex = 40 + i * 234
        parts.append(box(ex, 518, 218, 108, fill=bg, stroke=col, sw=1.5, rx=9))
        parts.append(txt(ex + 109, 544, et, fs=14, fill=col, weight="700", anchor="middle", serif=True))
        words, lns, cur = ed.split(), [], ""
        for w in words:
            if len(cur) + len(w) + 1 <= 26:
                cur = (cur + " " + w).strip()
            else:
                lns.append(cur)
                cur = w
        if cur:
            lns.append(cur)
        parts.append(lines_txt(ex + 109, 568, lns, fs=12.4, lh=17, fill=INK, anchor="middle"))

    parts.append(
        takeaway_bar(
            656,
            "Capital corps :",
            "les TMS représentent > 85 % des maladies professionnelles agricoles — s'économiser le dos dès le jour 1 !",
            "Ergonomie maraîchère",
            accent=SLATE,
        )
    )
    return "".join(parts)


def plate_leptospirose_hantavirus() -> str:
    parts = []
    # Left panel: Leptospirose (Water/Mud + Rat/Nutria -> Skin Micro-Wounds!)
    parts.append(box(18, 18, 474, 624, fill=CARD, stroke=SLATE, sw=2.0))
    parts.append(pill(255, 50, "1 · LEPTOSPIROSE (bactérie · eau & boues)", SLATE, SLATE_LT, fs=14.5, w=368, h=30))

    # Transmission chain vertical 3 steps
    parts.append(box(44, 86, 422, 114, fill=SLATE_LT, stroke=SLATE, sw=1.5, rx=10))
    parts.append(txt(64, 116, "Réservoir : rats, ragondins, surmulots", fs=15.5, fill=SLATE, weight="700", serif=True))
    parts.append(lines_txt(
        64, 144,
        ["Urine contaminée dans mares, fossés, eaux", "stagnantes, boues ou bacs d'eau de pluie ouverts."],
        fs=13.6, lh=21, fill=INK,
    ))
    parts.append(arrow(255, 204, 255, 238, TERRA, "terra", sw=3.6))

    parts.append(box(44, 244, 422, 128, fill=TERRA_LT, stroke=TERRA, sw=1.6, rx=10))
    parts.append(txt(64, 274, "Voie d'entrée : PEAU & MUQUEUSES", fs=15.5, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        64, 302,
        ["• Pénètre par une simple écorchure, ampoule ou", "  peau ramollie dans l'eau boueuse (ou projection œil).", "• Fièvre brutale élevée, courbatures, atteinte reins/foie."],
        fs=13.5, lh=21, fill=INK,
    ))
    parts.append(arrow(255, 376, 255, 410, GREEN, "green", sw=3.6))

    parts.append(box(44, 416, 422, 204, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=10))
    parts.append(txt(64, 448, "✓ Parades efficaces au terrain :", fs=16, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        64, 480,
        [
            "• Porter BOTTES + GANTS ÉTANCHES lors du",
            "  curage de fossés, mares ou nettoyage poulaillers.",
            "• Couvrir toute coupure (pansement étanche) et",
            "  désinfecter aussitôt après contact eau/boue.",
            "• Sécuriser les réserves d'eau et le grain contre",
            "  les rongeurs (fûts métalliques fermés).",
        ],
        fs=13.6, lh=22, fill=INK,
    ))

    # Right panel: Hantavirus (Dry Dust in Barn/Woodpile + Vole -> Lungs!)
    parts.append(box(508, 18, 474, 624, fill=CARD, stroke=OCHRE, sw=2.0))
    parts.append(pill(745, 50, "2 · HANTAVIRUS (virus · poussières sèches)", OCHRE, OCHRE_LT, fs=14.5, w=368, h=30))

    parts.append(box(534, 86, 422, 114, fill=OCHRE_LT, stroke=OCHRE, sw=1.5, rx=10))
    parts.append(txt(554, 116, "Réservoir : campagnols roussâtres (forêts)", fs=15.5, fill=OCHRE, weight="700", serif=True))
    parts.append(lines_txt(
        554, 144,
        ["Urine et crottes séchées dans granges fermées,", "remises, cabanons ou tas de bois stocké (Est/Nord ++)."],
        fs=13.6, lh=21, fill=INK,
    ))
    parts.append(arrow(745, 204, 745, 238, TERRA, "terra", sw=3.6))

    parts.append(box(534, 244, 422, 128, fill=TERRA_LT, stroke=TERRA, sw=1.6, rx=10))
    parts.append(txt(554, 274, "Voie d'entrée : INHALATION (poumons !)", fs=15.5, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        554, 302,
        ["• ✗ BALAYAGE À SEC ou aspirateur : met en", "  suspension le virus dans la poussière respirée !", "• Syndrome grippal sévère + atteinte rénale (FHSR)."],
        fs=13.5, lh=21, fill=INK,
    ))
    parts.append(arrow(745, 376, 745, 410, GREEN, "green", sw=3.6))

    parts.append(box(534, 416, 422, 204, fill=GREEN_LT, stroke=GREEN, sw=1.8, rx=10))
    parts.append(txt(554, 448, "✓ Parades efficaces en grange / bois :", fs=16, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        554, 480,
        [
            "• AÉRER 30 min avant d'entrer dans un local",
            "  fermé depuis longtemps.",
            "• HUMIDIFIER le sol (pulvérisateur / serpillière",
            "  eau + javel) — ne JAMAIS balayer à sec !",
            "• Porter un MASQUE FFP2 + gants lors du",
            "  nettoyage ou de la manipulation de vieux bois.",
        ],
        fs=13.6, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "En cas de fièvre inexpliquée :",
            "signaler immédiatement au médecin toute exposition récente à de l'eau boueuse ou à une vieille grange !",
            "Zoonoses rurales",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_tetanos_sol_vivant() -> str:
    parts = []
    # Left panel: Soil Anaerobic Spores Mechanism (Every Living Soil Contains Them!)
    parts.append(box(18, 18, 466, 624, fill=CARD, stroke=TERRA, sw=1.8))
    parts.append(pill(251, 50, "CLOSTRIDIUM TETANI : PARTOUT AU SOL", TERRA, TERRA_LT, fs=14, w=360, h=30))

    # Living soil + rusty/dirty thorn/tool puncture diagram
    parts.append(f'<rect x="42" y="196" width="418" height="172" rx="10" fill="#8C6D4E" stroke="{INK}" stroke-width="1.8"/>')
    parts.append('<rect x="42" y="196" width="418" height="172" rx="10" fill="url(#hatch-soil)"/>')
    # Spores scattered everywhere in soil & manure!
    for sx, sy in [(84, 240), (146, 274), (214, 232), (288, 280), (356, 238), (412, 276), (118, 326), (254, 328), (382, 324)]:
        parts.append(f'<circle cx="{sx}" cy="{sy}" r="6.5" fill="{TERRA_LT}" stroke="{TERRA}" stroke-width="1.8"/>')
    # Rose thorn / gardening fork tine icon sticking up
    parts.append(f'<polygon points="222,196 250,118 272,196" fill="#5D4F42" stroke="{INK}" stroke-width="2"/>')
    parts.append(txt(251, 104, "Épine · écharde · outil souillé", fs=14, fill=TERRA, weight="700", anchor="middle"))
    parts.append(pill(251, 286, "Spores ultra-résistantes (sol vivant & fumier)", "#FFFDF8", TERRA, fs=13, w=322, h=28))
    parts.append(txt(251, 350, "Ce n'est PAS la rouille, mais la TERRE qui porte les spores !", fs=13, fill="#FFFDF8", weight="700", anchor="middle"))

    # Mechanism explanation
    parts.append(box(42, 392, 418, 228, fill=TERRA_LT, stroke=TERRA, sw=1.5, rx=10))
    parts.append(txt(62, 424, "Mécanisme anaérobie (sans oxygène) :", fs=16, fill=TERRA, weight="700", serif=True))
    parts.append(lines_txt(
        62, 454,
        [
            "1. Piqûre profonde (ronce, rosier, clou, fourche)",
            "   ou plaie souillée de terre/compost.",
            "2. En profondeur sans O₂, la spore germe et libère",
            "   la tétanospasmine (neurotoxine très puissante).",
            "3. Contractures musculaires mortelles (mâchoire,",
            "   dos, respiration) — létalité 20–30 % même en réa !",
            "4. Aucune immunité naturelle après guérison.",
        ],
        fs=13.4, lh=22.5, fill=INK,
    ))

    # Right panel: Official French Adult Vaccination Timeline + Wound First Aid!
    parts.append(box(502, 18, 480, 624, fill=CARD, stroke=GREEN, sw=2.0))
    parts.append(pill(742, 50, "✓  UNIQUE PROTECTION FIABLE : VACCIN À JOUR", GREEN, GREEN_LT, fs=14, w=396, h=30))
    parts.append(txt(742, 88, "Calendrier vaccinal adulte officiel en France (DTP)", fs=14.5, fill=GREEN, weight="700", anchor="middle"))

    # Age timeline nodes: 25 -> 45 -> 65 -> 75 -> 85 (+10 ans!)
    parts.append(f'<line x1="546" y1="162" x2="938" y2="162" stroke="{GREEN}" stroke-width="5" stroke-linecap="round"/>')
    ages = [
        (566, "25 ans", "+20 ans"),
        (658, "45 ans", "+20 ans"),
        (750, "65 ans", "+10 ans"),
        (842, "75 ans", "+10 ans"),
        (922, "85+", "…"),
    ]
    for ax, albl, step in ages:
        parts.append(f'<circle cx="{ax}" cy="162" r="24" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2.6"/>')
        parts.append(txt(ax, 168, albl, fs=13.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(612, 126, "Rappels tous les 20 ans", fs=12.5, fill=INK_SOFT, weight="600", anchor="middle"))
    parts.append(txt(838, 126, "Puis tous les 10 ans", fs=12.5, fill=GREEN, weight="700", anchor="middle"))
    parts.append(txt(742, 214, "100 % efficace et gratuit/remboursé — vérifier son carnet !", fs=13.5, fill=INK, weight="700", anchor="middle"))

    # Emergency wound protocol box
    parts.append(box(526, 246, 432, 232, fill=SLATE_LT, stroke=SLATE, sw=1.6, rx=10))
    parts.append(txt(546, 278, "Conduite immédiate sur toute plaie de jardin :", fs=16, fill=SLATE, weight="700", serif=True))
    parts.append(lines_txt(
        546, 310,
        [
            "1. Laver abondamment à l'EAU + SAVON dès la",
            "   blessure (élimine terre et débris organiques).",
            "2. Retirer échardes/épines et désinfecter",
            "   (chlorhexidine ou povidone iodée).",
            "3. Vérifier la date du dernier rappel DTP :",
            "   en cas de doute ou vaccin périmé → médecin /",
            "   urgences sous 24–48 h (rappel + immunoglobulines).",
        ],
        fs=13.5, lh=22.5, fill=INK,
    ))

    # Prevention reminder bottom-right
    parts.append(box(526, 496, 432, 124, fill=GREEN_LT, stroke=GREEN, sw=1.5, rx=10))
    parts.append(txt(546, 526, "Bons réflexes au sol vivant :", fs=15.5, fill=GREEN, weight="700", serif=True))
    parts.append(lines_txt(
        546, 554,
        [
            "• Gants cuir épais pour ronces, rosiers, bois et fumier.",
            "• Le jardinage « mains nues » est sain SEULEMENT",
            "  avec une vaccination tétanos rigoureusement à jour !",
        ],
        fs=13.5, lh=22, fill=INK,
    ))

    parts.append(
        takeaway_bar(
            656,
            "Mythe tenace :",
            "une épine de rosier propre ou une écharde de bois en terre riche transmet autant le tétanos qu'un clou rouillé !",
            "Prévention vitale",
            accent=TERRA,
        )
    )
    return "".join(parts)


def plate_regle_des_15_brulure() -> str:
    parts = []
    # Top 3 Iconic Medallion Cards: 15 °C · 15 min · 15 cm!
    # Card 1: 15 °C (Lukewarm water — NEVER ice!)
    parts.append(box(18, 18, 308, 412, fill=CARD, stroke=SLATE, sw=2.0, rx=14))
    parts.append(f'<circle cx="172" cy="116" r="64" fill="{SLATE_LT}" stroke="{SLATE}" stroke-width="3.2"/>')
    parts.append(txt(172, 124, "15 °C", fs=34, fill=SLATE, weight="700", anchor="middle", serif=True))
    parts.append(txt(172, 152, "Eau tempérée", fs=13.5, fill=SLATE, weight="700", anchor="middle"))
    parts.append(txt(172, 214, "Refroidir sans geler", fs=18, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(
        172, 248,
        [
            "Eau fraîche du robinet",
            "(~15 à 20 °C).",
            "",
            "✗ JAMAIS d'eau glacée",
            "ni de glaçons !",
            "(aggravent la nécrose",
            "des tissus brûlés).",
        ],
        fs=14, lh=22, fill=INK, anchor="middle",
    ))

    # Card 2: 15 minutes (Continuous cooling!)
    parts.append(box(346, 18, 308, 412, fill=CARD, stroke=GREEN, sw=2.0, rx=14))
    # Clock dial showing 15 min wedge (0 to 90 deg)!
    parts.append(f'<circle cx="500" cy="116" r="64" fill="#FFFDF8" stroke="{GREEN}" stroke-width="3.2"/>')
    parts.append(f'<path d="M 500,116 L 500,52 A 64,64 0 0,1 564,116 Z" fill="{GREEN_LT}" stroke="{GREEN}" stroke-width="2"/>')
    parts.append(f'<line x1="500" y1="116" x2="500" y2="66" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')
    parts.append(f'<line x1="500" y1="116" x2="546" y2="116" stroke="{GREEN}" stroke-width="3.2" stroke-linecap="round"/>')
    parts.append(pill(500, 148, "15 min", GREEN, GREEN_LT, fs=18, w=104, h=30))
    parts.append(txt(500, 214, "En continu & aussitôt", fs=18, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(
        500, 248,
        [
            "Arroser SANS attendre",
            "(dans les 1ʳᵉˢ secondes).",
            "",
            "15 minutes complètes",
            "pour stopper la chaleur",
            "qui continue de cuire",
            "la peau en profondeur.",
        ],
        fs=14, lh=22, fill=INK, anchor="middle",
    ))

    # Card 3: 15 cm above the burn (Gentle runoff, never direct pressure jet!)
    parts.append(box(674, 18, 308, 412, fill=CARD, stroke=OCHRE, sw=2.0, rx=14))
    # Side diagram: faucet -> gentle stream hitting ABOVE burn and flowing over it!
    parts.append(box(704, 42, 248, 148, fill=SLATE_LT, stroke=SLATE, sw=1.4, rx=10))
    # Faucet nozzle top-left
    parts.append(f'<path d="M 716,66 L 764,66 Q 778,66 778,80 L 778,88" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
    # Gentle water stream
    parts.append(f'<path d="M 778,90 Q 780,124 788,136" fill="none" stroke="{SLATE}" stroke-width="5" stroke-dasharray="6 3"/>')
    # Tilted forearm
    parts.append(f'<line x1="756" y1="128" x2="914" y2="168" stroke="#E5C4A8" stroke-width="18" stroke-linecap="round"/>')
    parts.append(f'<line x1="756" y1="128" x2="914" y2="168" stroke="{UMBER}" stroke-width="1.6" stroke-linecap="round"/>')
    # Burn patch lower down on arm (water flows OVER it, not jet straight onto it!)
    parts.append(f'<ellipse cx="860" cy="154" rx="18" ry="8" transform="rotate(14 860 154)" fill="{TERRA}" opacity="0.8"/>')
    parts.append(dim_h(786, 860, 114, "15 cm", OCHRE, fs=14, above=True))
    parts.append(txt(828, 214, "Ruissellement doux", fs=18, fill=INK, weight="700", anchor="middle", serif=True))
    parts.append(lines_txt(
        828, 248,
        [
            "Faire couler l'eau 15 cm",
            "AU-DESSUS de la brûlure",
            "(elle ruisselle dessus).",
            "",
            "✗ Jamais de jet fort",
            "direct qui arracherait",
            "la peau fragilisée !",
        ],
        fs=14, lh=22, fill=INK, anchor="middle",
    ))

    # Bottom 2-column Critical Reflexes + When to Call 15 (SAMU)!
    parts.append(box(18, 446, 536, 196, fill=CARD, stroke=LINE, sw=1.6))
    parts.append(txt(42, 478, "Bons gestes & erreurs fatales pendant l'arrosage :", fs=17.5, fill=INK, weight="700", serif=True))
    parts.append(lines_txt(
        42, 508,
        [
            "✓ RETIRER bagues, montres, bracelets dès le début (avant gonflement).",
            "✓ Couvrir ensuite d'un linge propre humide ou compresse stérile.",
            "✗ NE JAMAIS arracher un vêtement collé à la peau !",
            "✗ NE JAMAIS mettre de beurre, huile, pommade maison ou dentifrice.",
            "✗ Ne pas percer les cloques (barrière naturelle contre l'infection).",
        ],
        fs=13.8, lh=24, fill=INK,
    ))

    # Right Emergency Box: APPELER LE 15 (SAMU)!
    parts.append(box(572, 446, 410, 196, fill=TERRA_LT, stroke=TERRA, sw=2.2))
    parts.append(pill(777, 480, "APPELER LE 15 (SAMU) / 112 SI :", TERRA, "#FFFDF8", fs=15, w=322, h=32))
    parts.append(lines_txt(
        594, 518,
        [
            "• Surface > moitié de la paume de la victime",
            "• Zone critique : visage, cou, mains, pieds,",
            "  articulations ou parties génitales",
            "• Brûlure profonde (blanche / noire / insensible)",
            "• Jeune enfant, personne âgée ou brûlure chimique.",
        ],
        fs=13.6, lh=23, fill=INK, weight="600",
    ))

    parts.append(
        takeaway_bar(
            656,
            "Moyen mnémotechnique :",
            "15 °C · 15 minutes · 15 cm au-dessus · et le 15 (SAMU) au moindre signe de gravité !",
            "Premiers secours brûlure",
            accent=TERRA,
        )
    )
    return "".join(parts)


# Registry of plate builders (ALL 78 plates!)
PLATES: dict[str, Callable[[], str]] = {
    # Group 1 — Thermique, Énergie & Bâtiment (11)
    "conductivite-thermique-lambda": plate_conductivite_thermique_lambda,
    "resistance-thermique-r": plate_resistance_thermique_r,
    "coefficient-transmission-u": plate_coefficient_transmission_u,
    "dephasage-thermique": plate_dephasage_thermique,
    "perspirance-regle-5-1": plate_perspirance_regle_5_1,
    "pont-thermique": plate_pont_thermique,
    "inertie-thermique-bati": plate_inertie_thermique_bati,
    "vmc-simple-double-flux": plate_vmc_simple_double_flux,
    "point-de-rosee-habitat": plate_point_de_rosee_habitat,
    "thermosiphon-solaire": plate_thermosiphon_solaire,
    "biogaz-methanisation": plate_biogaz_methanisation,
    # Group 2 — Électricité, Réseaux & Mécanique (7)
    "batterie-lifepo4": plate_batterie_lifepo4,
    "regulateur-mppt": plate_regulateur_mppt,
    "consuel-nfc-15-100": plate_consuel_nfc_15_100,
    "tranchee-vrd": plate_tranchee_vrd,
    "chute-de-tension-dc": plate_chute_de_tension_dc,
    "interrupteur-differentiel-30ma": plate_interrupteur_differentiel_30ma,
    "contreventement-triangulation": plate_contreventement_triangulation,
    # Group 3 — Urbanisme, Foncier, Statuts, Économie, Bio & Institutions (23)
    "homologation-vasp": plate_homologation_vasp,
    "pastille-stecal": plate_pastille_stecal,
    "certificat-urbanisme-cub": plate_certificat_urbanisme_cub,
    "reglementation-re2020": plate_reglementation_re2020,
    "safer": plate_safer,
    "bail-rural-fermage": plate_bail_rural_fermage,
    "commodat-pret-usage": plate_commodat_pret_usage,
    "msa-cotisant-solidaire": plate_msa_cotisant_solidaire,
    "sma-surface-minimale": plate_sma_surface_minimale,
    "micro-ba": plate_micro_ba,
    "marche-en-avant-haccp": plate_marche_en_avant_haccp,
    "agriculture-biologique-ab": plate_agriculture_biologique_ab,
    "adivalor-spanc": plate_adivalor_spanc,
    "cuma": plate_cuma,
    "marge-horaire": plate_marge_horaire,
    "sigles-microferme": plate_sigles_microferme,
    "inrae": plate_inrae,
    "itab": plate_itab,
    "grab": plate_grab,
    "ede-sire-ddpp": plate_ede_sire_ddpp,
    "napi": plate_napi,
    "ugb": plate_ugb,
    "stere-bois": plate_stere_bois,
    # Group 4A — Biologie, Semences & Agronomie (17)
    "aminopyralide": plate_aminopyralide,
    "auxine": plate_auxine,
    "bacillus-thuringiensis": plate_bacillus_thuringiensis,
    "chilling-injury": plate_chilling_injury,
    "dli": plate_dli,
    "eliciteur": plate_eliciteur,
    "enzyme": plate_enzyme,
    "espece-gregaire": plate_espece_gregaire,
    "hybride-f1": plate_hybride_f1,
    "ivermectine": plate_ivermectine,
    "parthenogenese": plate_parthenogenese,
    "porosite": plate_porosite,
    "precocite": plate_precocite,
    "quiescence": plate_quiescence,
    "rusticite": plate_rusticite,
    "saints-de-glace": plate_saints_de_glace,
    "selection-massale": plate_selection_massale,
    # Group 4B — Agronomie avancée, Sol & Arboriculture (13)
    "sub-irrigation-fertigation": plate_sub_irrigation_fertigation,
    "symbiose": plate_symbiose,
    "thigmomorphogenese": plate_thigmomorphogenese,
    "pollinisation-croisee-triploide": plate_pollinisation_croisee_triploide,
    "heures-de-froid": plate_heures_de_froid,
    "alternance-fruitiere": plate_alternance_fruitiere,
    "acrotonie": plate_acrotonie,
    "pectine-maturite-climacterique": plate_pectine_maturite_climacterique,
    "agriculture-syntropique": plate_agriculture_syntropique,
    "maraichage-sol-vivant-msv": plate_maraichage_sol_vivant_msv,
    "biodynamie": plate_biodynamie,
    "phytoremediation": plate_phytoremediation,
    "biodisponibilite-metaux-lourds": plate_biodisponibilite_metaux_lourds,
    # Group 5 — Sécurité alimentaire, Élevage, Ergonomie & Secourisme (7)
    "activite-de-l-eau-aw": plate_activite_de_l_eau_aw,
    "methode-famacha-coproscopie": plate_methode_famacha_coproscopie,
    "ppa-trichine": plate_ppa_trichine,
    "trouble-musculo-squelettique-tms": plate_trouble_musculo_squelettique_tms,
    "leptospirose-hantavirus": plate_leptospirose_hantavirus,
    "tetanos-sol-vivant": plate_tetanos_sol_vivant,
    "regle-des-15-brulure": plate_regle_des_15_brulure,
}


def render_html_to_webp(page, html: str, out_path: Path) -> None:
    page.set_content(html, wait_until="load")
    page.evaluate("() => document.fonts.ready")
    page.wait_for_timeout(40)
    png_bytes = page.screenshot()
    with Image.open(io.BytesIO(png_bytes)) as im:
        im = im.convert("RGB").resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
        im.save(out_path, "WEBP", quality=84, method=6)
    kb = os.path.getsize(out_path) / 1024
    print(f"  OK {out_path.name} ({WIDTH}x{HEIGHT}, {kb:.1f} KB)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Render Deyrolle domain glossary plates.")
    parser.add_argument("--only", nargs="*", help="Render only specific slug(s).")
    args = parser.parse_args()

    slugs = args.only if args.only else list(PLATES.keys())
    unknown = [s for s in slugs if s not in PLATES]
    if unknown:
        raise SystemExit(f"Unknown slug(s): {', '.join(unknown)}")

    fonts_css = build_fonts_css()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    chrome_path = "/usr/bin/google-chrome"

    with sync_playwright() as p:
        launch_kwargs = {"executable_path": chrome_path} if Path(chrome_path).exists() else {}
        browser = p.chromium.launch(**launch_kwargs)
        try:
            page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=2)
            try:
                for slug in slugs:
                    html = wrap_svg_plate(fonts_css, PLATES[slug]())
                    render_html_to_webp(page, html, OUT_DIR / f"glossaire-{slug}.webp")
            finally:
                page.close()
        finally:
            browser.close()
    print(f"Rendered {len(slugs)} plate(s).")


if __name__ == "__main__":
    main()
