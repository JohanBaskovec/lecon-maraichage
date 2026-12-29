#!/usr/bin/env python3
"""
Render hybrid Deyrolle didactic plates (silent watercolor base + editable HTML/SVG overlay)
from `assets/schemas/<id>/plate.html` into `static/img/schema-<id>.webp`.

Usage:
  python3 scripts/render_schema_plate.py --all
  python3 scripts/render_schema_plate.py bioessai-fumier-securite paturage-tournant-dynamique

Placeholders automatically expanded inside `plate.html`:
  {{FONTS_CSS}}        -> @font-face declarations for local Newsreader & Source Sans 3 woff2 fonts
  {{IMG:<filename>}}   -> data URI of <filename> inside assets/schemas/<id>/ with paper corners
                          normalized to pure white for seamless `mix-blend-mode: multiply` on #FAF7F0
  {{RAW:<filename>}}   -> unmodified data URI of <filename> inside assets/schemas/<id>/

Optional canvas size attributes on <body> (size compactly around the artwork with minimal
margins on all 4 edges — never leave dead borders that shrink mobile readability):
  <body data-width="1100" data-height="720">   (default fallback: 1344x756)
"""

from __future__ import annotations

import argparse
import base64
import io
import os
import re
import sys
import tempfile
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parent.parent
SCHEMAS_DIR = REPO / "assets" / "schemas"
OUT_DIR = REPO / "static" / "img"
FONTS_DIR = REPO / "static" / "fonts"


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
    """Stretch paper background corners to pure white (255,255,255) so multiply blending leaves zero seam."""
    with Image.open(img_path) as im:
        im = im.convert("RGB")
        px = im.load()
        w, h = im.size
        pad_x = min(10, max(0, w // 20))
        pad_y = min(10, max(0, h // 20))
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


def raw_image_data_uri(img_path: Path) -> str:
    with Image.open(img_path) as im:
        buf = io.BytesIO()
        im.convert("RGBA").save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def expand_template(schema_dir: Path, fonts_css: str) -> tuple[str, int, int]:
    html = (schema_dir / "plate.html").read_text(encoding="utf-8")
    html = html.replace("{{FONTS_CSS}}", fonts_css)

    def repl_img(match: re.Match[str]) -> str:
        name = match.group(1).strip()
        return normalize_paper_to_white(schema_dir / name)

    def repl_raw(match: re.Match[str]) -> str:
        name = match.group(1).strip()
        return raw_image_data_uri(schema_dir / name)

    html = re.sub(r"\{\{IMG:([^}]+)\}\}", repl_img, html)
    html = re.sub(r"\{\{RAW:([^}]+)\}\}", repl_raw, html)

    w_match = re.search(r'<body[^>]*\bdata-width="(\d+)"', html)
    h_match = re.search(r'<body[^>]*\bdata-height="(\d+)"', html)
    width = int(w_match.group(1)) if w_match else 1344
    height = int(h_match.group(1)) if h_match else 756
    return html, width, height


def render_ids(schema_ids: list[str]) -> None:
    if not schema_ids:
        print("No schema IDs to render.", file=sys.stderr)
        sys.exit(1)

    fonts_css = build_fonts_css()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for sid in schema_ids:
                schema_dir = SCHEMAS_DIR / sid
                if not (schema_dir / "plate.html").is_file():
                    raise FileNotFoundError(f"Missing {schema_dir / 'plate.html'}")
                html, width, height = expand_template(schema_dir, fonts_css)
                page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=2)
                try:
                    with tempfile.NamedTemporaryFile("w", suffix=".html", encoding="utf-8", delete=False) as tmp:
                        tmp.write(html)
                        tmp_path = Path(tmp.name)
                    try:
                        page.goto(f"file://{tmp_path}", wait_until="networkidle")
                        page.wait_for_timeout(200)
                        png_bytes = page.screenshot()
                    finally:
                        tmp_path.unlink(missing_ok=True)
                finally:
                    page.close()

                out_webp = OUT_DIR / f"schema-{sid}.webp"
                with Image.open(io.BytesIO(png_bytes)) as im:
                    im = im.convert("RGB").resize((width, height), Image.Resampling.LANCZOS)
                    im.save(out_webp, "WEBP", quality=84, method=6)
                kb = os.path.getsize(out_webp) / 1024
                print(f"OK static/img/schema-{sid}.webp ({width}x{height}, {kb:.1f} KB)")
        finally:
            browser.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Render hybrid watercolor + SVG didactic schema plates to WebP.")
    parser.add_argument("ids", nargs="*", help="Schema IDs under assets/schemas/<id>/")
    parser.add_argument("--all", action="store_true", help="Render every schema under assets/schemas/")
    args = parser.parse_args()

    if args.all:
        ids = sorted(d.name for d in SCHEMAS_DIR.iterdir() if d.is_dir() and (d / "plate.html").is_file())
    else:
        ids = args.ids
    render_ids(ids)


if __name__ == "__main__":
    main()
