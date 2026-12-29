#!/usr/bin/env python3
"""
Render exact Deyrolle-style hybrid chemistry plates for the glossary:
  - 13 chemical elements: mathematically exact Bohr atom diagram (SVG) + pure element watercolor
  - 13 ions, molecules & chemistry concepts: exact vector diagrams + watercolor accents

Outputs 1100x825 WebP files directly to `static/img/glossaire-<slug>.webp` (quality=84, method=6),
matching `CLAUDE.md` and `docs/STYLE_GUIDE.md` typography (`Newsreader` + `Source Sans 3`).
"""

from __future__ import annotations

import base64
import io
import math
import os
import tempfile
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
FONTS_DIR = REPO / "static" / "fonts"
BASE_DIR = REPO / "assets" / "glossary"
OUT_DIR = REPO / "static" / "img"

WIDTH = 1100
HEIGHT = 825

INK = "#2D241C"
INK_SOFT = "#5D4F42"
PAPER = "#FAF7F0"
GREEN = "#3D6B44"
TERRA = "#A63F2B"
OCHRE = "#B67A22"
SLATE = "#3B5F7A"
MUTED_LINE = "#CFC5B4"


def font_data_uri(filename: str) -> str:
    data = (FONTS_DIR / filename).read_bytes()
    return "data:font/woff2;base64," + base64.b64encode(data).decode("ascii")


def build_fonts_css() -> str:
    return f"""
@font-face {{
  font-family: 'Newsreader';
  src: url('{font_data_uri("newsreader-normal-400-latin.woff2")}') format('woff2');
  font-weight: 400 700;
  font-style: normal;
}}
@font-face {{
  font-family: 'Newsreader';
  src: url('{font_data_uri("newsreader-italic-400-latin.woff2")}') format('woff2');
  font-weight: 400 700;
  font-style: italic;
}}
@font-face {{
  font-family: 'Source Sans 3';
  src: url('{font_data_uri("source-sans-3-normal-400-latin.woff2")}') format('woff2');
  font-weight: 400 700;
  font-style: normal;
}}
@font-face {{
  font-family: 'Source Sans 3';
  src: url('{font_data_uri("source-sans-3-italic-400-latin.woff2")}') format('woff2');
  font-weight: 400 700;
  font-style: italic;
}}
""".strip()


def normalize_paper_to_white(img_path: Path) -> str:
    """Normalize cream paper corners to pure white so mix-blend-mode: multiply leaves zero seam."""
    with Image.open(img_path) as im:
        im = im.convert("RGB")
        px = im.load()
        w, h = im.size
        pad_x = min(14, max(0, w // 20))
        pad_y = min(14, max(0, h // 20))
        samples = [
            px[pad_x, pad_y],
            px[w - 1 - pad_x, pad_y],
            px[pad_x, h - 1 - pad_y],
            px[w - 1 - pad_x, h - 1 - pad_y],
        ]
        bg = [sum(s[c] for s in samples) / len(samples) for c in range(3)]
        lut: list[int] = []
        for c in range(3):
            denom = max(bg[c], 220.0)
            lut.extend(min(255, int(round(v * 255.0 / denom))) for v in range(256))
        im = im.point(lut)
        buf = io.BytesIO()
        im.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def bohr_svg(
    symbol: str,
    protons: int,
    neutrons: int,
    shells: list[int],
    accent: str = GREEN,
    charge: str | None = None,
    size: int = 430,
) -> str:
    """Generate a mathematically exact Bohr atom/ion SVG diagram."""
    cx = size / 2
    cy = size / 2
    n_shells = len(shells)
    shell_names = ["K", "L", "M", "N", "O", "P"]

    # Dynamic radii so 1-6 shells all fill comfortably and leave room for brackets/labels
    outer_r = 176 if charge else 186
    nuc_r = 40 if n_shells <= 3 else (36 if n_shells == 4 else 31)
    if n_shells == 1:
        radii = [110.0]
    else:
        inner_r = nuc_r + (38 if n_shells <= 3 else (30 if n_shells == 4 else 24))
        step = (outer_r - inner_r) / (n_shells - 1)
        radii = [inner_r + i * step for i in range(n_shells)]

    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">']

    # Subtle cream halo behind atom
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{outer_r + 18}" fill="#F4EFE3" opacity="0.55"/>')

    # Shell rings + labels
    for i, r in enumerate(radii):
        is_val = i == n_shells - 1
        stroke = accent if is_val else "#8C7D6B"
        sw = 2.4 if is_val else (1.5 if n_shells <= 4 else 1.2)
        dash = "" if is_val else ' stroke-dasharray="4 3"' if i % 2 == 1 and n_shells <= 3 else ""
        op = "0.95" if is_val else "0.62"
        parts.append(
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="none" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{dash}/>'
        )

    # Electron dots on each shell (exact count!)
    for i, (r, count) in enumerate(zip(radii, shells)):
        is_val = i == n_shells - 1
        if count >= 30:
            er = 3.8
        elif count >= 18:
            er = 4.6
        elif count >= 10:
            er = 5.4
        elif is_val:
            er = 7.2
        else:
            er = 5.8
        fill = accent if is_val else SLATE
        # Start at -90 deg (top); slight offset on inner shells for visual harmony
        offset = -math.pi / 2
        if i == 0 and count == 2:
            angles = [-math.pi / 2, math.pi / 2]
        elif is_val and count == 2:
            angles = [-math.pi / 2, math.pi / 2]
        elif is_val and count == 1:
            angles = [-math.pi / 2]
        else:
            angles = [offset + 2 * math.pi * k / count for k in range(count)]
        for ang in angles:
            ex = cx + r * math.cos(ang)
            ey = cy + r * math.sin(ang)
            parts.append(
                f'<circle cx="{ex:.1f}" cy="{ey:.1f}" r="{er:.1f}" fill="{fill}" stroke="{PAPER}" stroke-width="1.6"/>'
            )

    # Delicate shell letters on the bottom-right diagonal (clear of electrons when possible)
    # Place K/L/M/N/O/P cleanly inside small cream badges at -35 deg
    label_angle = math.radians(-145)
    for i, r in enumerate(radii):
        if n_shells >= 5 and i == 0:
            continue  # avoid crowding tiny innermost ring badge
        lx = cx + r * math.cos(label_angle)
        ly = cy + r * math.sin(label_angle)
        is_val = i == n_shells - 1
        lc = accent if is_val else INK_SOFT
        parts.append(
            f'<rect x="{lx - 9:.1f}" y="{ly - 9:.1f}" width="18" height="18" rx="4" fill="{PAPER}" opacity="0.92"/>'
        )
        parts.append(
            f'<text x="{lx:.1f}" y="{ly + 4.5:.1f}" text-anchor="middle" font-family="Source Sans 3, sans-serif" '
            f'font-size="11.5" font-weight="700" fill="{lc}">{shell_names[i]}</text>'
        )

    # Nucleus
    parts.append(
        f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{nuc_r + 4}" fill="{accent}" opacity="0.14"/>'
    )
    parts.append(
        f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{nuc_r}" fill="#F3EAE0" stroke="{accent}" stroke-width="2.4"/>'
    )
    parts.append(
        f'<text x="{cx:.1f}" y="{cy + 2:.1f}" text-anchor="middle" font-family="Newsreader, serif" '
        f'font-size="{25 if n_shells <= 4 else 21}" font-weight="700" fill="{INK}">{symbol}</text>'
    )
    parts.append(
        f'<text x="{cx:.1f}" y="{cy + (19 if n_shells <= 4 else 17):.1f}" text-anchor="middle" '
        f'font-family="Source Sans 3, sans-serif" font-size="{11.5 if n_shells <= 4 else 10}" font-weight="600" fill="{INK_SOFT}">{protons} p⁺</text>'
    )

    # Optional ion brackets + charge superscript
    if charge:
        bx1, bx2 = 22, size - 22
        by1, by2 = 24, size - 24
        parts.append(
            f'<path d="M{bx1+16},{by1} L{bx1},{by1} L{bx1},{by2} L{bx1+16},{by2}" fill="none" stroke="{INK}" stroke-width="2.4"/>'
            f'<path d="M{bx2-16},{by1} L{bx2},{by1} L{bx2},{by2} L{bx2-16},{by2}" fill="none" stroke="{INK}" stroke-width="2.4"/>'
            f'<text x="{bx2 - 2}" y="{by1 + 22}" text-anchor="end" font-family="Newsreader, serif" font-size="28" font-weight="700" fill="{accent}">{charge}</text>'
        )

    parts.append("</svg>")
    return "\n".join(parts)


def shell_layout_html(shells: list[int], accent: str) -> str:
    names = ["K", "L", "M", "N", "O", "P"]
    items = []
    for i, count in enumerate(shells):
        cls = "shell-chip is-val" if i == len(shells) - 1 else "shell-chip"
        style = f' style="border-color:{accent};color:{accent};background:#fff;"' if i == len(shells) - 1 else ""
        items.append(f'<span class="{cls}"{style}><b>{names[i]}</b> : {count}</span>')
    return " ".join(items)


def base_page_html(fonts_css: str, body_html: str) -> str:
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
  color: {INK};
  font-family: 'Source Sans 3', sans-serif;
  overflow: hidden;
}}
.plate {{
  width: {WIDTH}px;
  height: {HEIGHT}px;
  padding: 36px 46px 32px;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(ellipse at 20% 15%, rgba(255,255,255,0.45), transparent 60%),
    radial-gradient(ellipse at 85% 85%, rgba(182,122,34,0.05), transparent 55%),
    {PAPER};
  position: relative;
}}
.plate-border {{
  position: absolute;
  inset: 14px;
  border: 1px solid rgba(45,36,28,0.16);
  pointer-events: none;
}}
.plate-header {{
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 18px;
  border-bottom: 1.5px solid rgba(45,36,28,0.22);
  margin-bottom: 22px;
}}
.header-left {{
  display: flex;
  align-items: center;
  gap: 18px;
}}
.tile {{
  width: 78px;
  height: 78px;
  border: 2.2px solid {INK};
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #FFFDF8;
  line-height: 1;
  position: relative;
  flex-shrink: 0;
}}
.tile-z {{
  position: absolute;
  top: 5px;
  left: 7px;
  font-size: 13px;
  font-weight: 700;
  color: {INK_SOFT};
}}
.tile-sym {{
  font-family: 'Newsreader', serif;
  font-size: 34px;
  font-weight: 700;
  margin-top: 6px;
}}
.tile-mass {{
  font-size: 11.5px;
  color: {INK_SOFT};
  margin-top: 2px;
}}
.title-wrap h1 {{
  font-family: 'Newsreader', serif;
  font-size: 36px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.08;
}}
.title-wrap p {{
  font-size: 16.5px;
  color: {INK_SOFT};
  font-style: italic;
  font-family: 'Newsreader', serif;
  margin-top: 4px;
}}
.badge {{
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1.5px solid currentColor;
  background: rgba(255,253,248,0.85);
  white-space: nowrap;
}}
.split {{
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1px 1fr;
  gap: 0 28px;
  align-items: stretch;
  min-height: 0;
}}
.divider {{
  background: rgba(45,36,28,0.18);
  margin: 10px 0 6px;
}}
.col {{
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 0;
}}
.col-label {{
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: {INK_SOFT};
  margin-bottom: 6px;
}}
.visual-box {{
  flex: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
}}
.visual-box img {{
  max-width: 100%;
  max-height: 410px;
  object-fit: contain;
  mix-blend-mode: multiply;
}}
.meta-row {{
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}}
.shell-chip {{
  font-size: 13px;
  padding: 3px 9px;
  border-radius: 5px;
  border: 1px solid rgba(45,36,28,0.22);
  background: #F4EFE3;
  color: {INK_SOFT};
}}
.caption-box {{
  margin-top: 10px;
  text-align: center;
  font-size: 14.5px;
  line-height: 1.38;
  color: {INK_SOFT};
  max-width: 440px;
}}
.caption-box strong {{
  color: {INK};
  font-weight: 600;
}}
.plate-footer {{
  margin-top: 18px;
  padding-top: 12px;
  border-top: 1px solid rgba(45,36,28,0.16);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13.5px;
  color: {INK_SOFT};
}}
.plate-footer strong {{
  color: {INK};
}}
.full-canvas {{
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 0;
}}
</style>
</head>
<body>
{body_html}
</body>
</html>"""


ELEMENTS = [
    {
        "slug": "azote",
        "symbol": "N",
        "name": "Azote",
        "z": 7,
        "neutrons": 7,
        "mass": "14,0 u",
        "shells": [2, 5],
        "badge": "Macro-élément · NPK",
        "subtitle": "Non-métal · 78 % de l'air sous forme de diazote (N₂)",
        "accent": GREEN,
        "pure_title": "Forme pure : gaz incolore (N₂) / liquide très froid",
        "pure_desc": "Liquide cryogénique à −196 °C émettant de la vapeur blanche au contact de l'air ; incolore et inodore à température ambiante.",
        "footer_left": "<strong>Ions absorbés :</strong> NH₄⁺ (ammonium) et NO₃⁻ (nitrates)",
        "footer_right": "Moteur des feuilles, tiges, protéines et chlorophylle",
    },
    {
        "slug": "phosphore",
        "symbol": "P",
        "name": "Phosphore",
        "z": 15,
        "neutrons": 16,
        "mass": "31,0 u",
        "shells": [2, 8, 5],
        "badge": "Macro-élément · NPK",
        "subtitle": "Non-métal · Clé de l'énergie cellulaire (ATP) et des racines",
        "accent": TERRA,
        "pure_title": "Formes pures : phosphore rouge & phosphore blanc",
        "pure_desc": "Poudre rouge stable (à gauche) et bâtonnet cireux blanc conservé sous l'eau car très réactif à l'air (à droite).",
        "footer_left": "<strong>Ions absorbés :</strong> H₂PO₄⁻ et HPO₄²⁻ (phosphates)",
        "footer_right": "Essentiel aux racines, à l'ADN, à la floraison et aux graines",
    },
    {
        "slug": "potassium",
        "symbol": "K",
        "name": "Potassium",
        "z": 19,
        "neutrons": 20,
        "mass": "39,1 u",
        "shells": [2, 8, 8, 1],
        "badge": "Macro-élément · NPK",
        "subtitle": "Métal alcalin très réactif · 1 seul électron de valence",
        "accent": OCHRE,
        "pure_title": "Forme pure : métal mou argenté conservé sous huile",
        "pure_desc": "Si réactif qu'il s'oxyde à l'air et s'enflamme au contact de l'eau ; on le garde immergé dans une huile minérale.",
        "footer_left": "<strong>Ion absorbé :</strong> K⁺ (cation monovalent)",
        "footer_right": "Régule l'eau (stomates), les sucres et la tenue des fruits",
    },
    {
        "slug": "calcium",
        "symbol": "Ca",
        "name": "Calcium",
        "z": 20,
        "neutrons": 20,
        "mass": "40,1 u",
        "shells": [2, 8, 8, 2],
        "badge": "Méso-élément · Secondaire",
        "subtitle": "Métal alcalino-terreux · Ciment des parois et du sol",
        "accent": SLATE,
        "pure_title": "Forme pure : métal blanc argenté terne",
        "pure_desc": "Solide léger à l'éclat argenté vite terni par l'air. Dans le sol, il existe surtout en carbonate (calcaire, craie).",
        "footer_left": "<strong>Ion absorbé :</strong> Ca²⁺ (ponts argile–humus)",
        "footer_right": "Rigidifie les cellules (évite le cul noir) et structure le CAH",
    },
    {
        "slug": "magnesium",
        "symbol": "Mg",
        "name": "Magnésium",
        "z": 12,
        "neutrons": 12,
        "mass": "24,3 u",
        "shells": [2, 8, 2],
        "badge": "Méso-élément · Secondaire",
        "subtitle": "Métal alcalino-terreux · Cœur de la molécule de chlorophylle",
        "accent": GREEN,
        "pure_title": "Forme pure : métal argenté léger en ruban",
        "pure_desc": "Métal brillant et malléable, souvent présenté en ruban ou petits lingots. Ne se trouve jamais pur dans le sol.",
        "footer_left": "<strong>Ion absorbé :</strong> Mg²⁺ (retenu par le CAH)",
        "footer_right": "Atome central de la chlorophylle et activateur d'enzymes",
    },
    {
        "slug": "soufre",
        "symbol": "S",
        "name": "Soufre",
        "z": 16,
        "neutrons": 16,
        "mass": "32,1 u",
        "shells": [2, 8, 6],
        "badge": "Méso-élément · Secondaire",
        "subtitle": "Non-métal natif · Protéines, arômes d'ail et chou",
        "accent": OCHRE,
        "pure_title": "Forme pure : cristaux et poudre jaune vif",
        "pure_desc": "Un des rares éléments présents à l'état pur dans la nature (terrains volcaniques) ; poudre utilisée contre l'oïdium.",
        "footer_left": "<strong>Ion absorbé :</strong> SO₄²⁻ (sulfates)",
        "footer_right": "Constituant d'acides aminés et fongicide minéral bio",
    },
    {
        "slug": "fer",
        "symbol": "Fe",
        "name": "Fer",
        "z": 26,
        "neutrons": 30,
        "mass": "55,8 u",
        "shells": [2, 8, 14, 2],
        "badge": "Oligo-élément essentiel",
        "subtitle": "Métal de transition · Indispensable à la chlorophylle",
        "accent": TERRA,
        "pure_title": "Forme pure : métal gris acier & limaille",
        "pure_desc": "Métal dense et magnétique, très abondant dans la croûte terrestre. S'oxyde en rouille (oxydes de fer) à l'air humide.",
        "footer_left": "<strong>Ions absorbés :</strong> Fe²⁺ / Fe³⁺ (bloqué en sol calcaire)",
        "footer_right": "Une carence provoque la chlorose (feuilles jaunes, nervures vertes)",
    },
    {
        "slug": "bore",
        "symbol": "B",
        "name": "Bore",
        "z": 5,
        "neutrons": 6,
        "mass": "10,8 u",
        "shells": [2, 3],
        "badge": "Oligo-élément essentiel",
        "subtitle": "Métalloïde · Croissance des bourgeons et nouaison",
        "accent": GREEN,
        "pure_title": "Forme pure : fragments sombres cristallisés",
        "pure_desc": "Métalloïde très dur, brun-noir à reflets brillants. Utile en traces infimes ; vite toxique en excès.",
        "footer_left": "<strong>Forme absorbée :</strong> acide borique H₃BO₃",
        "footer_right": "Indispensable aux jeunes tissus, au pollen et aux racines",
    },
    {
        "slug": "zinc",
        "symbol": "Zn",
        "name": "Zinc",
        "z": 30,
        "neutrons": 35,
        "mass": "65,4 u",
        "shells": [2, 8, 18, 2],
        "badge": "Oligo-élément essentiel",
        "subtitle": "Métal de transition · Activateur de centaines d'enzymes",
        "accent": SLATE,
        "pure_title": "Forme pure : métal gris-bleuté cristallin",
        "pure_desc": "Métal aux reflets bleutés formant des facettes caractéristiques (« fleur » de zinc) lorsqu'il se solidifie.",
        "footer_left": "<strong>Ion absorbé :</strong> Zn²⁺ (traces)",
        "footer_right": "Synthèse d'auxine (croissance) et résistance au stress",
    },
    {
        "slug": "manganese",
        "symbol": "Mn",
        "name": "Manganèse",
        "z": 25,
        "neutrons": 30,
        "mass": "54,9 u",
        "shells": [2, 8, 13, 2],
        "badge": "Oligo-élément essentiel",
        "subtitle": "Métal de transition · Photosynthèse et enzymes de défense",
        "accent": OCHRE,
        "pure_title": "Forme pure : écailles gris acier cassantes",
        "pure_desc": "Métal dur et cassant aux nuances légèrement rosées ou bronzées en surface lorsqu'il s'oxyde.",
        "footer_left": "<strong>Ion absorbé :</strong> Mn²⁺ (peu soluble à pH élevé)",
        "footer_right": "Participe à la photosynthèse et à la défense des plantes",
    },
    {
        "slug": "cadmium",
        "symbol": "Cd",
        "name": "Cadmium",
        "z": 48,
        "neutrons": 64,
        "mass": "112,4 u",
        "shells": [2, 8, 18, 18, 2],
        "badge": "⚠ Métal lourd toxique",
        "subtitle": "Élément trace métallique (ETM) · Aucun rôle nutritif",
        "accent": TERRA,
        "pure_title": "Forme pure : métal mou blanc-bleuté",
        "pure_desc": "Métal malléable ressemblant à l'étain ou au zinc, toxique et persistant : à surveiller dans les sols pollués.",
        "footer_left": "<strong>Risque potager :</strong> accumulation dans épinards, laitues, racines",
        "footer_right": "Un sol vivant au pH neutre limite sa mobilité vers les légumes",
    },
    {
        "slug": "mercure",
        "symbol": "Hg",
        "name": "Mercure",
        "z": 80,
        "neutrons": 121,
        "mass": "200,6 u",
        "shells": [2, 8, 18, 32, 18, 2],
        "badge": "⚠ Métal lourd toxique",
        "subtitle": "Seul métal liquide à température ambiante · Persistant",
        "accent": TERRA,
        "pure_title": "Forme pure : métal liquide miroir argenté",
        "pure_desc": "Gouttes très denses et brillantes qui roulent sans mouiller le verre. Ses vapeurs et sels sont très toxiques.",
        "footer_left": "<strong>Risque environnemental :</strong> pollution durable des sols et eaux",
        "footer_right": "6 couches électroniques : atome très lourd (Z = 80)",
    },
    {
        "slug": "arsenic",
        "symbol": "As",
        "name": "Arsenic",
        "z": 33,
        "neutrons": 42,
        "mass": "74,9 u",
        "shells": [2, 8, 18, 5],
        "badge": "⚠ Métalloïde toxique",
        "subtitle": "Intermédiaire métal / non-métal · Poison persistant",
        "accent": TERRA,
        "pure_title": "Forme pure : cristaux gris acier en strates",
        "pure_desc": "Solide cassant à l'éclat métallique gris sombre, parfois présent naturellement dans certaines roches ou anciens sites.",
        "footer_left": "<strong>Vigilance :</strong> anciens vergers, sites industriels, bois traité",
        "footer_right": "En cas de doute, faire analyser le sol avant de cultiver",
    },
]


def render_element_plate(el: dict, fonts_css: str) -> str:
    base_uri = normalize_paper_to_white(BASE_DIR / el["slug"] / "base.webp")
    atom = bohr_svg(el["symbol"], el["z"], el["neutrons"], el["shells"], accent=el["accent"], size=430)
    chips = shell_layout_html(el["shells"], el["accent"])
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{el['accent']};">
        <span class="tile-z">{el['z']}</span>
        <span class="tile-sym" style="color:{el['accent']};">{el['symbol']}</span>
        <span class="tile-mass">{el['mass']}</span>
      </div>
      <div class="title-wrap">
        <h1>{el['name']}</h1>
        <p>{el['subtitle']}</p>
      </div>
    </div>
    <span class="badge" style="color:{el['accent']};">{el['badge']}</span>
  </header>

  <main class="split">
    <section class="col">
      <div class="col-label">Schéma de l'atome · Modèle de Bohr ({el['z']} e⁻)</div>
      <div class="visual-box">{atom}</div>
      <div class="meta-row">{chips}</div>
      <p class="caption-box"><strong>{el['z']} protons</strong> dans le noyau · couche externe en couleur ({'couches d internes aussi actives' if el['symbol'] in ('Fe','Mn','Zn','Cd','Hg') else 'électrons de valence'}).</p>
    </section>

    <div class="divider"></div>

    <section class="col">
      <div class="col-label">Forme pure de l'élément</div>
      <div class="visual-box">
        <img src="{base_uri}" alt="Forme pure de {el['name']}">
      </div>
      <p class="caption-box"><strong>{el['pure_title']}</strong><br>{el['pure_desc']}</p>
    </section>
  </main>

  <footer class="plate-footer">
    <span>{el['footer_left']}</span>
    <span>{el['footer_right']}</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_chlorure(fonts_css: str) -> str:
    base_uri = normalize_paper_to_white(BASE_DIR / "chlorure" / "base.webp")
    atom = bohr_svg("Cl", 17, 18, [2, 8, 8], accent=GREEN, charge="−", size=430)
    chips = shell_layout_html([2, 8, 8], GREEN)
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{GREEN};">
        <span class="tile-z">17</span>
        <span class="tile-sym" style="color:{GREEN};font-size:29px;">Cl⁻</span>
        <span class="tile-mass">35,5 u</span>
      </div>
      <div class="title-wrap">
        <h1>Ion chlorure (Cl⁻)</h1>
        <p>Atome de chlore (17 e⁻) ayant gagné 1 électron supplémentaire → 18 e⁻</p>
      </div>
    </div>
    <span class="badge" style="color:{GREEN};">Anion soluble · 1−</span>
  </header>
  <main class="split">
    <section class="col">
      <div class="col-label">Schéma de l'ion chlorure (17 p⁺ · 18 e⁻)</div>
      <div class="visual-box">{atom}</div>
      <div class="meta-row">{chips}</div>
      <p class="caption-box">Couche externe complète à <strong>8 électrons</strong> : l'ion est stable et chargé <strong>−1</strong>.</p>
    </section>
    <div class="divider"></div>
    <section class="col">
      <div class="col-label">Sel chlorure &amp; élément chlore pur</div>
      <div class="visual-box"><img src="{base_uri}" alt="Sel gemme halite et ampoule de chlore"></div>
      <p class="caption-box"><strong>Cristaux de sel (NaCl) &amp; chlore gazeux (Cl₂)</strong><br>Très soluble dans l'eau du sol ; en excès (sel, engrais chlorés), il brûle les racines sensibles.</p>
    </section>
  </main>
  <footer class="plate-footer">
    <span><strong>Charge nette :</strong> 17 (+) et 18 (−) = <strong>1−</strong></span>
    <span>Moins retenu par le complexe argilo-humique : vite lessivé</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_eau(fonts_css: str) -> str:
    base_uri = normalize_paper_to_white(BASE_DIR / "eau" / "base.webp")
    mol_svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 400" width="460" height="400">
  <circle cx="230" cy="190" r="165" fill="#F4EFE3" opacity="0.55"/>
  <!-- Second ghost molecule showing hydrogen bond -->
  <g opacity="0.38">
    <line x1="334" y1="264" x2="365" y2="288" stroke="{SLATE}" stroke-width="2.5" stroke-dasharray="6 5"/>
    <circle cx="388" cy="306" r="24" fill="#D5DEE3" stroke="{SLATE}" stroke-width="1.8"/>
    <text x="388" y="312" text-anchor="middle" font-family="Newsreader,serif" font-size="18" font-weight="700" fill="{SLATE}">O</text>
    <circle cx="426" cy="285" r="12" fill="#F7F3EA" stroke="{INK_SOFT}" stroke-width="1.4"/>
    <circle cx="400" cy="346" r="12" fill="#F7F3EA" stroke="{INK_SOFT}" stroke-width="1.4"/>
  </g>
  <text x="372" y="258" text-anchor="start" font-family="Source Sans 3,sans-serif" font-size="12.5" font-weight="600" fill="{SLATE}">liaison H</text>

  <!-- Main H2O molecule -->
  <line x1="230" y1="145" x2="128" y2="232" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
  <line x1="230" y1="145" x2="332" y2="232" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>

  <!-- Angle arc 104.5° -->
  <path d="M 183 185 A 62 62 0 0 0 277 185" fill="none" stroke="{OCHRE}" stroke-width="2.4" stroke-dasharray="4 3"/>
  <text x="230" y="228" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{OCHRE}">104,5°</text>

  <!-- Oxygen -->
  <circle cx="230" cy="145" r="52" fill="#C9D9E3" stroke="{SLATE}" stroke-width="3"/>
  <text x="230" y="153" text-anchor="middle" font-family="Newsreader,serif" font-size="38" font-weight="700" fill="{INK}">O</text>
  <text x="230" y="114" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{TERRA}">δ⁻</text>

  <!-- Hydrogen left -->
  <circle cx="128" cy="232" r="34" fill="#FFFDF8" stroke="{GREEN}" stroke-width="2.6"/>
  <text x="128" y="241" text-anchor="middle" font-family="Newsreader,serif" font-size="28" font-weight="700" fill="{INK}">H</text>
  <text x="108" y="278" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{SLATE}">δ⁺</text>

  <!-- Hydrogen right -->
  <circle cx="332" cy="232" r="34" fill="#FFFDF8" stroke="{GREEN}" stroke-width="2.6"/>
  <text x="332" y="241" text-anchor="middle" font-family="Newsreader,serif" font-size="28" font-weight="700" fill="{INK}">H</text>
  <text x="352" y="278" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{SLATE}">δ⁺</text>
</svg>"""
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{SLATE};">
        <span class="tile-z">mol.</span>
        <span class="tile-sym" style="color:{SLATE};font-size:27px;">H₂O</span>
        <span class="tile-mass">18,0 g/mol</span>
      </div>
      <div class="title-wrap">
        <h1>Eau (H₂O)</h1>
        <p>Molécule coudée polaire · Solvant universel du sol vivant et de la sève</p>
      </div>
    </div>
    <span class="badge" style="color:{SLATE};">Molécule polaire</span>
  </header>
  <main class="split">
    <section class="col">
      <div class="col-label">Structure géométrique (1 O + 2 H)</div>
      <div class="visual-box">{mol_svg}</div>
      <p class="caption-box"><strong>Coudée à 104,5° et polaire</strong> : le pôle oxygène attire les électrons (<strong>δ⁻</strong>), les hydrogènes sont positifs (<strong>δ⁺</strong>), ce qui permet de dissoudre les sels minéraux.</p>
    </section>
    <div class="divider"></div>
    <section class="col">
      <div class="col-label">Les trois états physiques purs</div>
      <div class="visual-box"><img src="{base_uri}" alt="Eau liquide, glace solide et vapeur"></div>
      <p class="caption-box"><strong>Liquide · Solide (glace) · Vapeur</strong><br>Seule substance naturelle courante présente sous ses trois états aux températures du jardin.</p>
    </section>
  </main>
  <footer class="plate-footer">
    <span><strong>Rôle clé :</strong> dissout les ions nutritifs et monte par capillarité dans la plante</span>
    <span>Constitue 75 à 95 % des légumes frais</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_carbonate_calcium(fonts_css: str) -> str:
    base_uri = normalize_paper_to_white(BASE_DIR / "carbonate-calcium" / "base.webp")
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 390" width="460" height="390">
  <circle cx="230" cy="175" r="158" fill="#F4EFE3" opacity="0.55"/>
  <!-- Ca2+ cation -->
  <circle cx="84" cy="175" r="44" fill="#DCE5EC" stroke="{SLATE}" stroke-width="2.8"/>
  <text x="84" y="182" text-anchor="middle" font-family="Newsreader,serif" font-size="28" font-weight="700" fill="{INK}">Ca<tspan dy="-11" font-size="17" fill="{SLATE}">2+</tspan></text>
  <text x="84" y="242" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13" font-weight="600" fill="{INK_SOFT}">Cation calcium</text>

  <!-- Electrostatic attraction dashes -->
  <line x1="134" y1="175" x2="206" y2="175" stroke="{OCHRE}" stroke-width="2.4" stroke-dasharray="5 5"/>
  <text x="170" y="164" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="11.5" font-weight="700" fill="{OCHRE}">attraction</text>

  <!-- CO3 2- trigonal planar anion -->
  <g transform="translate(324,175)">
    <line x1="0" y1="0" x2="0" y2="-82" stroke="{INK}" stroke-width="5"/>
    <line x1="5" y1="0" x2="5" y2="-82" stroke="{INK}" stroke-width="2.2" transform="translate(4,0)"/>
    <line x1="0" y1="0" x2="-71" y2="41" stroke="{INK}" stroke-width="5"/>
    <line x1="0" y1="0" x2="71" y2="41" stroke="{INK}" stroke-width="5"/>
    <!-- Bracket around CO3 -->
    <path d="M-104,-114 L-114,-114 L-114,82 L-104,82" fill="none" stroke="{TERRA}" stroke-width="2"/>
    <path d="M104,-114 L114,-114 L114,82 L104,82" fill="none" stroke="{TERRA}" stroke-width="2"/>
    <text x="100" y="-88" text-anchor="end" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{TERRA}">2−</text>

    <circle cx="0" cy="0" r="28" fill="#E6E1D9" stroke="{INK}" stroke-width="2.5"/>
    <text x="0" y="9" text-anchor="middle" font-family="Newsreader,serif" font-size="26" font-weight="700" fill="{INK}">C</text>

    <circle cx="0" cy="-82" r="25" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.2"/>
    <text x="0" y="-73" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">O</text>

    <circle cx="-71" cy="41" r="25" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.2"/>
    <text x="-71" y="50" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">O</text>

    <circle cx="71" cy="41" r="25" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.2"/>
    <text x="71" y="50" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">O</text>
    <text x="0" y="102" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13" font-weight="600" fill="{INK_SOFT}">Ion carbonate (CO₃²⁻)</text>
  </g>

  <!-- Vinegar test equation -->
  <rect x="34" y="318" width="392" height="50" rx="8" fill="#FFFDF8" stroke="rgba(45,36,28,0.22)" stroke-width="1.4"/>
  <text x="230" y="349" text-anchor="middle" font-family="Newsreader,serif" font-size="18.5" font-weight="600" fill="{INK}">CaCO₃ + 2 H⁺ (vinaigre) → Ca²⁺ + <tspan fill="{TERRA}">CO₂ ↑</tspan> + H₂O</text>
</svg>"""
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{OCHRE};">
        <span class="tile-z">sel</span>
        <span class="tile-sym" style="color:{OCHRE};font-size:21px;">CaCO₃</span>
        <span class="tile-mass">100,1 g/mol</span>
      </div>
      <div class="title-wrap">
        <h1>Carbonate de calcium (CaCO₃)</h1>
        <p>Sel minéral du calcaire, de la craie et de la calcite</p>
      </div>
    </div>
    <span class="badge" style="color:{OCHRE};">Sol calcaire · pH &gt; 7,5</span>
  </header>
  <main class="split">
    <section class="col">
      <div class="col-label">Association ionique Ca²⁺ + CO₃²⁻</div>
      <div class="visual-box">{svg}</div>
      <p class="caption-box">Au contact d'un acide (vinaigre), l'ion carbonate se casse et libère des <strong>bulles de CO₂</strong>.</p>
    </section>
    <div class="divider"></div>
    <section class="col">
      <div class="col-label">Formes naturelles &amp; test à l'acide</div>
      <div class="visual-box"><img src="{base_uri}" alt="Calcaire, cristal de calcite et craie avec goutte d'acide effervescente"></div>
      <p class="caption-box"><strong>Calcaire poreux, calcite et craie</strong><br>Fait mousser le vinaigre blanc : test simple du jardinier pour repérer une terre calcaire.</p>
    </section>
  </main>
  <footer class="plate-footer">
    <span><strong>Effet au sol :</strong> remonte le pH (alcalinise) et peut bloquer le fer</span>
    <span>Présent aussi dans les coquilles d'œufs et d'escargots</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_ion_plate(
    fonts_css: str,
    tile_sym: str,
    tile_sub: str,
    title: str,
    subtitle: str,
    badge: str,
    accent: str,
    svg_html: str,
    right_html: str,
    footer_left: str,
    footer_right: str,
) -> str:
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{accent};">
        <span class="tile-z">ion</span>
        <span class="tile-sym" style="color:{accent};font-size:23px;">{tile_sym}</span>
        <span class="tile-mass">{tile_sub}</span>
      </div>
      <div class="title-wrap">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
    <span class="badge" style="color:{accent};">{badge}</span>
  </header>
  <main class="split">
    <section class="col">
      <div class="col-label">Géométrie &amp; charge de l'ion</div>
      <div class="visual-box">{svg_html}</div>
    </section>
    <div class="divider"></div>
    <section class="col">
      <div class="col-label">Comportement dans le sol</div>
      <div class="visual-box" style="flex-direction:column;padding:12px;">{right_html}</div>
    </section>
  </main>
  <footer class="plate-footer">
    <span>{footer_left}</span>
    <span>{footer_right}</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_ammonium(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 410" width="430" height="410">
  <circle cx="215" cy="205" r="168" fill="#F4EFE3" opacity="0.55"/>
  <!-- Brackets -->
  <path d="M52,32 L34,32 L34,378 L52,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <path d="M378,32 L396,32 L396,378 L378,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <text x="392" y="64" text-anchor="end" font-family="Newsreader,serif" font-size="36" font-weight="700" fill="{GREEN}">+</text>

  <!-- Tetrahedral bonds -->
  <line x1="215" y1="205" x2="215" y2="85" stroke="{INK}" stroke-width="6"/>
  <line x1="215" y1="205" x2="112" y2="270" stroke="{INK}" stroke-width="6"/>
  <line x1="215" y1="205" x2="318" y2="270" stroke="{INK}" stroke-width="6"/>
  <line x1="215" y1="205" x2="215" y2="322" stroke="{INK}" stroke-width="4" stroke-dasharray="6 4" opacity="0.72"/>

  <!-- Nitrogen center -->
  <circle cx="215" cy="205" r="46" fill="#D5E4D6" stroke="{GREEN}" stroke-width="3"/>
  <text x="215" y="216" text-anchor="middle" font-family="Newsreader,serif" font-size="36" font-weight="700" fill="{INK}">N</text>
  <text x="215" y="236" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="12" font-weight="700" fill="{GREEN}">7 p⁺</text>

  <!-- 4 Hydrogens -->
  {"".join(f'<circle cx="{x}" cy="{y}" r="28" fill="#FFFDF8" stroke="{SLATE}" stroke-width="2.4"/><text x="{x}" y="{y+9}" text-anchor="middle" font-family="Newsreader,serif" font-size="25" font-weight="700" fill="{INK}">H</text>' for x, y in [(215,85),(112,270),(318,270),(215,322)])}
  <text x="215" y="366" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-weight="600" fill="{INK_SOFT}">Forme tétraédrique (109,5°) · 1 N + 4 H</text>
</svg>"""
    right = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 390" width="430" height="390">
  <!-- Negative clay-humus sheet -->
  <rect x="30" y="235" width="370" height="72" rx="14" fill="#C9A882" stroke="{INK}" stroke-width="2"/>
  <text x="215" y="264" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{INK}">Complexe argilo-humique (CAH)</text>
  {"".join(f'<circle cx="{x}" cy="288" r="10" fill="#FFFDF8" stroke="{TERRA}" stroke-width="1.6"/><text x="{x}" y="293" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{TERRA}">−</text>' for x in [85, 135, 185, 235, 285, 335])}

  <!-- NH4+ held tightly -->
  <g transform="translate(135,162)">
    <circle cx="0" cy="0" r="38" fill="#D5E4D6" stroke="{GREEN}" stroke-width="2.6"/>
    <text x="0" y="7" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">NH₄⁺</text>
  </g>
  <line x1="135" y1="202" x2="135" y2="235" stroke="{GREEN}" stroke-width="2.6" stroke-dasharray="4 3"/>

  <g transform="translate(295,162)">
    <circle cx="0" cy="0" r="38" fill="#D5E4D6" stroke="{GREEN}" stroke-width="2.6"/>
    <text x="0" y="7" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">NH₄⁺</text>
  </g>
  <line x1="295" y1="202" x2="295" y2="235" stroke="{GREEN}" stroke-width="2.6" stroke-dasharray="4 3"/>

  <!-- Rain drops passing without leaching -->
  <text x="215" y="74" text-anchor="middle" font-family="Newsreader,serif" font-size="18" font-weight="600" fill="{GREEN}">✓ Retenu par attraction électrostatique</text>
  <text x="215" y="99" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14.5" fill="{INK_SOFT}">La charge (+) se colle aux charges (−) de l'argile et de l'humus.</text>
  <rect x="44" y="330" width="342" height="44" rx="7" fill="#FFFDF8" stroke="rgba(45,36,28,0.18)"/>
  <text x="215" y="357" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK}">Résiste au lessivage par la pluie d'hiver.</text>
</svg>"""
    return render_ion_plate(
        fonts_css, "NH₄⁺", "18,0 g/mol", "Ammonium (NH₄⁺)",
        "Forme d'azote chargée positivement (cation) retenue par le sol",
        "Cation · Azote retenu", GREEN, svg, right,
        "<strong>Bilan :</strong> 11 protons − 10 électrons = charge <strong>+1</strong>",
        "Issu du compost, des urines diluées et de la minéralisation",
    )


def render_nitrates(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 410" width="430" height="410">
  <circle cx="215" cy="205" r="168" fill="#F4EFE3" opacity="0.55"/>
  <path d="M52,32 L34,32 L34,378 L52,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <path d="M378,32 L396,32 L396,378 L378,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <text x="392" y="64" text-anchor="end" font-family="Newsreader,serif" font-size="40" font-weight="700" fill="{TERRA}">−</text>

  <!-- Trigonal planar 120° bonds -->
  <line x1="211" y1="205" x2="211" y2="92" stroke="{INK}" stroke-width="4.5"/>
  <line x1="219" y1="205" x2="219" y2="92" stroke="{INK}" stroke-width="4.5"/>
  <line x1="215" y1="205" x2="118" y2="262" stroke="{INK}" stroke-width="6"/>
  <line x1="215" y1="205" x2="312" y2="262" stroke="{INK}" stroke-width="6"/>

  <!-- Angle label -->
  <path d="M180,226 A40,40 0 0,0 250,226" fill="none" stroke="{OCHRE}" stroke-width="2" stroke-dasharray="3 3"/>
  <text x="215" y="264" text-anchor="middle" font-family="Newsreader,serif" font-size="16" font-weight="700" fill="{OCHRE}">120°</text>

  <!-- Center N -->
  <circle cx="215" cy="205" r="42" fill="#DCE5EC" stroke="{SLATE}" stroke-width="3"/>
  <text x="215" y="216" text-anchor="middle" font-family="Newsreader,serif" font-size="34" font-weight="700" fill="{INK}">N</text>

  <!-- 3 Oxygens -->
  {"".join(f'<circle cx="{x}" cy="{y}" r="32" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.6"/><text x="{x}" y="{y+10}" text-anchor="middle" font-family="Newsreader,serif" font-size="27" font-weight="700" fill="{INK}">O</text>' for x, y in [(215,92),(118,262),(312,262)])}
  <text x="215" y="346" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-weight="600" fill="{INK_SOFT}">Forme plane trigonale (120°) · 1 N + 3 O</text>
  <text x="215" y="366" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="12.5" fill="{INK_SOFT}">Liaison double répartie entre les 3 oxygènes (résonance)</text>
</svg>"""
    right = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 390" width="430" height="390">
  <rect x="30" y="195" width="370" height="70" rx="14" fill="#C9A882" stroke="{INK}" stroke-width="2"/>
  <text x="215" y="222" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{INK}">Complexe argilo-humique (CAH)</text>
  {"".join(f'<circle cx="{x}" cy="246" r="10" fill="#FFFDF8" stroke="{TERRA}" stroke-width="1.6"/><text x="{x}" y="251" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{TERRA}">−</text>' for x in [85, 135, 185, 235, 285, 335])}

  <g transform="translate(135,126)">
    <circle cx="0" cy="0" r="36" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.6"/>
    <text x="0" y="7" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{INK}">NO₃⁻</text>
  </g>
  <text x="135" y="182" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{TERRA}">⇄ repoussé</text>

  <g transform="translate(295,126)">
    <circle cx="0" cy="0" r="36" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.6"/>
    <text x="0" y="7" text-anchor="middle" font-family="Newsreader,serif" font-size="21" font-weight="700" fill="{INK}">NO₃⁻</text>
  </g>
  <text x="295" y="182" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" font-weight="700" fill="{TERRA}">⇄ repoussé</text>

  <!-- Leaching arrow -->
  <path d="M215,274 L215,314" stroke="{SLATE}" stroke-width="4" stroke-linecap="round"/>
  <path d="M204,302 L215,317 L226,302" fill="none" stroke="{SLATE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="215" y="54" text-anchor="middle" font-family="Newsreader,serif" font-size="18" font-weight="600" fill="{TERRA}">⚠ Répulsion électrostatique (− / −)</text>
  <text x="215" y="77" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Très vite absorbé par les racines, mais emporté par la pluie.</text>
  <rect x="40" y="330" width="350" height="44" rx="7" fill="#FFFDF8" stroke="rgba(45,36,28,0.18)"/>
  <text x="215" y="357" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">Un engrais vert d'automne (CIPAN) piège ces nitrates.</text>
</svg>"""
    return render_ion_plate(
        fonts_css, "NO₃⁻", "62,0 g/mol", "Nitrates (NO₃⁻)",
        "Forme minérale oxydée de l'azote, très mobile dans l'eau du sol",
        "Anion · Lessivable", TERRA, svg, right,
        "<strong>Bilan :</strong> 31 protons − 32 électrons = charge <strong>−1</strong>",
        "Produit par les bactéries nitrifiantes en sol aéré",
    )


def render_phosphate(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 410" width="430" height="410">
  <circle cx="215" cy="205" r="168" fill="#F4EFE3" opacity="0.55"/>
  <path d="M46,32 L28,32 L28,378 L46,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <path d="M384,32 L402,32 L402,378 L384,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <text x="396" y="64" text-anchor="end" font-family="Newsreader,serif" font-size="30" font-weight="700" fill="{TERRA}">−</text>

  <!-- Tetrahedral bonds -->
  <line x1="211" y1="205" x2="211" y2="95" stroke="{INK}" stroke-width="4.2"/>
  <line x1="219" y1="205" x2="219" y2="95" stroke="{INK}" stroke-width="4.2"/>
  <line x1="215" y1="205" x2="115" y2="262" stroke="{INK}" stroke-width="6"/>
  <line x1="215" y1="205" x2="315" y2="262" stroke="{INK}" stroke-width="6"/>
  <line x1="215" y1="205" x2="215" y2="305" stroke="{INK}" stroke-width="4" stroke-dasharray="6 4" opacity="0.72"/>
  <!-- OH bonds -->
  <line x1="115" y1="262" x2="72" y2="230" stroke="{INK}" stroke-width="3.5"/>
  <line x1="315" y1="262" x2="358" y2="230" stroke="{INK}" stroke-width="3.5"/>

  <circle cx="215" cy="205" r="44" fill="#F0DFD3" stroke="{OCHRE}" stroke-width="3"/>
  <text x="215" y="216" text-anchor="middle" font-family="Newsreader,serif" font-size="34" font-weight="700" fill="{INK}">P</text>

  {"".join(f'<circle cx="{x}" cy="{y}" r="28" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.4"/><text x="{x}" y="{y+9}" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="700" fill="{INK}">O</text>' for x, y in [(215,95),(115,262),(315,262),(215,305)])}
  {"".join(f'<circle cx="{x}" cy="{y}" r="18" fill="#FFFDF8" stroke="{SLATE}" stroke-width="2"/><text x="{x}" y="{y+6}" text-anchor="middle" font-family="Newsreader,serif" font-size="16" font-weight="700" fill="{INK}">H</text>' for x, y in [(72,230),(358,230)])}

  <text x="215" y="362" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-weight="600" fill="{INK_SOFT}">Ion dihydrogénophosphate H₂PO₄⁻ (tétraédrique)</text>
</svg>"""
    right = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 390" width="430" height="390">
  <text x="215" y="42" text-anchor="middle" font-family="Newsreader,serif" font-size="20" font-weight="600" fill="{INK}">Disponibilité selon le pH du sol</text>
  <rect x="35" y="68" width="360" height="68" rx="10" fill="#F2DDD7" stroke="{TERRA}" stroke-width="1.6"/>
  <text x="54" y="96" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="700" fill="{TERRA}">pH &lt; 5,5 (sol acide)</text>
  <text x="54" y="119" font-family="Source Sans 3,sans-serif" font-size="13.5" fill="{INK}">Bloqué par les oxydes de fer et d'aluminium</text>

  <rect x="35" y="154" width="360" height="80" rx="10" fill="#E3EDE2" stroke="{GREEN}" stroke-width="2.2"/>
  <text x="54" y="185" font-family="Source Sans 3,sans-serif" font-size="15.5" font-weight="700" fill="{GREEN}">✓ pH 6,0 à 7,2 (optimal)</text>
  <text x="54" y="210" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">Formes assimilables : <tspan font-weight="700">H₂PO₄⁻</tspan> et <tspan font-weight="700">HPO₄²⁻</tspan></text>

  <rect x="35" y="252" width="360" height="68" rx="10" fill="#EFE8D4" stroke="{OCHRE}" stroke-width="1.6"/>
  <text x="54" y="280" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="700" fill="{OCHRE}">pH &gt; 7,5 (sol calcaire)</text>
  <text x="54" y="303" font-family="Source Sans 3,sans-serif" font-size="13.5" fill="{INK}">Précipité avec le calcium (peu mobile)</text>

  <text x="215" y="356" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-style="italic" fill="{INK_SOFT}">Les mycorhizes explorent le sol pour ramener le phosphore.</text>
</svg>"""
    return render_ion_plate(
        fonts_css, "PO₄³⁻", "H₂PO₄⁻/HPO₄²⁻", "Phosphate",
        "Forme ionique du phosphore absorbée dans l'eau du sol",
        "Anion peu mobile", OCHRE, svg, right,
        "<strong>Contrairement aux nitrates :</strong> très peu lessivé par la pluie",
        "Se fixe fortement aux minéraux argileux, au fer et au calcaire",
    )


def render_sulfate(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 410" width="430" height="410">
  <circle cx="215" cy="205" r="168" fill="#F4EFE3" opacity="0.55"/>
  <path d="M52,32 L34,32 L34,378 L52,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <path d="M378,32 L396,32 L396,378 L378,378" fill="none" stroke="{INK}" stroke-width="2.5"/>
  <text x="392" y="64" text-anchor="end" font-family="Newsreader,serif" font-size="30" font-weight="700" fill="{OCHRE}">2−</text>

  <line x1="211" y1="205" x2="211" y2="90" stroke="{INK}" stroke-width="3.8"/>
  <line x1="219" y1="205" x2="219" y2="90" stroke="{INK}" stroke-width="3.8"/>
  <line x1="213" y1="201" x2="110" y2="262" stroke="{INK}" stroke-width="3.8"/>
  <line x1="217" y1="209" x2="114" y2="270" stroke="{INK}" stroke-width="3.8"/>
  <line x1="215" y1="205" x2="318" y2="266" stroke="{INK}" stroke-width="5.5"/>
  <line x1="215" y1="205" x2="215" y2="316" stroke="{INK}" stroke-width="4" stroke-dasharray="6 4" opacity="0.72"/>

  <circle cx="215" cy="205" r="44" fill="#F7EAC3" stroke="{OCHRE}" stroke-width="3"/>
  <text x="215" y="216" text-anchor="middle" font-family="Newsreader,serif" font-size="36" font-weight="700" fill="{INK}">S</text>

  {"".join(f'<circle cx="{x}" cy="{y}" r="30" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.5"/><text x="{x}" y="{y+9}" text-anchor="middle" font-family="Newsreader,serif" font-size="26" font-weight="700" fill="{INK}">O</text>' for x, y in [(215,90),(112,266),(318,266),(215,316)])}
  <text x="215" y="358" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.2" font-weight="600" fill="{INK_SOFT}">Symétrie tétraédrique (109,5°) · 1 S + 4 O</text>
  <text x="215" y="376" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="12" fill="{INK_SOFT}">2 liaisons S=O et 2 liaisons S−O⁻ (résonance)</text>
</svg>"""
    right = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 390" width="430" height="390">
  <rect x="30" y="54" width="370" height="84" rx="10" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="1.8"/>
  <text x="52" y="86" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{INK}">Forme soluble absorbée</text>
  <text x="52" y="114" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Les racines puisent le soufre sous forme SO₄²⁻ dans l'eau.</text>

  <rect x="30" y="158" width="370" height="84" rx="10" fill="#E3EDE2" stroke="{GREEN}" stroke-width="1.8"/>
  <text x="52" y="190" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{INK}">Sources naturelles</text>
  <text x="52" y="218" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Compost, fumier, gypse, sulfate de potassium, patentkali.</text>

  <rect x="30" y="262" width="370" height="84" rx="10" fill="#DCE5EC" stroke="{SLATE}" stroke-width="1.8"/>
  <text x="52" y="294" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{INK}">Usage en potager</text>
  <text x="52" y="322" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Protéines végétales, goût des oignons, aulx et choux.</text>
</svg>"""
    return render_ion_plate(
        fonts_css, "SO₄²⁻", "96,1 g/mol", "Sulfate (SO₄²⁻)",
        "Ion soufré soluble, double charge négative (anion divalent)",
        "Anion soufré · 2−", OCHRE, svg, right,
        "<strong>Bilan :</strong> 48 protons − 50 électrons = charge <strong>2−</strong>",
        "Peu retenu par l'argile : le compost libère du soufre doucement",
    )


def render_dissolution(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 510" width="980" height="510">
  <!-- Background cards -->
  <rect x="18" y="20" width="300" height="450" rx="14" fill="#FFFDF8" stroke="rgba(45,36,28,0.2)"/>
  <rect x="368" y="20" width="594" height="450" rx="14" fill="#EEF4F7" stroke="rgba(59,95,122,0.32)"/>

  <!-- Step 1: Solid crystal lattice -->
  <text x="168" y="58" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="600" fill="{INK}">1. Solide cristallin (sel)</text>
  <text x="168" y="80" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Ions soudés en réseau régulier</text>
  <g transform="translate(88,125)">
    {"".join(
      f'<circle cx="{c*52+26}" cy="{r*52+26}" r="22" fill="{SLATE if (r+c)%2==0 else GREEN}" stroke="{INK}" stroke-width="1.6"/>'
      f'<text x="{c*52+26}" y="{r*52+32}" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" font-weight="700" fill="#fff">{"Na⁺" if (r+c)%2==0 else "Cl⁻"}</text>'
      for r in range(4) for c in range(3)
    )}
  </g>
  <text x="168" y="382" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Visible à l'œil nu (grain de sel)</text>
  <text x="168" y="422" text-anchor="middle" font-family="Newsreader,serif" font-size="18" font-weight="700" fill="{OCHRE}">+ Eau (H₂O)</text>

  <!-- Big arrow -->
  <line x1="322" y1="240" x2="360" y2="240" stroke="{OCHRE}" stroke-width="5" stroke-linecap="round"/>
  <path d="M350,228 L364,240 L350,252" fill="none" stroke="{OCHRE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Step 2: Hydrated separated ions in water -->
  <text x="665" y="58" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="600" fill="{INK}">2. Ions séparés et hydratés dans l'eau</text>
  <text x="665" y="80" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14" fill="{INK_SOFT}">Les molécules d'eau polaires (δ⁻ / δ⁺) entourent chaque ion</text>

  <!-- Hydrated Na+ (water oxygens point inward) -->
  <g transform="translate(525,245)">
    <circle cx="0" cy="0" r="30" fill="{SLATE}" stroke="{INK}" stroke-width="2"/>
    <text x="0" y="7" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="#fff">Na⁺</text>
    {"".join(
      f'<g transform="rotate({deg}) translate(0,-66)">'
      f'<circle cx="0" cy="0" r="14" fill="#C9D9E3" stroke="{SLATE}" stroke-width="1.8"/>'
      f'<circle cx="-11" cy="-12" r="7" fill="#fff" stroke="{INK_SOFT}" stroke-width="1.2"/>'
      f'<circle cx="11" cy="-12" r="7" fill="#fff" stroke="{INK_SOFT}" stroke-width="1.2"/>'
      f'</g>'
      for deg in [0, 90, 180, 270]
    )}
    <text x="0" y="135" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-weight="700" fill="{SLATE}">Pôle O (δ⁻) attiré par Na⁺</text>
  </g>

  <!-- Hydrated Cl- (water hydrogens point inward) -->
  <g transform="translate(805,245)">
    <circle cx="0" cy="0" r="30" fill="{GREEN}" stroke="{INK}" stroke-width="2"/>
    <text x="0" y="7" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="#fff">Cl⁻</text>
    {"".join(
      f'<g transform="rotate({deg}) translate(0,-72)">'
      f'<circle cx="-10" cy="14" r="7" fill="#fff" stroke="{INK_SOFT}" stroke-width="1.2"/>'
      f'<circle cx="10" cy="14" r="7" fill="#fff" stroke="{INK_SOFT}" stroke-width="1.2"/>'
      f'<circle cx="0" cy="0" r="14" fill="#C9D9E3" stroke="{SLATE}" stroke-width="1.8"/>'
      f'</g>'
      for deg in [45, 135, 225, 315]
    )}
    <text x="0" y="135" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-weight="700" fill="{GREEN}">Pôle H (δ⁺) attiré par Cl⁻</text>
  </g>

  <g transform="translate(472,400)"><circle cx="0" cy="-4" r="9" fill="#C9D9E3" stroke="{SLATE}" stroke-width="1.6"/><text x="16" y="1" font-family="Source Sans 3,sans-serif" font-size="13" fill="{INK_SOFT}">Oxygène (δ⁻)</text><circle cx="136" cy="-4" r="6" fill="#fff" stroke="{INK_SOFT}" stroke-width="1.2"/><text x="149" y="1" font-family="Source Sans 3,sans-serif" font-size="13" fill="{INK_SOFT}">Hydrogène (δ⁺)</text><text x="275" y="1" font-family="Source Sans 3,sans-serif" font-size="13" fill="{INK_SOFT}">· Molécule d'eau H₂O</text></g>
  <text x="665" y="438" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="600" fill="{INK}">Les ions deviennent invisibles à l'œil nu et absorbables par les racines.</text>
</svg>"""
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{SLATE};">
        <span class="tile-z">chim.</span>
        <span class="tile-sym" style="color:{SLATE};font-size:21px;">H₂O</span>
        <span class="tile-mass">solution</span>
      </div>
      <div class="title-wrap">
        <h1>Dissolution (se dissoudre)</h1>
        <p>Dispersion d'un solide en ions ou molécules invisibles dans un liquide</p>
      </div>
    </div>
    <span class="badge" style="color:{SLATE};">Chimie de l'eau du sol</span>
  </header>
  <main class="full-canvas">{svg}</main>
  <footer class="plate-footer">
    <span><strong>À retenir :</strong> un grain ne « disparaît » pas — il se sépare en particules invisibles</span>
    <span>Les racines ne boivent que des minéraux dissous dans l'eau</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_adsorption(fonts_css: str) -> str:
    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 510" width="980" height="510">
  <!-- Water film background -->
  <rect x="20" y="20" width="940" height="460" rx="16" fill="#EEF4F7" stroke="rgba(59,95,122,0.28)"/>
  <text x="50" y="56" font-family="Source Sans 3,sans-serif" font-size="14.5" font-weight="700" fill="{SLATE}">EAU DU SOL (solution nutritive)</text>

  <!-- Clay / Humus solid surface at bottom -->
  <rect x="20" y="338" width="940" height="142" rx="14" fill="#C9A882" stroke="{INK}" stroke-width="2.2"/>
  <rect x="20" y="328" width="940" height="20" fill="#8C6D4E" opacity="0.35"/>
  <text x="490" y="425" text-anchor="middle" font-family="Newsreader,serif" font-size="28" font-weight="700" fill="{INK}">Surface d'argile ou d'humus (chargée négativement)</text>
  <text x="490" y="454" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="15" fill="{INK_SOFT}">Adsorption ≠ absorption : les ions restent collés en SURFACE, prêts à être échangés avec les racines</text>

  <!-- Minus signs along surface -->
  {"".join(f'<circle cx="{x}" cy="356" r="14" fill="#FFFDF8" stroke="{TERRA}" stroke-width="2"/><text x="{x}" y="362" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="18" font-weight="700" fill="{TERRA}">−</text>' for x in [120, 260, 400, 540, 680, 820])}

  <!-- Adsorbed cations -->
  {"".join(
    f'<g transform="translate({x},268)">'
    f'<line x1="0" y1="36" x2="0" y2="74" stroke="{GREEN}" stroke-width="2.8" stroke-dasharray="4 3"/>'
    f'<circle cx="0" cy="0" r="36" fill="#D5E4D6" stroke="{GREEN}" stroke-width="2.8"/>'
    f'<text x="0" y="8" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="700" fill="{INK}">{lbl}</text>'
    f'</g>'
    for x, lbl in [(120,"K⁺"), (260,"Ca²⁺"), (400,"NH₄⁺"), (540,"Mg²⁺")]
  )}
  <text x="330" y="206" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{GREEN}">✓ Cations fixés en surface (adsorbés)</text>

  <!-- Repelled anions -->
  {"".join(
    f'<g transform="translate({x},155)">'
    f'<circle cx="0" cy="0" r="34" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.6"/>'
    f'<text x="0" y="8" text-anchor="middle" font-family="Newsreader,serif" font-size="22" font-weight="700" fill="{INK}">{lbl}</text>'
    f'<path d="M0,42 L0,86" stroke="{TERRA}" stroke-width="2.8" stroke-linecap="round"/>'
    f'<path d="M-9,52 L0,39 L9,52" fill="none" stroke="{TERRA}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'
    f'</g>'
    for x, lbl in [(680,"NO₃⁻"), (820,"Cl⁻")]
  )}
  <text x="750" y="96" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{TERRA}">✗ Anions repoussés (− / −)</text>
</svg>"""
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{GREEN};">
        <span class="tile-z">sol</span>
        <span class="tile-sym" style="color:{GREEN};font-size:21px;">CAH</span>
        <span class="tile-mass">surface</span>
      </div>
      <div class="title-wrap">
        <h1>Adsorption</h1>
        <p>Fixation d'ions ou de molécules à la surface d'un solide sans pénétrer à l'intérieur</p>
      </div>
    </div>
    <span class="badge" style="color:{GREEN};">Chimie du sol</span>
  </header>
  <main class="full-canvas">{svg}</main>
  <footer class="plate-footer">
    <span><strong>Comme un aimant :</strong> le CAH garde K⁺, Ca²⁺, Mg²⁺ et NH₄⁺ disponibles</span>
    <span>Évite aussi la perte d'éléments par les pluies d'automne</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_polysaccharide(fonts_css: str) -> str:
    def hex_ring(cx: float, cy: float, r: float = 44) -> str:
        pts = [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in [0, 60, 120, 180, 240, 300]]
        # Oxygen at top-right corner
        pstr = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        return (
            f'<polygon points="{pstr}" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="3"/>'
            f'<circle cx="{pts[5][0]:.1f}" cy="{pts[5][1]:.1f}" r="11" fill="#F2DDD7" stroke="{TERRA}" stroke-width="1.8"/>'
            f'<text x="{pts[5][0]:.1f}" y="{pts[5][1]+4:.1f}" text-anchor="middle" font-family="Newsreader,serif" font-size="13" font-weight="700" fill="{TERRA}">O</text>'
            f'<text x="{cx:.1f}" y="{cy+5:.1f}" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="12.5" font-weight="700" fill="{INK}">Glucose</text>'
        )

    xs = [125, 290, 455, 620, 785]
    rings = []
    for i, x in enumerate(xs):
        rings.append(hex_ring(x, 220, 46))
        if i < len(xs) - 1:
            mx = (x + xs[i + 1]) / 2
            rings.append(f'<line x1="{x+46}" y1="220" x2="{mx-14}" y2="236" stroke="{INK}" stroke-width="3"/>')
            rings.append(f'<line x1="{mx+14}" y1="236" x2="{xs[i+1]-46}" y2="220" stroke="{INK}" stroke-width="3"/>')
            rings.append(f'<circle cx="{mx}" cy="240" r="14" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2"/>')
            rings.append(f'<text x="{mx}" y="245" text-anchor="middle" font-family="Newsreader,serif" font-size="15" font-weight="700" fill="{TERRA}">O</text>')

    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 480" width="980" height="480">
  <rect x="20" y="24" width="940" height="430" rx="16" fill="#FFFDF8" stroke="rgba(45,36,28,0.18)"/>
  <text x="490" y="72" text-anchor="middle" font-family="Newsreader,serif" font-size="24" font-weight="600" fill="{INK}">Longue chaîne de sucres simples reliés entre eux (« poly » = plusieurs)</text>
  <text x="490" y="98" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="14.5" fill="{INK_SOFT}">Liaison glycosidique via un atome d'oxygène — répétée des centaines ou milliers de fois</text>

  <!-- Left/Right chain continuation dots -->
  <text x="48" y="227" font-family="Newsreader,serif" font-size="28" fill="{INK_SOFT}">…</text>
  <line x1="65" y1="220" x2="79" y2="220" stroke="{INK}" stroke-width="3"/>
  {"".join(rings)}
  <line x1="831" y1="220" x2="862" y2="220" stroke="{INK}" stroke-width="3"/>
  <text x="875" y="227" font-family="Newsreader,serif" font-size="28" fill="{INK_SOFT}">…</text>
  <text x="920" y="227" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13" font-weight="700" fill="{OCHRE}">× n</text>

  <!-- Three garden examples -->
  <g transform="translate(55,320)">
    <rect x="0" y="0" width="275" height="106" rx="10" fill="#E3EDE2" stroke="{GREEN}" stroke-width="1.6"/>
    <text x="137" y="34" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{GREEN}">Cellulose</text>
    <text x="137" y="60" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">Charpente des parois végétales,</text>
    <text x="137" y="80" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">paille, feuilles mortes, coton.</text>
  </g>
  <g transform="translate(352,320)">
    <rect x="0" y="0" width="275" height="106" rx="10" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="1.6"/>
    <text x="137" y="34" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{OCHRE}">Amidon</text>
    <text x="137" y="60" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">Réserve d'énergie stockée dans</text>
    <text x="137" y="80" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">la pomme de terre et les graines.</text>
  </g>
  <g transform="translate(650,320)">
    <rect x="0" y="0" width="275" height="106" rx="10" fill="#DCE5EC" stroke="{SLATE}" stroke-width="1.6"/>
    <text x="137" y="34" text-anchor="middle" font-family="Newsreader,serif" font-size="19" font-weight="700" fill="{SLATE}">Colles microbiennes</text>
    <text x="137" y="60" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">Mucilages qui soudent les</text>
    <text x="137" y="80" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.8" fill="{INK}">grains du sol en agrégats.</text>
  </g>
</svg>"""
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{OCHRE};">
        <span class="tile-z">mol.</span>
        <span class="tile-sym" style="color:{OCHRE};font-size:12.5px;margin-top:8px;">(C₆H₁₀O₅)ₙ</span>
        <span class="tile-mass">polymère</span>
      </div>
      <div class="title-wrap">
        <h1>Polysaccharide</h1>
        <p>Grande molécule constituée d'un long enchaînement de sucres simples</p>
      </div>
    </div>
    <span class="badge" style="color:{OCHRE};">Biochimie du sol</span>
  </header>
  <main class="full-canvas">{svg}</main>
  <footer class="plate-footer">
    <span><strong>Au jardin :</strong> charpente des plantes, réserves alimentaires et ciment des grumeaux de terre</span>
    <span>Décomposé lentement par les bactéries et champignons du sol</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_metalloide(fonts_css: str) -> str:
    b_uri = normalize_paper_to_white(BASE_DIR / "bore" / "base.webp")
    as_uri = normalize_paper_to_white(BASE_DIR / "arsenic" / "base.webp")

    # Staircase periodic excerpt: groups 13-16, periods 2-5
    cells = [
        (0, 0, "5", "B", "Bore", "met"), (1, 0, "6", "C", "Carbone", "non"), (2, 0, "7", "N", "Azote", "non"), (3, 0, "8", "O", "Oxygène", "non"),
        (0, 1, "13", "Al", "Alum.", "mtl"), (1, 1, "14", "Si", "Silicium", "met"), (2, 1, "15", "P", "Phosph.", "non"), (3, 1, "16", "S", "Soufre", "non"),
        (0, 2, "31", "Ga", "Gallium", "mtl"), (1, 2, "32", "Ge", "German.", "met"), (2, 2, "33", "As", "Arsenic", "met-tox"), (3, 2, "34", "Se", "Sélénium", "non"),
        (0, 3, "49", "In", "Indium", "mtl"), (1, 3, "50", "Sn", "Étain", "mtl"), (2, 3, "51", "Sb", "Antim.", "met"), (3, 3, "52", "Te", "Tellure", "met"),
    ]
    colors = {
        "mtl": ("#DCE5EC", SLATE),
        "met": ("#FAF2DE", OCHRE),
        "met-tox": ("#F2DDD7", TERRA),
        "non": ("#E3EDE2", GREEN),
    }
    cw, ch = 104, 82
    grid_parts = []
    for c, r, z, sym, name, kind in cells:
        bg, fg = colors[kind]
        x, y = 26 + c * (cw + 8), 52 + r * (ch + 8)
        bw = 2.8 if kind in ("met", "met-tox") else 1.4
        grid_parts.append(
            f'<rect x="{x}" y="{y}" width="{cw}" height="{ch}" rx="7" fill="{bg}" stroke="{fg}" stroke-width="{bw}"/>'
            f'<text x="{x+9}" y="{y+18}" font-family="Source Sans 3,sans-serif" font-size="11.5" font-weight="700" fill="{INK_SOFT}">{z}</text>'
            f'<text x="{x+cw/2}" y="{y+49}" text-anchor="middle" font-family="Newsreader,serif" font-size="27" font-weight="700" fill="{fg}">{sym}</text>'
            f'<text x="{x+cw/2}" y="{y+69}" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="11.5" fill="{INK}">{name}</text>'
        )

    svg = f"""
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 490 460" width="490" height="460">
  <text x="245" y="28" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-size="13.5" font-weight="700" fill="{INK_SOFT}">Frontière du tableau périodique (colonnes 13 à 16)</text>
  {"".join(grid_parts)}
  <g transform="translate(26,432)">
    <rect x="0" y="-12" width="16" height="16" rx="3" fill="#DCE5EC" stroke="{SLATE}" stroke-width="1.4"/>
    <text x="22" y="1" font-family="Source Sans 3,sans-serif" font-size="12.5" fill="{INK}">Métaux</text>
    <rect x="108" y="-12" width="16" height="16" rx="3" fill="#FAF2DE" stroke="{OCHRE}" stroke-width="2.2"/>
    <text x="130" y="1" font-family="Source Sans 3,sans-serif" font-size="12.5" font-weight="700" fill="{INK}">Métalloïdes</text>
    <rect x="242" y="-12" width="16" height="16" rx="3" fill="#E3EDE2" stroke="{GREEN}" stroke-width="1.4"/>
    <text x="264" y="1" font-family="Source Sans 3,sans-serif" font-size="12.5" fill="{INK}">Non-métaux</text>
    <rect x="368" y="-12" width="16" height="16" rx="3" fill="#F2DDD7" stroke="{TERRA}" stroke-width="2.2"/>
    <text x="390" y="1" font-family="Source Sans 3,sans-serif" font-size="12.5" fill="{TERRA}">Toxique</text>
  </g>
</svg>"""
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{OCHRE};">
        <span class="tile-z">fam.</span>
        <span class="tile-sym" style="color:{OCHRE};font-size:21px;">B · As</span>
        <span class="tile-mass">hybride</span>
      </div>
      <div class="title-wrap">
        <h1>Métalloïde</h1>
        <p>Élément aux propriétés intermédiaires entre métal et non-métal</p>
      </div>
    </div>
    <span class="badge" style="color:{OCHRE};">Tableau périodique</span>
  </header>
  <main class="split">
    <section class="col">
      <div class="col-label">Position en « escalier »</div>
      <div class="visual-box">{svg}</div>
    </section>
    <div class="divider"></div>
    <section class="col">
      <div class="col-label">Deux exemples au potager</div>
      <div style="display:grid;grid-template-rows:1fr 1fr;gap:14px;width:100%;flex:1;min-height:0;padding-top:6px;">
        <div style="display:flex;align-items:center;gap:14px;background:#FFFDF8;border:1.5px solid {GREEN};border-radius:10px;padding:10px 14px;">
          <img src="{b_uri}" style="width:140px;height:140px;object-fit:contain;mix-blend-mode:multiply;" alt="Bore pur">
          <div>
            <div style="font-family:Newsreader,serif;font-size:20px;font-weight:700;color:{GREEN};">Bore (B) · Z = 5</div>
            <div style="font-size:13.8px;color:{INK_SOFT};margin-top:4px;line-height:1.35;">Oligo-élément <b>indispensable</b> en traces pour la floraison et la nouaison.</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:14px;background:#FFFDF8;border:1.5px solid {TERRA};border-radius:10px;padding:10px 14px;">
          <img src="{as_uri}" style="width:140px;height:140px;object-fit:contain;mix-blend-mode:multiply;" alt="Arsenic pur">
          <div>
            <div style="font-family:Newsreader,serif;font-size:20px;font-weight:700;color:{TERRA};">Arsenic (As) · Z = 33</div>
            <div style="font-size:13.8px;color:{INK_SOFT};margin-top:4px;line-height:1.35;">Métalloïde <b>toxique</b> à surveiller dans les sols pollués ou anciens sites industriels.</div>
          </div>
        </div>
      </div>
    </section>
  </main>
  <footer class="plate-footer">
    <span><strong>Éclat métallique mais cassant :</strong> ni vrai métal, ni vrai non-métal</span>
    <span>Le silicium (Si) constitue la base du sable et des argiles</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_nutriments_mineraux(fonts_css: str) -> str:
    def mini_tile(z: str, sym: str, name: str, ion: str, color: str, bg: str) -> str:
        return f"""
<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:136px;height:112px;border:2px solid {color};border-radius:8px;background:{bg};padding:6px;position:relative;">
  <span style="position:absolute;top:5px;left:8px;font-size:11px;font-weight:700;color:{INK_SOFT};">{z}</span>
  <span style="font-family:Newsreader,serif;font-size:32px;font-weight:700;color:{color};line-height:1;">{sym}</span>
  <span style="font-size:13px;font-weight:700;color:{INK};margin-top:3px;">{name}</span>
  <span style="font-size:11px;color:{INK_SOFT};">{ion}</span>
</div>"""

    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{GREEN};">
        <span class="tile-z">sol</span>
        <span class="tile-sym" style="color:{GREEN};font-size:21px;">NPK</span>
        <span class="tile-mass">+10</span>
      </div>
      <div class="title-wrap">
        <h1>Nutriments minéraux</h1>
        <p>Éléments puisés par les racines sous forme d'ions dissous dans l'eau du sol</p>
      </div>
    </div>
    <span class="badge" style="color:{GREEN};">3 familles de besoins</span>
  </header>
  <main style="flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
    <section style="background:#FFFDF8;border:1.5px solid rgba(61,107,68,0.35);border-radius:12px;padding:14px 22px;display:flex;align-items:center;justify-content:space-between;gap:22px;">
      <div style="width:270px;">
        <div style="font-family:Newsreader,serif;font-size:22px;font-weight:700;color:{GREEN};">1. Macro-éléments primaires</div>
        <div style="font-size:13.8px;color:{INK_SOFT};margin-top:4px;line-height:1.35;">Besoins importants · <b>kg / 100 m²</b><br>Feuilles, racines, énergie, fruits.</div>
      </div>
      <div style="display:flex;gap:16px;flex:1;justify-content:center;">
        {mini_tile("7","N","Azote","NH₄⁺ / NO₃⁻",GREEN,"#E3EDE2")}
        {mini_tile("15","P","Phosphore","H₂PO₄⁻",TERRA,"#F2DDD7")}
        {mini_tile("19","K","Potassium","K⁺",OCHRE,"#FAF2DE")}
      </div>
    </section>

    <section style="background:#FFFDF8;border:1.5px solid rgba(59,95,122,0.35);border-radius:12px;padding:14px 22px;display:flex;align-items:center;justify-content:space-between;gap:22px;">
      <div style="width:270px;">
        <div style="font-family:Newsreader,serif;font-size:22px;font-weight:700;color:{SLATE};">2. Méso-éléments (secondaires)</div>
        <div style="font-size:13.8px;color:{INK_SOFT};margin-top:4px;line-height:1.35;">Besoins modérés · Parois, chlorophylle, arômes et structure du sol.</div>
      </div>
      <div style="display:flex;gap:16px;flex:1;justify-content:center;">
        {mini_tile("20","Ca","Calcium","Ca²⁺",SLATE,"#DCE5EC")}
        {mini_tile("12","Mg","Magnésium","Mg²⁺",GREEN,"#E3EDE2")}
        {mini_tile("16","S","Soufre","SO₄²⁻",OCHRE,"#FAF2DE")}
      </div>
    </section>

    <section style="background:#FFFDF8;border:1.5px solid rgba(182,122,34,0.35);border-radius:12px;padding:14px 22px;display:flex;align-items:center;justify-content:space-between;gap:22px;">
      <div style="width:270px;">
        <div style="font-family:Newsreader,serif;font-size:22px;font-weight:700;color:{OCHRE};">3. Oligo-éléments (traces)</div>
        <div style="font-size:13.8px;color:{INK_SOFT};margin-top:4px;line-height:1.35;">Besoins infimes · Clés d'activation des enzymes (g / 100 m²).</div>
      </div>
      <div style="display:flex;gap:12px;flex:1;justify-content:center;">
        {mini_tile("26","Fe","Fer","Fe²⁺/³⁺",TERRA,"#F8F1E9")}
        {mini_tile("5","B","Bore","H₃BO₃",OCHRE,"#F8F1E9")}
        {mini_tile("30","Zn","Zinc","Zn²⁺",SLATE,"#F8F1E9")}
        {mini_tile("25","Mn","Manganèse","Mn²⁺",OCHRE,"#F8F1E9")}
        {mini_tile("29","Cu","Cuivre","Cu²⁺",TERRA,"#F8F1E9")}
      </div>
    </section>
  </main>
  <footer class="plate-footer">
    <span><strong>Non minéraux (air &amp; eau) :</strong> Carbone (C), Hydrogène (H), Oxygène (O) via CO₂ et H₂O</span>
    <span>Un sol vivant équilibré fournit naturellement l'ensemble</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def render_oligo_elements(fonts_css: str) -> str:
    specs = [
        ("fer", "26", "Fe", "Fer", "Chlorophylle", TERRA),
        ("bore", "5", "B", "Bore", "Floraison · bourgeons", OCHRE),
        ("zinc", "30", "Zn", "Zinc", "Enzymes · auxine", SLATE),
        ("manganese", "25", "Mn", "Manganèse", "Photosynthèse", GREEN),
        ("cuivre", "29", "Cu", "Cuivre", "Lignine · défenses", TERRA),
    ]
    cards = []
    for slug, z, sym, name, role, color in specs:
        uri = normalize_paper_to_white(BASE_DIR / slug / "base.webp")
        cards.append(f"""
<div style="display:flex;flex-direction:column;align-items:center;background:#FFFDF8;border:1.6px solid {color};border-radius:10px;padding:12px 10px;">
  <div style="width:100%;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
    <span style="font-size:12px;font-weight:700;color:{INK_SOFT};">Z = {z}</span>
    <span style="font-family:Newsreader,serif;font-size:26px;font-weight:700;color:{color};">{sym}</span>
  </div>
  <img src="{uri}" style="width:155px;height:155px;object-fit:contain;mix-blend-mode:multiply;" alt="{name} pur">
  <div style="font-family:Newsreader,serif;font-size:18px;font-weight:700;color:{INK};margin-top:4px;">{name}</div>
  <div style="font-size:12.5px;color:{INK_SOFT};text-align:center;margin-top:2px;">{role}</div>
</div>""")
    body = f"""
<div class="plate">
  <div class="plate-border"></div>
  <header class="plate-header">
    <div class="header-left">
      <div class="tile" style="border-color:{OCHRE};">
        <span class="tile-z">traces</span>
        <span class="tile-sym" style="color:{OCHRE};font-size:19px;">Fe·B·Zn</span>
        <span class="tile-mass">Mn · Cu</span>
      </div>
      <div class="title-wrap">
        <h1>Oligo-éléments (formes pures)</h1>
        <p>Minéraux indispensables en quantités infimes agissant comme clés d'enzymes</p>
      </div>
    </div>
    <span class="badge" style="color:{OCHRE};">Traces essentielles</span>
  </header>
  <main style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;">
    <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:14px;">
      {"".join(cards)}
    </div>
    <div style="background:#F4EFE3;border-left:4px solid {OCHRE};padding:12px 18px;border-radius:4px;font-size:14.5px;line-height:1.45;color:{INK};">
      <strong>Principe de précaution :</strong> ces cinq éléments sont nécessaires en quelques grammes pour 100 m². Un excès (surtout cuivre ou bore) devient toxique pour les racines et la vie du sol ; un <strong>compost varié</strong> et un pH proche de 6,5 suffisent presque toujours.
    </div>
  </main>
  <footer class="plate-footer">
    <span><strong>Attention au pH :</strong> en sol très calcaire (&gt; 7,5), Fe, Mn, Zn et B deviennent moins assimilables</span>
    <span>Les champignons mycorhiziens facilitent leur prélèvement</span>
  </footer>
</div>"""
    return base_page_html(fonts_css, body)


def pad_metaux_lourds() -> None:
    """Pad square heavy-metals watercolor cleanly to 1100x825 on matching cream paper."""
    src = OUT_DIR / "glossaire-metaux-lourds.webp"
    if not src.exists():
        return
    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.size == (WIDTH, HEIGHT):
            return
        # Sample corner color for seamless background padding
        px = im.load()
        w, h = im.size
        corners = [px[4, 4], px[w - 5, 4], px[4, h - 5], px[w - 5, h - 5]]
        bg = tuple(int(round(sum(c[i] for c in corners) / 4)) for i in range(3))
        canvas = Image.new("RGB", (WIDTH, HEIGHT), bg)
        new_h = HEIGHT - 20
        new_w = round(im.width * (new_h / im.height))
        resized = im.resize((new_w, new_h), Image.Resampling.LANCZOS)
        canvas.paste(resized, ((WIDTH - new_w) // 2, (HEIGHT - new_h) // 2))
        canvas.save(src, "WEBP", quality=84, method=6)
        print(f"  OK padded {src} ({WIDTH}x{HEIGHT}, {src.stat().st_size/1024:.1f} KB)")


def render_html_to_webp(page, html: str, out_path: Path) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".html", encoding="utf-8", delete=False) as tmp:
        tmp.write(html)
        tmp_path = Path(tmp.name)
    try:
        page.goto(f"file://{tmp_path}", wait_until="networkidle")
        page.wait_for_timeout(120)
        png_bytes = page.screenshot()
    finally:
        tmp_path.unlink(missing_ok=True)
    with Image.open(io.BytesIO(png_bytes)) as im:
        im = im.convert("RGB").resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
        im.save(out_path, "WEBP", quality=84, method=6)
    kb = os.path.getsize(out_path) / 1024
    print(f"  OK {out_path.name} ({WIDTH}x{HEIGHT}, {kb:.1f} KB)")


def main() -> None:
    fonts_css = build_fonts_css()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    pad_metaux_lourds()

    jobs: list[tuple[str, str]] = []
    for el in ELEMENTS:
        jobs.append((f"glossaire-{el['slug']}.webp", render_element_plate(el, fonts_css)))

    jobs.extend([
        ("glossaire-chlorure.webp", render_chlorure(fonts_css)),
        ("glossaire-eau.webp", render_eau(fonts_css)),
        ("glossaire-carbonate-calcium.webp", render_carbonate_calcium(fonts_css)),
        ("glossaire-ammonium.webp", render_ammonium(fonts_css)),
        ("glossaire-nitrates.webp", render_nitrates(fonts_css)),
        ("glossaire-phosphate.webp", render_phosphate(fonts_css)),
        ("glossaire-sulfate.webp", render_sulfate(fonts_css)),
        ("glossaire-dissolution.webp", render_dissolution(fonts_css)),
        ("glossaire-adsorption.webp", render_adsorption(fonts_css)),
        ("glossaire-polysaccharide.webp", render_polysaccharide(fonts_css)),
        ("glossaire-metalloide.webp", render_metalloide(fonts_css)),
        ("glossaire-nutriments-mineraux.webp", render_nutriments_mineraux(fonts_css)),
        ("glossaire-oligo-elements.webp", render_oligo_elements(fonts_css)),
    ])

    chrome_path = "/usr/bin/google-chrome"
    with sync_playwright() as p:
        launch_kwargs = {"executable_path": chrome_path} if Path(chrome_path).exists() else {}
        browser = p.chromium.launch(**launch_kwargs)
        try:
            page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=2)
            try:
                for fname, html in jobs:
                    render_html_to_webp(page, html, OUT_DIR / fname)
            finally:
                page.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
