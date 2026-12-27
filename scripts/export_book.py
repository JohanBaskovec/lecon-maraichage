#!/usr/bin/env python3
"""
Générateur de livre statique (PDF A4 & EPUB 3) pour « L'Atelier du Sol Vivant ».

Lit dynamiquement toutes les sources du dépôt :
- content/course.toml + content/chapters/*.md + *.quiz.toml
- src/diagrams.rs (planches didactiques annotées)
- content/crops.toml, content/fruits.toml, content/animals.toml
- content/glossary.toml, content/diagnostics.toml, content/sheets.toml, content/calendar.toml
- templates/premiers_gestes.html, templates/bases_sciences.html, templates/ressources.html
  (avec résolution automatique des *_img_url depuis src/routes/pages.rs)
- static/img/* et static/fonts/*

Tout ajout de chapitre, fiche, entrée de glossaire, quiz ou annexe est pris en
compte automatiquement lors de la prochaine exécution.

Fonctionnalités EPUB avancées :
1. Infobulles de glossaire natives EPUB 3 (epub:type="noteref" + <aside epub:type="footnote">)
2. Corrigés de quiz anti-spoiler déportés dans corriges.xhtml avec liens aller-retour
3. Découpage optionnel en coffret de 3 tomes (--split-volumes) avec métadonnées de série
4. Mode liseuse noir & blanc (--eink) : aquarelles en niveaux de gris contrastés + CSS monochrome
5. Adaptation automatique des tableaux larges (≥ 4 colonnes) en cartes empilées sur écran 6"

Usage :
    python3 scripts/export_book.py                         # PDF A4 + EPUB 3 intégral dans dist/
    python3 scripts/export_book.py --format epub           # EPUB 3 uniquement
    python3 scripts/export_book.py --format epub --eink    # EPUB noir & blanc optimisé liseuse e-ink
    python3 scripts/export_book.py --format epub --split-volumes  # Coffret 3 tomes EPUB
    python3 scripts/export_book.py --format pdf            # PDF A4 uniquement
    python3 scripts/export_book.py --no-images             # Version texte seul
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import html
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import time
import tomllib
import uuid
import xml.etree.ElementTree as ET
import zipfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps
except ImportError:
    Image = None  # type: ignore

SITE_ORIGIN = "https://maraichage.johanbaskovec.fr"
BOOK_AUTHOR = "L'Atelier du Sol Vivant"
BOOK_LANG = "fr"
MONTH_NAMES = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"]

# Phrases introductives typiques annonçant un widget interactif supprimé en version statique
WIDGET_INTRO_RE = re.compile(
    r"(atelier|simulateur|calculateur|jeu\b|ci-dessous|testez|essayez|composez|comparez|"
    r"calculez|prenez les commandes|mettez vos connaissances|manipulez|explorez|expérimentez|"
    r"entra[îi]nez-vous|vérifiez|configurez|pilotez|placez|classez|organisez|diagnostiquez)",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Modèles de données & options
# ---------------------------------------------------------------------------

@dataclass
class DiagramPlate:
    id: str
    file: str
    title: str
    caption: str
    alt: str


@dataclass
class BookSection:
    """Une section/document autonome (un fichier XHTML dans l'EPUB, un bloc dans le PDF)."""
    filename: str            # ex: "chap-1-1-le-sol-vivant.xhtml"
    anchor_id: str           # ex: "chap-le-sol-vivant"
    title: str               # titre affiché dans la TDM
    html_body: str           # contenu XHTML interne (hors <body>)
    part_label: str = ""     # ex: "Partie I — Le cours principal"
    module_label: str = ""   # ex: "Module 1 — Comprendre le sol vivant"
    toc_level: int = 1       # 1 = partie/annexe, 2 = module, 3 = chapitre
    volume_num: int = 1      # 1 = Cours, 2 = Répertoires & Diagnostic, 3 = Guides, Fiches & Glossaire


@dataclass
class BuildOptions:
    mode: str                     # "epub" ou "pdf"
    img_prefix: str               # "images/"
    include_images: bool = True
    include_quizzes: bool = True
    detached_answers: bool = True  # True par défaut pour EPUB (anti-spoiler), False par défaut pour PDF
    glossary_popups: bool = True   # True par défaut pour EPUB (noteref/footnote), False pour PDF
    compact_tables: bool = True    # True par défaut pour EPUB (tableaux >= 4 col -> cartes empilées)
    eink: bool = False
    active_files: set[str] | None = None  # None = intégral ; sinon fichiers présents dans le tome courant


@dataclass
class VolumeSpec:
    number: int          # 0 = intégral, 1/2/3 = tome
    slug_suffix: str     # "" ou "-tome-1-cours"
    title: str
    subtitle: str
    series_name: str = ""


# ---------------------------------------------------------------------------
# Chargement dynamique du dépôt
# ---------------------------------------------------------------------------

class RepoContent:
    def __init__(self, root: Path):
        self.root = root
        self.content_dir = root / "content"
        self.static_dir = root / "static"
        self.img_dir = self.static_dir / "img"
        self.fonts_dir = self.static_dir / "fonts"
        self.templates_dir = root / "templates"

        self.course = self._load_toml("course.toml")
        self.crops_data = self._load_toml("crops.toml")
        self.fruits_data = self._load_toml("fruits.toml")
        self.animals_data = self._load_toml("animals.toml")
        self.wild_plants_data = self._load_toml("wild_plants.toml")
        self.glossary_data = self._load_toml("glossary.toml")
        self.diagnostics_data = self._load_toml("diagnostics.toml")
        self.sheets_data = self._load_toml("sheets.toml")
        self.calendar_data = self._load_toml("calendar.toml")
        self.diagrams = self._parse_diagrams_rs()
        self.template_img_vars = self._parse_pages_rs_img_vars()

        self.published_chapter_slugs: set[str] = set()
        self.chapter_slug_to_file: dict[str, str] = {}
        self.chapter_slug_to_anchor: dict[str, str] = {}
        for mod in self.course.get("modules", []):
            for ch in mod.get("chapters", []):
                if ch.get("published", False):
                    slug = ch["slug"]
                    num_safe = re.sub(r"[^a-zA-Z0-9]+", "-", ch["number"]).strip("-").lower()
                    self.published_chapter_slugs.add(slug)
                    self.chapter_slug_to_file[slug] = f"chap-{num_safe}-{slug}.xhtml"
                    self.chapter_slug_to_anchor[slug] = f"chap-{slug}"

        self.valid_crop_slugs = {c["slug"] for c in self.crops_data.get("crops", [])}
        self.valid_fruit_slugs = {f["slug"] for f in self.fruits_data.get("fruits", [])}
        self.valid_animal_slugs = {a["slug"] for a in self.animals_data.get("animals", [])}
        self.valid_wild_plant_slugs = {w["slug"] for w in self.wild_plants_data.get("wild_plants", [])}
        self.valid_glossary_slugs = {g["slug"] for g in self.glossary_data.get("entries", [])}
        self.valid_diag_ids = {c["id"] for c in self.diagnostics_data.get("cases", [])}

    def _load_toml(self, name: str) -> dict:
        with open(self.content_dir / name, "rb") as f:
            return tomllib.load(f)

    def _parse_diagrams_rs(self) -> dict[str, DiagramPlate]:
        path = self.root / "src" / "diagrams.rs"
        if not path.exists():
            return {}
        text = path.read_text(encoding="utf-8")
        out: dict[str, DiagramPlate] = {}
        for m in re.finditer(r"DiagramPlate\s*\{([^}]+)\}", text, re.S):
            blk = m.group(1)
            fields = {}
            for key in ("id", "file", "title", "caption", "alt"):
                km = re.search(rf'{key}:\s*"((?:\\.|[^"\\])*)"', blk)
                if km:
                    fields[key] = km.group(1).replace('\\"', '"').replace("\\n", "\n")
                else:
                    fields[key] = ""
            if fields["id"] and fields["file"]:
                out[fields["id"]] = DiagramPlate(**fields)
        return out

    def _parse_pages_rs_img_vars(self) -> dict[str, str]:
        path = self.root / "src" / "routes" / "pages.rs"
        if not path.exists():
            return {}
        text = path.read_text(encoding="utf-8")
        mapping: dict[str, str] = {}
        for m in re.finditer(r'(\w+)\s*:\s*asset_url\("img/([^"]+)"\)', text):
            mapping[m.group(1)] = m.group(2)
        return mapping

    def volume_file_sets(self, include_quizzes: bool, detached_answers: bool) -> dict[int, set[str]]:
        """Renvoie l'ensemble des noms de fichiers XHTML appartenant à chaque tome (1, 2, 3)."""
        vol1: set[str] = set()
        has_any_quiz = False
        for mod in self.course.get("modules", []):
            pubs = [ch for ch in mod.get("chapters", []) if ch.get("published", False)]
            if not pubs:
                continue
            vol1.add(f'module-{mod["number"]:02d}.xhtml')
            for ch in pubs:
                vol1.add(self.chapter_slug_to_file[ch["slug"]])
                if include_quizzes and ch.get("quiz") and (self.content_dir / ch["quiz"]).exists():
                    has_any_quiz = True
        if has_any_quiz and detached_answers:
            vol1.add("corriges.xhtml")

        vol2 = {
            "repertoire-legumes.xhtml",
            "repertoire-fruits.xhtml",
            "repertoire-animaux.xhtml",
            "repertoire-plantes-sauvages.xhtml",
            "annexe-diagnostics.xhtml",
        }
        vol3 = {
            "annexe-premiers-gestes.xhtml",
            "annexe-bases-sciences.xhtml",
            "annexe-calendrier.xhtml",
            "annexe-fiches.xhtml",
            "annexe-ressources.xhtml",
            "glossaire.xhtml",
        }
        return {1: vol1, 2: vol2, 3: vol3}


# ---------------------------------------------------------------------------
# Gestionnaire d'images (WebP -> JPEG couleur ou e-ink N&B + cache)
# ---------------------------------------------------------------------------

class ImageManager:
    """Convertit les WebP en JPEG optimisés (couleur ou niveaux de gris e-ink) avec cache."""

    def __init__(
        self,
        img_dir: Path,
        work_dir: Path,
        max_width: int,
        quality: int,
        include_images: bool = True,
        eink: bool = False,
        cache_dir: Path | None = None,
    ):
        self.img_dir = img_dir
        self.work_dir = work_dir
        self.max_width = max_width
        self.quality = quality
        self.include_images = include_images
        self.eink = eink
        self.cache_dir = cache_dir
        self.used_files: dict[str, str] = {}  # orig_filename -> jpg_basename

    def register(self, filename: str) -> str | None:
        if not self.include_images or not filename:
            return None
        clean = filename.strip().lstrip("/")
        if clean.startswith("img/"):
            clean = clean[4:]
        src = self.img_dir / clean
        if not src.exists():
            print(f"  [avertissement] image introuvable : {src}", file=sys.stderr)
            return None
        if clean not in self.used_files:
            stem = Path(clean).stem
            jpg_name = f"{stem}.jpg"
            if jpg_name in self.used_files.values():
                h = hashlib.sha1(clean.encode()).hexdigest()[:6]
                jpg_name = f"{stem}-{h}.jpg"
            self.used_files[clean] = jpg_name
        return self.used_files[clean]

    def build_all(self) -> dict[str, Path]:
        out_dir = self.work_dir / "images"
        out_dir.mkdir(parents=True, exist_ok=True)
        if not self.used_files:
            return {}
        if Image is None:
            raise RuntimeError(
                "Pillow (PIL) est requis pour convertir les images WebP en JPEG. "
                "Installez-le avec : pip install pillow"
            )
        if self.cache_dir:
            self.cache_dir.mkdir(parents=True, exist_ok=True)

        mode_tag = "eink-L" if self.eink else "rgb"

        def convert_one(item: tuple[str, str]) -> tuple[str, Path]:
            orig_name, jpg_name = item
            src = self.img_dir / orig_name
            dst = out_dir / jpg_name
            st = src.stat()
            cache_key = hashlib.sha1(
                f"{orig_name}:{st.st_size}:{st.st_mtime_ns}:{self.max_width}:{self.quality}:{mode_tag}".encode()
            ).hexdigest()[:16]
            cached = (self.cache_dir / f"{cache_key}.jpg") if self.cache_dir else None

            if cached and cached.exists():
                shutil.copy2(cached, dst)
                return jpg_name, dst

            with Image.open(src) as im:
                if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
                    bg_color = (255, 255, 255) if self.eink else (250, 247, 240)
                    bg = Image.new("RGB", im.size, bg_color)
                    rgba = im.convert("RGBA")
                    bg.paste(rgba, mask=rgba.split()[-1])
                    img_out = bg
                else:
                    img_out = im.convert("RGB")

                if img_out.width > self.max_width:
                    new_h = max(1, round(img_out.height * (self.max_width / img_out.width)))
                    img_out = img_out.resize((self.max_width, new_h), Image.Resampling.LANCZOS)

                if self.eink:
                    # Conversion e-ink : niveaux de gris, blanc de papier blanchi, trait sépia contrasté
                    gray = ImageOps.grayscale(img_out)
                    gray = ImageOps.autocontrast(gray, cutoff=(0.4, 2.0))
                    gray = ImageEnhance.Contrast(gray).enhance(1.16)
                    gray = ImageEnhance.Sharpness(gray).enhance(1.22)
                    gray.save(dst, "JPEG", quality=self.quality, optimize=True, progressive=True)
                else:
                    img_out.save(dst, "JPEG", quality=self.quality, optimize=True, progressive=True)

            if cached:
                shutil.copy2(dst, cached)
            return jpg_name, dst

        result: dict[str, Path] = {}
        workers = min(8, os.cpu_count() or 4)
        with ThreadPoolExecutor(max_workers=workers) as ex:
            for jpg_name, dst in ex.map(convert_one, self.used_files.items()):
                result[jpg_name] = dst
        return result


# ---------------------------------------------------------------------------
# Résolution des liens internes (respecte --split-volumes : 0 lien cassé)
# ---------------------------------------------------------------------------

def resolve_internal_href(href: str, repo: RepoContent, opts: BuildOptions) -> tuple[str | None, bool]:
    """
    Traduit un lien interne du site (/cours/..., /legumes#..., /glossaire#..., etc.)
    en cible valide pour `opts.mode` ('pdf' ou 'epub').
    Si `opts.active_files` est défini (mode --split-volumes), tout lien pointant vers
    un autre tome renvoie None (dégradé proprement en texte simple).
    """
    href = href.strip()
    if not href:
        return None, False
    if href.startswith(("http://", "https://", "mailto:")):
        return href, True
    if href.startswith("#"):
        return href, False

    path_part, _, frag = href.partition("#")
    path_clean = path_part.rstrip("/") or "/"

    # 1. Chapitres du cours
    if path_clean.startswith("/cours/"):
        slug = path_clean[len("/cours/"):]
        if slug in repo.published_chapter_slugs:
            target_file = repo.chapter_slug_to_file[slug]
            if opts.active_files is not None and target_file not in opts.active_files:
                return None, False
            if opts.mode == "pdf":
                return f"#{repo.chapter_slug_to_anchor[slug]}", False
            return target_file, False
        return None, False

    # 2. Répertoires et annexes statiques
    static_map = {
        "/legumes": ("repertoire-legumes.xhtml", "repertoire-legumes"),
        "/fruits": ("repertoire-fruits.xhtml", "repertoire-fruits"),
        "/animaux": ("repertoire-animaux.xhtml", "repertoire-animaux"),
        "/plantes-sauvages": ("repertoire-plantes-sauvages.xhtml", "repertoire-plantes-sauvages"),
        "/glossaire": ("glossaire.xhtml", "glossaire"),
        "/diagnostic": ("annexe-diagnostics.xhtml", "annexe-diagnostics"),
        "/fiches": ("annexe-fiches.xhtml", "annexe-fiches"),
        "/ce-mois": ("annexe-calendrier.xhtml", "annexe-calendrier"),
        "/premiers-gestes": ("annexe-premiers-gestes.xhtml", "annexe-premiers-gestes"),
        "/bases-sciences": ("annexe-bases-sciences.xhtml", "annexe-bases-sciences"),
        "/ressources": ("annexe-ressources.xhtml", "annexe-ressources"),
    }
    if path_clean in static_map:
        epub_file, pdf_anchor = static_map[path_clean]
        if opts.active_files is not None and epub_file not in opts.active_files:
            return None, False
        valid_frag = ""
        if frag:
            if path_clean == "/legumes" and frag.startswith("legume-") and frag[7:] in repo.valid_crop_slugs:
                valid_frag = frag
            elif path_clean == "/fruits" and frag.startswith("fruit-") and frag[6:] in repo.valid_fruit_slugs:
                valid_frag = frag
            elif path_clean == "/animaux" and frag.startswith("animal-") and frag[7:] in repo.valid_animal_slugs:
                valid_frag = frag
            elif path_clean == "/plantes-sauvages" and frag.startswith("sauvage-") and frag[8:] in repo.valid_wild_plant_slugs:
                valid_frag = frag
            elif path_clean == "/glossaire" and frag.startswith("terme-") and frag[6:] in repo.valid_glossary_slugs:
                valid_frag = frag
            elif path_clean == "/diagnostic" and frag.startswith("cas-") and frag[4:] in repo.valid_diag_ids:
                valid_frag = frag
            elif path_clean in ("/premiers-gestes", "/bases-sciences", "/fiches"):
                valid_frag = frag

        if opts.mode == "pdf":
            return f"#{valid_frag or pdf_anchor}", False
        return (f"{epub_file}#{valid_frag}" if valid_frag else epub_file), False

    # 3. Pages purement interactives (/ateliers, /carnet, /defi, /examen, /compte, /)
    return None, False


# ---------------------------------------------------------------------------
# Infobulles de glossaire natives EPUB 3 (epub:type="noteref" / footnote)
# ---------------------------------------------------------------------------

def _is_word_char(c: str) -> bool:
    return c.isalnum() or c in ("-", "/")


def annotate_epub_glossary_popups(
    xhtml: str,
    chapter_slug: str,
    repo: RepoContent,
    opts: BuildOptions,
    max_terms: int = 40,
) -> tuple[str, str]:
    """
    Repère la première occurrence en prose des notions du glossaire dans un chapitre
    (même logique que src/content.rs), la transforme en lien EPUB 3
    `<a epub:type="noteref" role="doc-noteref" href="#fn-...">`, et renvoie
    `(xhtml_annoté, bloc_notes_de_bas_de_chapitre)`.
    """
    if not opts.glossary_popups or opts.mode != "epub":
        return xhtml, ""

    entries = repo.glossary_data.get("entries", [])
    if not entries:
        return xhtml, ""

    # Construire les motifs candidats : priorité aux termes du chapitre, puis plus longs d'abord
    candidates: list[tuple[str, bool, dict]] = []

    def push_pat(pat: str, entry: dict) -> None:
        p = pat.strip()
        if len(p) < 2:
            return
        case_sens = len(p) < 4
        candidates.append((p, case_sens, entry))
        if "'" in p:
            candidates.append((p.replace("'", "\u2019"), case_sens, entry))
            candidates.append((p.replace("'", "&#x27;"), case_sens, entry))

    ordered = sorted(entries, key=lambda g: 0 if g.get("chapter_slug") == chapter_slug else 1)
    for entry in ordered:
        base = entry["term"].split("(")[0].strip()
        push_pat(base, entry)
        for alias in entry.get("aliases", []):
            push_pat(alias, entry)

    candidates.sort(
        key=lambda item: (0 if item[2].get("chapter_slug") == chapter_slug else 1, -len(item[0]))
    )

    skip_tags = {
        "a", "h1", "h2", "h3", "h4", "h5", "h6", "code", "pre",
        "svg", "figure", "figcaption", "button", "script", "noscript", "style",
    }

    annotated_slugs: set[str] = set()
    annotated_entries: list[dict] = []

    def annotate_text_node(text: str) -> str:
        if not text.strip() or len(annotated_slugs) >= max_terms:
            return text
        lower_text = text.lower()
        if len(lower_text) != len(text):
            return text

        for pat, case_sens, entry in candidates:
            if len(annotated_slugs) >= max_terms:
                break
            slug = entry["slug"]
            if slug in annotated_slugs:
                continue
            haystack = text if case_sens else lower_text
            needle = pat if case_sens else pat.lower()
            pos = 0
            while True:
                idx = haystack.find(needle, pos)
                if idx == -1:
                    break
                end = idx + len(needle)
                # Ne jamais couper une entité XML (&amp; etc.)
                amp_before = text.rfind("&", max(0, idx - 10), idx)
                if amp_before != -1 and ";" not in text[amp_before:idx]:
                    pos = idx + 1
                    continue
                # Frontière de mot avant
                if idx > 0 and _is_word_char(text[idx - 1]):
                    pos = idx + 1
                    continue
                # Accepter un pluriel français simple (-s ou -x) si le mot est >= 4 caractères
                match_end = end
                if not case_sens and match_end < len(text) and text[match_end] in ("s", "x", "S", "X"):
                    if match_end + 1 == len(text) or not _is_word_char(text[match_end + 1]):
                        match_end += 1
                if match_end < len(text) and _is_word_char(text[match_end]):
                    pos = idx + 1
                    continue

                # Match valide !
                annotated_slugs.add(slug)
                annotated_entries.append(entry)
                before = text[:idx]
                matched = text[idx:match_end]
                after = text[match_end:]
                link = (
                    f'<a epub:type="noteref" role="doc-noteref" class="gloss-noteref" '
                    f'id="ref-{xml_escape(slug)}" href="#fn-{xml_escape(slug)}">{matched}</a>'
                )
                return annotate_text_node(before) + link + annotate_text_node(after)

        return text

    # Parcourir les segments XML (balises vs nœuds texte)
    out_parts: list[str] = []
    skip_depth = 0
    for token in re.split(r"(<[^>]+>)", xhtml):
        if not token:
            continue
        if token.startswith("<"):
            lower = token.lower()
            is_close = lower.startswith("</")
            self_close = lower.endswith("/>")
            m_tag = re.match(r"</?\s*([a-z0-9:_-]+)", lower)
            tname = m_tag.group(1) if m_tag else ""
            if tname in skip_tags and not self_close:
                if is_close:
                    skip_depth = max(0, skip_depth - 1)
                else:
                    skip_depth += 1
            out_parts.append(token)
        else:
            if skip_depth > 0 or len(annotated_slugs) >= max_terms:
                out_parts.append(token)
            else:
                out_parts.append(annotate_text_node(token))

    if not annotated_entries:
        return "".join(out_parts), ""

    # Construire la section <section epub:type="endnotes"> en bas de chapitre
    has_gloss_in_vol = opts.active_files is None or "glossaire.xhtml" in opts.active_files
    notes_html = [
        '<section class="chapter-footnotes" epub:type="endnotes" role="doc-endnotes">',
        '<h2 class="footnotes-heading">Lexique de ce chapitre</h2>',
    ]
    for entry in annotated_entries:
        slug = entry["slug"]
        gloss_link = (
            f' <a class="fn-gloss-link" href="glossaire.xhtml#terme-{xml_escape(slug)}">Glossaire</a>'
            if has_gloss_in_vol
            else ""
        )
        notes_html.append(
            f'<aside epub:type="footnote" role="doc-footnote" class="gloss-footnote" id="fn-{xml_escape(slug)}">'
            f'<p><strong>{xml_escape(entry["term"])}</strong> — '
            f'{render_inline_md(entry["definition"], repo, opts)}'
            f'{gloss_link} '
            f'<a class="fn-back" href="#ref-{xml_escape(slug)}">↩</a></p>'
            f"</aside>"
        )
    notes_html.append("</section>")
    return "".join(out_parts), "\n".join(notes_html)


# ---------------------------------------------------------------------------
# Rendu des tableaux (adaptatif sur petits écrans EPUB si >= 4 colonnes)
# ---------------------------------------------------------------------------

def render_table_adaptive(
    headers: list[str],
    rows: list[list[str]],
    opts: BuildOptions,
    table_class: str = "",
    cells_already_html: bool = False,
    repo: RepoContent | None = None,
) -> str:
    """
    Rend un tableau :
    - En PDF (ou EPUB avec <= 3 colonnes, ou --keep-tables) : <table> classique.
    - En EPUB avec >= 4 colonnes : cartes empilées (.epub-table-cards) parfaitement lisibles sur 6".
    """
    def fmt(val: str) -> str:
        if cells_already_html:
            return val
        if repo is not None:
            return render_inline_md(val, repo, opts)
        return xml_escape(val)

    if opts.mode == "epub" and opts.compact_tables and len(headers) >= 4:
        cards = ['<div class="epub-table-cards">']
        for row in rows:
            cards.append('<div class="epub-row-card">')
            if row:
                cards.append(f'<p class="epub-row-title">{fmt(row[0])}</p>')
            for ci in range(1, min(len(headers), len(row))):
                val_html = fmt(row[ci])
                if val_html.strip():
                    cards.append(
                        f'<p class="epub-row-field"><strong>{fmt(headers[ci])} :</strong> {val_html}</p>'
                    )
            cards.append("</div>")
        cards.append("</div>")
        return "".join(cards)

    cls_attr = f' class="{table_class}"' if table_class else ""
    th = "".join(f"<th>{fmt(h)}</th>" for h in headers)
    tb_rows = []
    for row in rows:
        tds = []
        for ci, cell in enumerate(row):
            c_html = fmt(cell)
            if ci == 0 and table_class == "sheet-table" and not c_html.startswith("<strong>"):
                tds.append(f"<td><strong>{c_html}</strong></td>")
            else:
                tds.append(f"<td>{c_html}</td>")
        tb_rows.append(f'<tr>{"".join(tds)}</tr>')
    return (
        f'<div class="table-wrap"><table{cls_attr}>'
        f'<thead><tr>{th}</tr></thead>'
        f'<tbody>{"".join(tb_rows)}</tbody>'
        f"</table></div>"
    )


# ---------------------------------------------------------------------------
# Convertisseur Markdown -> XHTML strict (fidèle à src/content.rs)
# ---------------------------------------------------------------------------

def xml_escape(text: str) -> str:
    return html.escape(text, quote=True)


def render_inline_md(text: str, repo: RepoContent, opts: BuildOptions) -> str:
    code_tokens: list[str] = []

    def _stash_code(m: re.Match) -> str:
        idx = len(code_tokens)
        code_tokens.append(f"<code>{xml_escape(m.group(1))}</code>")
        return f"\x00CODE{idx}\x00"

    work = re.sub(r"`([^`]+)`", _stash_code, text)

    link_tokens: list[str] = []

    def _stash_link(m: re.Match) -> str:
        label_raw, url_raw = m.group(1), m.group(2)
        idx = len(link_tokens)
        target, is_ext = resolve_internal_href(url_raw, repo, opts)
        label_html = _format_emphasis(xml_escape(label_raw))
        if target:
            cls = ' class="ext-link"' if is_ext else ""
            link_tokens.append(f'<a href="{xml_escape(target)}"{cls}>{label_html}</a>')
        else:
            link_tokens.append(label_html)
        return f"\x00LINK{idx}\x00"

    work = re.sub(r"\[([^\]]+)\]\(([^\)]+)\)", _stash_link, work)
    work = xml_escape(work)
    work = _format_emphasis(work)

    for idx, tok in enumerate(link_tokens):
        work = work.replace(f"\x00LINK{idx}\x00", tok)
    for idx, tok in enumerate(code_tokens):
        work = work.replace(f"\x00CODE{idx}\x00", tok)
    return work


def _format_emphasis(escaped: str) -> str:
    escaped = re.sub(r"\*\*\*([^\*\n]+?)\*\*\*", r"<strong><em>\1</em></strong>", escaped)

    def _bold_repl(m: re.Match) -> str:
        inner = m.group(1) if m.group(1) is not None else m.group(2)
        inner = re.sub(r"(?<!\*)(?<!\w)\*(?!\s)([^\*\n]+?)(?<!\s)\*(?!\*)(?!\w)", r"<em>\1</em>", inner)
        return f"<strong>{inner}</strong>"

    escaped = re.sub(
        r"\*\*(?!\s)((?:(?!\*\*).)+?)\*\*(?!\*)|\*\*(?!\s)((?:(?!\*\*).)+?\*)\*\*",
        _bold_repl,
        escaped,
    )
    escaped = re.sub(r"(?<!\*)(?<!\w)\*(?!\s)([^\*\n]+?)(?<!\s)\*(?!\*)(?!\w)", r"<em>\1</em>", escaped)
    return escaped


def _is_widget_intro_paragraph(lines_group: list[str]) -> bool:
    txt = " ".join(s.strip() for s in lines_group).strip()
    if not txt:
        return False
    if txt.endswith(":") and WIDGET_INTRO_RE.search(txt):
        return True
    if "ci-dessous" in txt.lower() and WIDGET_INTRO_RE.search(txt):
        return True
    return False


def render_visual_cards_block(
    header_attrs: str,
    lines: list[str],
    repo: RepoContent,
    img_mgr: ImageManager,
    opts: BuildOptions,
) -> str:
    cols = "2"
    for tok in header_attrs.split():
        if tok.startswith("cols="):
            v = tok[5:].strip()
            if v in ("2", "3"):
                cols = v

    footer_idx = next((idx for idx, l in enumerate(lines) if l.strip() == "==="), None)
    main_lines = lines[:footer_idx] if footer_idx is not None else lines
    footer_lines = lines[footer_idx + 1 :] if footer_idx is not None else []

    deck_title = ""
    deck_subtitle = ""
    card_chunks: list[list[str]] = []
    cur: list[str] | None = None
    for line in main_lines:
        st = line.strip()
        if st == "---":
            if cur is not None:
                card_chunks.append(cur)
            cur = []
        elif cur is None:
            if st.startswith("@titre "):
                deck_title = st[7:].strip()
            elif st.startswith("@soustitre "):
                deck_subtitle = st[11:].strip()
        else:
            cur.append(line)
    if cur is not None:
        card_chunks.append(cur)

    parts_html = [f'<section class="vcard-deck vcard-cols-{cols}">']
    if deck_title or deck_subtitle:
        parts_html.append('<header class="vcard-deck-head">')
        if deck_title:
            parts_html.append(f'<p class="vcard-deck-title">{render_inline_md(deck_title, repo, opts)}</p>')
        if deck_subtitle:
            parts_html.append(f'<p class="vcard-deck-sub">{render_inline_md(deck_subtitle, repo, opts)}</p>')
        parts_html.append("</header>")

    parts_html.append('<div class="vcard-grid">')
    for chunk in card_chunks:
        meta_map: dict[str, str] = {}
        body_start = len(chunk)
        for idx, line in enumerate(chunk):
            st = line.strip()
            if not st:
                body_start = idx + 1
                break
            if ":" in st:
                k, v = st.split(":", 1)
                k = k.strip().lower()
                if k in ("image", "alt", "titre", "meta", "badge", "ton"):
                    meta_map[k] = v.strip()
                    continue
            body_start = idx
            break

        ton = meta_map.get("ton", "forest")
        if ton not in ("ochre", "forest", "slate", "terracotta"):
            ton = "forest"
        parts_html.append(f'<article class="vcard vcard-tone-{ton}">')
        img_file = meta_map.get("image", "")
        if img_file:
            jpg = img_mgr.register(img_file)
            if jpg:
                alt = meta_map.get("alt") or meta_map.get("titre", "")
                parts_html.append(
                    f'<div class="vcard-art">'
                    f'<img src="{xml_escape(opts.img_prefix + jpg)}" alt="{xml_escape(alt)}"/>'
                    f"</div>"
                )
        parts_html.append('<div class="vcard-content">')
        if meta_map.get("titre") or meta_map.get("meta") or meta_map.get("badge"):
            parts_html.append('<div class="vcard-head">')
            if meta_map.get("titre"):
                parts_html.append(f'<h4 class="vcard-title">{render_inline_md(meta_map["titre"], repo, opts)}</h4>')
            if meta_map.get("badge"):
                parts_html.append(f'<span class="vcard-badge">{render_inline_md(meta_map["badge"], repo, opts)}</span>')
            parts_html.append("</div>")
            if meta_map.get("meta"):
                parts_html.append(f'<p class="vcard-meta">{render_inline_md(meta_map["meta"], repo, opts)}</p>')
        body_md = "\n".join(chunk[body_start:]).strip()
        if body_md:
            body_html = render_chapter_markdown(body_md, repo, img_mgr, opts)
            parts_html.append(f'<div class="vcard-body">{body_html}</div>')
        parts_html.append("</div></article>")
    parts_html.append("</div>")

    footer_md = "\n".join(footer_lines).strip()
    if footer_md:
        footer_html = render_chapter_markdown(footer_md, repo, img_mgr, opts)
        parts_html.append(f'<div class="vcard-deck-footer">{footer_html}</div>')
    parts_html.append("</section>")
    return "\n".join(parts_html)


def render_chapter_markdown(
    raw_md: str,
    repo: RepoContent,
    img_mgr: ImageManager,
    opts: BuildOptions,
) -> str:
    raw_lines = raw_md.splitlines()
    out_blocks: list[tuple[str, str]] = []

    i = 0
    n = len(raw_lines)
    while i < n:
        s = raw_lines[i].strip()
        if not s:
            i += 1
            continue

        if s.startswith("```"):
            code_lines = []
            i += 1
            while i < n and not raw_lines[i].strip().startswith("```"):
                code_lines.append(raw_lines[i])
                i += 1
            i += 1
            out_blocks.append(("code", f"<pre><code>{xml_escape(chr(10).join(code_lines))}</code></pre>"))
            continue

        if s.startswith(":::"):
            rest = s[3:].strip()
            if rest:
                parts = rest.split(None, 1)
                kind_raw = parts[0]
                title = parts[1].strip() if len(parts) > 1 else ""
                if kind_raw == "cartes":
                    block_lines = []
                    i += 1
                    while i < n and raw_lines[i].strip() != ":::":
                        block_lines.append(raw_lines[i])
                        i += 1
                    i += 1
                    deck_html = render_visual_cards_block(title, block_lines, repo, img_mgr, opts)
                    out_blocks.append(("cards", deck_html))
                    continue
                if kind_raw == "terrain":
                    cls, default_t, icon = "callout-terrain", "Sur le terrain", "◆"
                elif kind_raw == "attention":
                    cls, default_t, icon = "callout-attention", "Erreur fréquente", "▲"
                else:
                    cls, default_t, icon = "callout-retenir", "À retenir", "✦"
                heading = title or default_t
                body_lines = []
                i += 1
                while i < n and raw_lines[i].strip() != ":::":
                    body_lines.append(raw_lines[i])
                    i += 1
                i += 1
                inner_html = render_chapter_markdown("\n".join(body_lines), repo, img_mgr, opts)
                out_blocks.append((
                    "callout",
                    f'<aside class="callout {cls}">'
                    f'<p class="callout-title"><span class="callout-icon">{icon}</span> {render_inline_md(heading, repo, opts)}</p>'
                    f'<div class="callout-body">{inner_html}</div>'
                    f"</aside>",
                ))
                continue
            i += 1
            continue

        if s.startswith("{{figure:") and s.endswith("}}"):
            inner = s[9:-2]
            parts = inner.split("|")
            fname = parts[0].strip()
            caption = parts[1].strip() if len(parts) > 1 else ""
            alt = parts[2].strip() if len(parts) > 2 else caption
            jpg = img_mgr.register(fname)
            if jpg:
                cap_html = f"<figcaption>{render_inline_md(caption, repo, opts)}</figcaption>" if caption else ""
                out_blocks.append((
                    "figure",
                    f'<figure class="plate-figure">'
                    f'<img src="{xml_escape(opts.img_prefix + jpg)}" alt="{xml_escape(alt)}"/>'
                    f"{cap_html}</figure>",
                ))
            i += 1
            continue

        if (s.startswith("{{svg:") or s.startswith("{{schema:")) and s.endswith("}}"):
            did = s.split(":", 1)[1][:-2].strip()
            diag = repo.diagrams.get(did)
            if diag:
                jpg = img_mgr.register(diag.file)
                if jpg:
                    cap_html = f"<figcaption>{render_inline_md(diag.caption, repo, opts)}</figcaption>" if diag.caption else ""
                    out_blocks.append((
                        "diagram",
                        f'<figure class="plate-figure diagram-plate">'
                        f'<img src="{xml_escape(opts.img_prefix + jpg)}" alt="{xml_escape(diag.alt)}"/>'
                        f"{cap_html}</figure>",
                    ))
            i += 1
            continue

        if s.startswith("{{widget:") and s.endswith("}}"):
            if out_blocks and out_blocks[-1][0] == "para_widget_candidate":
                out_blocks.pop()
            i += 1
            continue

        if re.match(r"^(\-{3,}|\*{3,}|_{3,})$", s):
            out_blocks.append(("hr", "<hr/>"))
            i += 1
            continue

        hm = re.match(r"^(#{2,4})\s+(.+)$", s)
        if hm:
            lvl = len(hm.group(1))
            out_blocks.append((f"h{lvl}", f"<h{lvl}>{render_inline_md(hm.group(2).strip(), repo, opts)}</h{lvl}>"))
            i += 1
            continue

        if s.startswith(">"):
            q_lines = []
            while i < n and raw_lines[i].strip().startswith(">"):
                q_lines.append(raw_lines[i].strip().lstrip(">").strip())
                i += 1
            out_blocks.append(("quote", f"<blockquote><p>{render_inline_md(' '.join(q_lines), repo, opts)}</p></blockquote>"))
            continue

        if s.startswith("|") and s.endswith("|"):
            rows: list[list[str]] = []
            while i < n and raw_lines[i].strip().startswith("|") and raw_lines[i].strip().endswith("|"):
                rs = raw_lines[i].strip()
                if not re.match(r"^\|[\s\-:|]+\|$", rs):
                    cells = [c.strip() for c in rs.strip("|").split("|")]
                    rows.append(cells)
                i += 1
            if rows:
                out_blocks.append((
                    "table",
                    render_table_adaptive(rows[0], rows[1:], opts, repo=repo),
                ))
            continue

        if re.match(r"^[\-\*]\s+", s):
            items_html: list[str] = []
            while i < n:
                line = raw_lines[i]
                ls = line.strip()
                if not ls:
                    break
                if re.match(r"^\s{2,}[\-\*]\s+", line) and items_html:
                    sub_txt = re.sub(r"^\s+[\-\*]\s+", "", line).strip()
                    if items_html[-1].endswith("</ul></li>"):
                        items_html[-1] = items_html[-1][:-10] + f"<li>{render_inline_md(sub_txt, repo, opts)}</li></ul></li>"
                    else:
                        items_html[-1] = items_html[-1][:-5] + f"<ul><li>{render_inline_md(sub_txt, repo, opts)}</li></ul></li>"
                    i += 1
                elif re.match(r"^[\-\*]\s+", ls):
                    item_txt = re.sub(r"^[\-\*]\s+", "", ls)
                    items_html.append(f"<li>{render_inline_md(item_txt, repo, opts)}</li>")
                    i += 1
                else:
                    break
            out_blocks.append(("ul", "<ul>" + "".join(items_html) + "</ul>"))
            continue

        if re.match(r"^\d+\.\s+", s):
            items_html = []
            while i < n:
                line = raw_lines[i]
                ls = line.strip()
                if not ls:
                    break
                if re.match(r"^\s{2,}[\-\*]\s+", line) and items_html:
                    sub_txt = re.sub(r"^\s+[\-\*]\s+", "", line).strip()
                    if items_html[-1].endswith("</ul></li>"):
                        items_html[-1] = items_html[-1][:-10] + f"<li>{render_inline_md(sub_txt, repo, opts)}</li></ul></li>"
                    else:
                        items_html[-1] = items_html[-1][:-5] + f"<ul><li>{render_inline_md(sub_txt, repo, opts)}</li></ul></li>"
                    i += 1
                elif re.match(r"^\d+\.\s+", ls):
                    item_txt = re.sub(r"^\d+\.\s+", "", ls)
                    items_html.append(f"<li>{render_inline_md(item_txt, repo, opts)}</li>")
                    i += 1
                else:
                    break
            out_blocks.append(("ol", "<ol>" + "".join(items_html) + "</ol>"))
            continue

        p_lines = []
        while i < n:
            ls = raw_lines[i].strip()
            if (
                not ls
                or ls.startswith((":::", "{{", "#", ">", "|", "```"))
                or re.match(r"^([\-\*]|\d+\.)\s+", ls)
                or re.match(r"^(\-{3,}|\*{3,}|_{3,})$", ls)
            ):
                break
            p_lines.append(ls)
            i += 1
        kind = "para_widget_candidate" if _is_widget_intro_paragraph(p_lines) else "p"
        out_blocks.append((kind, f"<p>{render_inline_md(' '.join(p_lines), repo, opts)}</p>"))

    return "\n".join(html_chunk for _, html_chunk in out_blocks)


# ---------------------------------------------------------------------------
# Nettoyage des pages HTML statiques (premiers_gestes, bases_sciences, ressources)
# ---------------------------------------------------------------------------

def render_static_template_page(
    template_name: str,
    repo: RepoContent,
    img_mgr: ImageManager,
    opts: BuildOptions,
) -> tuple[str, str]:
    raw = (repo.templates_dir / template_name).read_text(encoding="utf-8")
    bm = re.search(r"\{%\s*block content\s*%\}(.*?)\{%\s*endblock\s*%\}", raw, re.S)
    body = bm.group(1) if bm else raw

    h1_m = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
    title = html.unescape(re.sub(r"<[^>]+>", "", h1_m.group(1))).strip() if h1_m else template_name

    body = re.sub(r"<nav\b[^>]*>.*?</nav>", "", body, flags=re.S)
    body = re.sub(r'<div class="[^"]*page-cta[^"]*"[^>]*>.*?</div>', "", body, flags=re.S)
    body = re.sub(r"<script\b[^>]*>.*?</script>", "", body, flags=re.S)
    body = re.sub(r"<button\b[^>]*>.*?</button>", "", body, flags=re.S)
    body = re.sub(r"\{%.*?%\}", "", body, flags=re.S)

    def _replace_img(m: re.Match) -> str:
        tag = m.group(0)
        src_m = re.search(r'src="([^"]+)"', tag)
        alt_m = re.search(r'alt="([^"]*)"', tag)
        alt_txt = html.unescape(alt_m.group(1)) if alt_m else ""
        if not src_m:
            return ""
        src_val = src_m.group(1).strip()
        img_file = None
        var_m = re.match(r"\{\{\s*(\w+)\s*\}\}", src_val)
        if var_m:
            img_file = repo.template_img_vars.get(var_m.group(1))
        elif "/static/img/" in src_val:
            img_file = src_val.split("/static/img/", 1)[1].split("?", 1)[0]
        if not img_file:
            return ""
        jpg = img_mgr.register(img_file)
        if not jpg:
            return ""
        return f'<img src="{xml_escape(opts.img_prefix + jpg)}" alt="{xml_escape(alt_txt)}"/>'

    body = re.sub(r"<img\b[^>]*>", _replace_img, body)
    body = re.sub(r"<figure\b[^>]*>\s*</figure>", "", body, flags=re.S)
    body = re.sub(r"\{\{.*?\}\}", "", body, flags=re.S)

    def _replace_link(m: re.Match) -> str:
        attrs = m.group(1)
        inner = m.group(2)
        href_m = re.search(r'href="([^"]+)"', attrs)
        if not href_m:
            return inner
        href = html.unescape(href_m.group(1))
        target, is_ext = resolve_internal_href(href, repo, opts)
        if not target:
            if 'class="btn' in attrs or 'class="glossary-link"' in attrs:
                return ""
            return inner
        cls = ' class="ext-link"' if is_ext else (' class="ref-link"' if 'glossary-link' in attrs else "")
        return f'<a href="{xml_escape(target)}"{cls}>{inner}</a>'

    body = re.sub(r"<a\b([^>]*)>(.*?)</a>", _replace_link, body, flags=re.S)

    # Si EPUB + compact_tables, convertir d'éventuels tableaux HTML >= 4 colonnes dans les pages guides
    if opts.mode == "epub" and opts.compact_tables:
        body = _compact_wide_html_tables(body, opts)

    body = re.sub(r"<br\s*/?>", "<br/>", body)
    body = re.sub(r"<hr\s*/?>", "<hr/>", body)
    body = re.sub(r'\s+aria-[a-z-]+="[^"]*"', "", body)
    body = re.sub(r'\s+role="[^"]*"', "", body)
    body = re.sub(r'\s+loading="[^"]*"', "", body)
    body = re.sub(r'\s+decoding="[^"]*"', "", body)
    body = re.sub(r'\s+rel="[^"]*"', "", body)
    body = re.sub(r'\s+target="[^"]*"', "", body)
    body = _sanitize_html_entities_for_xml(body)

    return title, body.strip()


def _compact_wide_html_tables(html_str: str, opts: BuildOptions) -> str:
    def _conv(m: re.Match) -> str:
        tbl = m.group(0)
        thead_m = re.search(r"<thead[^>]*>(.*?)</thead>", tbl, re.S | re.I)
        tbody_m = re.search(r"<tbody[^>]*>(.*?)</tbody>", tbl, re.S | re.I)
        if not thead_m or not tbody_m:
            return tbl
        headers = [c.strip() for c in re.findall(r"<th[^>]*>(.*?)</th>", thead_m.group(1), re.S | re.I)]
        if len(headers) < 4:
            return tbl
        rows = []
        for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", tbody_m.group(1), re.S | re.I):
            cells = [c.strip() for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
            if cells:
                rows.append(cells)
        return render_table_adaptive(headers, rows, opts, cells_already_html=True)

    return re.sub(r"<table\b[^>]*>.*?</table>", _conv, html_str, flags=re.S | re.I)


def _sanitize_html_entities_for_xml(xhtml: str) -> str:
    xml_builtin = {"amp", "lt", "gt", "quot", "apos"}

    def _repl(m: re.Match) -> str:
        ent = m.group(1)
        if ent in xml_builtin:
            return m.group(0)
        return html.unescape(m.group(0))

    return re.sub(r"&([a-zA-Z][a-zA-Z0-9]+);", _repl, xhtml)


# ---------------------------------------------------------------------------
# Quiz & corrigés (en ligne ou déportés anti-spoiler avec liens aller-retour)
# ---------------------------------------------------------------------------

def fmt_months(months: list[int]) -> str:
    labels = [MONTH_NAMES[m - 1] for m in months if 1 <= m <= 12]
    return ", ".join(labels) if labels else "—"


def render_quiz_block(
    quiz_path: Path,
    ch: dict,
    repo: RepoContent,
    img_mgr: ImageManager,
    opts: BuildOptions,
) -> tuple[str, str]:
    """
    Retourne `(bloc_quiz_dans_chapitre, bloc_corrige_deporte_ou_vide)`.
    Si `opts.detached_answers` est True : le chapitre affiche les questions + un lien
    `Voir le corrigé →`, et le corrigé (avec lien retour `← Revenir au chapitre`) est
    renvoyé en second élément pour être rassemblé dans `corriges.xhtml`.
    """
    if not quiz_path.exists():
        return "", ""
    with open(quiz_path, "rb") as f:
        qdata = tomllib.load(f)
    questions = qdata.get("questions", [])
    if not questions:
        return "", ""

    slug = ch["slug"]
    ch_num = ch["number"]
    ch_title = ch["title"]
    letters = "ABCDEFGH"
    q_items: list[str] = []
    a_items: list[str] = []

    for idx, q in enumerate(questions, 1):
        kind = q.get("kind", "choice")
        prompt = q.get("prompt", "")
        explanation = q.get("explanation", "")
        qid = q.get("id", f"{ch_num}-q{idx}")

        img_html = ""
        if q.get("image"):
            jpg = img_mgr.register(q["image"])
            if jpg:
                img_html = (
                    f'<figure class="quiz-figure">'
                    f'<img src="{xml_escape(opts.img_prefix + jpg)}" alt="Illustration question {idx}"/>'
                    f"</figure>"
                )

        body_html = ""
        answer_summary = ""

        if kind == "choice":
            options = q.get("options", [])
            correct_idx = int(q.get("correct_index", 0))
            opts_li = []
            for oi, opt in enumerate(options):
                lbl = letters[oi] if oi < len(letters) else str(oi + 1)
                opts_li.append(f"<li><strong>{lbl}.</strong> {render_inline_md(str(opt), repo, opts)}</li>")
            body_html = f'<ul class="quiz-options">{"".join(opts_li)}</ul>'
            if 0 <= correct_idx < len(options):
                clbl = letters[correct_idx] if correct_idx < len(letters) else str(correct_idx + 1)
                answer_summary = f"<strong>{clbl}.</strong> {render_inline_md(str(options[correct_idx]), repo, opts)}"

        elif kind == "boolean":
            body_html = '<ul class="quiz-options"><li><strong>A.</strong> Vrai</li><li><strong>B.</strong> Faux</li></ul>'
            ans_bool = bool(q.get("answer", False))
            answer_summary = "<strong>Vrai</strong>" if ans_bool else "<strong>Faux</strong>"

        elif kind == "order":
            steps = [str(st) for st in q.get("steps", [])]
            indexed = list(enumerate(steps))
            rng = random.Random(f"atelier-sol-vivant:{qid}")
            shuffled = indexed[:]
            if len(shuffled) > 1:
                for _ in range(10):
                    rng.shuffle(shuffled)
                    if [orig_i for orig_i, _ in shuffled] != list(range(len(steps))):
                        break
            orig_to_letter: dict[int, str] = {}
            opts_li = []
            for pos, (orig_i, st_txt) in enumerate(shuffled):
                lbl = letters[pos] if pos < len(letters) else str(pos + 1)
                orig_to_letter[orig_i] = lbl
                opts_li.append(f"<li><strong>{lbl}.</strong> {render_inline_md(st_txt, repo, opts)}</li>")
            body_html = f'<ul class="quiz-options">{"".join(opts_li)}</ul>'
            seq = " → ".join(orig_to_letter[k] for k in range(len(steps)))
            answer_summary = f"<strong>Ordre correct : {seq}</strong>"

        q_items.append(
            f'<div class="quiz-question">'
            f'<p class="quiz-prompt"><strong>Question {idx}.</strong> {render_inline_md(prompt, repo, opts)}</p>'
            f"{img_html}{body_html}"
            f"</div>"
        )
        a_items.append(
            f'<li class="quiz-answer-item">'
            f"<p><strong>Question {idx} :</strong> {answer_summary}</p>"
            f'<p class="quiz-explanation">{render_inline_md(explanation, repo, opts)}</p>'
            f"</li>"
        )

    quiz_anchor = f"quiz-{slug}"
    corrige_anchor = f"corrige-{slug}"

    if opts.detached_answers:
        jump_href = f"corriges.xhtml#{corrige_anchor}" if opts.mode == "epub" else f"#{corrige_anchor}"
        back_href = f"{repo.chapter_slug_to_file[slug]}#{quiz_anchor}" if opts.mode == "epub" else f"#{quiz_anchor}"
        quiz_html = (
            f'<section class="quiz-block" id="{xml_escape(quiz_anchor)}">'
            f'<h2>Contrôle de connaissances ({len(questions)} questions)</h2>'
            f'{"".join(q_items)}'
            f'<p class="quiz-jump"><a href="{xml_escape(jump_href)}">Voir le corrigé du chapitre {xml_escape(ch_num)} →</a></p>'
            f"</section>"
        )
        detached_html = (
            f'<article class="quiz-answers detached-answer-block" id="{xml_escape(corrige_anchor)}">'
            f'<h2>Chapitre {xml_escape(ch_num)} — {xml_escape(ch_title)}</h2>'
            f'<ol class="quiz-answers-list">{"".join(a_items)}</ol>'
            f'<p class="quiz-back"><a href="{xml_escape(back_href)}">← Revenir au contrôle du chapitre {xml_escape(ch_num)}</a></p>'
            f"</article>"
        )
        return quiz_html, detached_html

    quiz_html = (
        f'<section class="quiz-block" id="{xml_escape(quiz_anchor)}">'
        f'<h2>Contrôle de connaissances ({len(questions)} questions)</h2>'
        f'{"".join(q_items)}'
        f'<div class="quiz-answers" id="{xml_escape(corrige_anchor)}">'
        f"<h3>Corrigé — Chapitre {xml_escape(ch_num)}</h3>"
        f'<ol class="quiz-answers-list">{"".join(a_items)}</ol>'
        f"</div>"
        f"</section>"
    )
    return quiz_html, ""


# ---------------------------------------------------------------------------
# Assemblage de toutes les sections (avec filtrage éventuel par tome)
# ---------------------------------------------------------------------------

def build_sections(
    repo: RepoContent,
    img_mgr: ImageManager,
    opts: BuildOptions,
    volume_filter: int | None = None,
) -> list[BookSection]:
    """
    Assemble les sections du livre.
    Si `volume_filter` est 1, 2 ou 3, seules les sections de ce tome sont construites
    (ainsi les images des autres tomes ne sont pas enregistrées ni embarquées !).
    """
    sections: list[BookSection] = []

    # ------------------------------------------------------------------
    # TOME 1 / PARTIE I : COURS PRINCIPAL (+ Corrigés déportés si actif)
    # ------------------------------------------------------------------
    if volume_filter in (None, 1):
        detached_answer_blocks: list[str] = []

        for mod in repo.course.get("modules", []):
            pub_chapters = [ch for ch in mod.get("chapters", []) if ch.get("published", False)]
            if not pub_chapters:
                continue
            mod_num = mod["number"]
            mod_title = f'Module {mod_num} — {mod["title"]}'
            mod_summary = mod.get("summary", "")

            chap_list_li = []
            for ch in pub_chapters:
                target = (
                    f'#{repo.chapter_slug_to_anchor[ch["slug"]]}'
                    if opts.mode == "pdf"
                    else repo.chapter_slug_to_file[ch["slug"]]
                )
                chap_list_li.append(
                    f'<li><a href="{xml_escape(target)}"><strong>Chapitre {xml_escape(ch["number"])}</strong> — '
                    f'{xml_escape(ch["title"])}</a></li>'
                )

            mod_html = (
                f'<section class="module-opener" id="module-{mod_num}">'
                f'<p class="part-kicker">Cours principal • Module {mod_num}</p>'
                f'<h1>{xml_escape(mod["title"])}</h1>'
                f'<p class="module-summary">{render_inline_md(mod_summary, repo, opts)}</p>'
                f'<div class="module-toc-box">'
                f'<p class="module-toc-title">Chapitres de ce module</p>'
                f'<ol class="module-toc-list">{"".join(chap_list_li)}</ol>'
                f"</div>"
                f"</section>"
            )
            sections.append(
                BookSection(
                    filename=f"module-{mod_num:02d}.xhtml",
                    anchor_id=f"module-{mod_num}",
                    title=mod_title,
                    html_body=mod_html,
                    part_label="Partie I — Le cours principal",
                    module_label=mod_title,
                    toc_level=2,
                    volume_num=1,
                )
            )

            for ch in pub_chapters:
                slug = ch["slug"]
                raw_md = (repo.content_dir / ch["file"]).read_text(encoding="utf-8")
                body_html = render_chapter_markdown(raw_md, repo, img_mgr, opts)

                # Infobulles de glossaire EPUB 3 (epub:type="noteref" / footnote)
                body_html, footnotes_html = annotate_epub_glossary_popups(body_html, slug, repo, opts)

                mission_html = ""
                mission = ch.get("mission")
                if mission:
                    steps_li = "".join(
                        f"<li>{render_inline_md(st, repo, opts)}</li>" for st in mission.get("steps", [])
                    )
                    dur = mission.get("duration", "")
                    dur_txt = f" • {xml_escape(dur)}" if dur else ""
                    mission_html = (
                        f'<section class="field-mission">'
                        f'<p class="mission-kicker">Passage à l\'action{dur_txt}</p>'
                        f'<h2>Mission terrain : {render_inline_md(mission["title"], repo, opts)}</h2>'
                        f"<ol>{steps_li}</ol>"
                        f"</section>"
                    )

                quiz_html = ""
                if opts.include_quizzes and ch.get("quiz"):
                    quiz_html, detached_ans = render_quiz_block(
                        repo.content_dir / ch["quiz"], ch, repo, img_mgr, opts
                    )
                    if detached_ans:
                        detached_answer_blocks.append(detached_ans)

                ch_html = (
                    f'<article class="chapter-article" id="{repo.chapter_slug_to_anchor[slug]}">'
                    f'<header class="chapter-header">'
                    f'<p class="chapter-kicker">Module {mod_num} — {xml_escape(mod["title"])} • Chapitre {xml_escape(ch["number"])}</p>'
                    f'<h1>{xml_escape(ch["title"])}</h1>'
                    f'<p class="chapter-subtitle">{xml_escape(ch["subtitle"])}</p>'
                    f"</header>"
                    f'<div class="prose">{body_html}</div>'
                    f"{mission_html}"
                    f"{quiz_html}"
                    f"{footnotes_html}"
                    f"</article>"
                )
                sections.append(
                    BookSection(
                        filename=repo.chapter_slug_to_file[slug],
                        anchor_id=repo.chapter_slug_to_anchor[slug],
                        title=f'Ch. {ch["number"]} — {ch["title"]}',
                        html_body=ch_html,
                        part_label="Partie I — Le cours principal",
                        module_label=mod_title,
                        toc_level=3,
                        volume_num=1,
                    )
                )

        if detached_answer_blocks:
            sections.append(
                BookSection(
                    filename="corriges.xhtml",
                    anchor_id="corriges",
                    title=f"Corrigés des contrôles ({len(detached_answer_blocks)} chapitres)",
                    html_body=(
                        f'<section class="corriges-section" id="corriges">'
                        f'<p class="part-kicker">Partie I — Corrigés anti-spoiler</p>'
                        f"<h1>Corrigés détaillés des contrôles de connaissances</h1>"
                        f'<p class="section-intro">Chaque corrigé dispose d\'un lien retour direct vers le contrôle du chapitre correspondant.</p>'
                        f'{"".join(detached_answer_blocks)}'
                        f"</section>"
                    ),
                    part_label="Partie I — Le cours principal",
                    toc_level=1,
                    volume_num=1,
                )
            )

    # ------------------------------------------------------------------
    # TOME 2 / PARTIE II : RÉPERTOIRES PLANTES, ANIMAUX & DIAGNOSTIC
    # ------------------------------------------------------------------
    if volume_filter in (None, 2):
        # 1. Légumes, aromatiques & petits fruits
        crops = repo.crops_data.get("crops", [])
        crop_cards = []
        for c in crops:
            jpg = img_mgr.register(c.get("image", ""))
            img_block = (
                f'<div class="card-plate"><img src="{xml_escape(opts.img_prefix + jpg)}" alt="Planche botanique : {xml_escape(c["name"])}"/></div>'
                if jpg
                else ""
            )
            ch_href, _ = resolve_internal_href(f'/cours/{c["chapter_slug"]}', repo, opts)
            ch_ref = (
                f'<p class="card-ref"><a href="{xml_escape(ch_href)}">Approfondir au Chapitre {xml_escape(c["chapter_number"])}</a></p>'
                if ch_href
                else f'<p class="card-ref">Référence cours : Chapitre {xml_escape(c["chapter_number"])}</p>'
            )
            crop_cards.append(
                f'<article class="directory-card" id="legume-{xml_escape(c["slug"])}">'
                f'<div class="card-top">{img_block}<div class="card-head-meta">'
                f'<p class="card-kicker">{xml_escape(c["family"])} • {xml_escape(c["difficulty"].capitalize())}</p>'
                f'<h2>{xml_escape(c["name"])}</h2>'
                f'<p class="card-lead"><strong>Installation :</strong> {render_inline_md(c["mode"], repo, opts)}</p>'
                f'<p class="card-cal"><strong>Semis :</strong> {fmt_months(c.get("sow_months", []))} · '
                f'<strong>Plantation :</strong> {fmt_months(c.get("plant_months", []))} · '
                f'<strong>Récolte :</strong> {fmt_months(c.get("harvest_months", []))}</p>'
                f"</div></div>"
                f'<div class="card-specs">'
                f'<div><span class="spec-label">Profondeur</span> {xml_escape(c["depth_mm"])}</div>'
                f'<div><span class="spec-label">Espacement</span> {xml_escape(c["spacing"])} ({xml_escape(c["rows_per_bed"])})</div>'
                f'<div><span class="spec-label">Température sol</span> {xml_escape(c["temp_soil"])}</div>'
                f'<div><span class="spec-label">Levée</span> {xml_escape(c["germination_days"])}</div>'
                f'<div><span class="spec-label">Soleil</span> {xml_escape(c["sun_hours"])}</div>'
                f'<div><span class="spec-label">Eau</span> {xml_escape(c["water_need"])}</div>'
                f'<div class="spec-wide"><span class="spec-label">Compost</span> {xml_escape(c["compost_need"])}</div>'
                f"</div>"
                f'<div class="card-notes">'
                f'<p><strong>Geste clé :</strong> {render_inline_md(c["key_gesture"], repo, opts)}</p>'
                f'<p><strong>Vigilance bio :</strong> {render_inline_md(c["main_issue"], repo, opts)}</p>'
                f'<p><strong>Récolte :</strong> {render_inline_md(c["harvest_tip"], repo, opts)}</p>'
                f'<p><strong>Conservation :</strong> {render_inline_md(c["storage_tip"], repo, opts)}</p>'
                f'<p><strong>Alliés :</strong> {xml_escape(", ".join(c.get("companions", [])))}'
                + (f' — {render_inline_md(c["companions_reason"], repo, opts)}' if c.get("companions_reason") else "")
                + "</p>"
                f'<p><strong>À éloigner :</strong> {xml_escape(", ".join(c.get("avoid", [])))}'
                + (f' — {render_inline_md(c["avoid_reason"], repo, opts)}' if c.get("avoid_reason") else "")
                + "</p>"
                f"</div>{ch_ref}</article>"
            )

        sections.append(
            BookSection(
                filename="repertoire-legumes.xhtml",
                anchor_id="repertoire-legumes",
                title=f"Répertoire des {len(crops)} légumes, aromatiques & petits fruits",
                html_body=(
                    f'<section class="directory-section" id="repertoire-legumes">'
                    f'<p class="part-kicker">Partie II — Répertoires naturalistes</p>'
                    f"<h1>Répertoire des {len(crops)} légumes, aromatiques &amp; petits fruits</h1>"
                    f'<p class="section-intro">Repères pratiques de semis, plantation, espacement, associations et conservation (calendrier en climat tempéré de plaine).</p>'
                    f'{"".join(crop_cards)}'
                    f"</section>"
                ),
                part_label="Partie II — Répertoires naturalistes & diagnostic",
                toc_level=1,
                volume_num=2,
            )
        )

        # 2. Fruits & arbres fruitiers
        fruits = repo.fruits_data.get("fruits", [])
        fruit_cards = []
        for f_item in fruits:
            jpg = img_mgr.register(f_item.get("image", ""))
            img_block = (
                f'<div class="card-plate"><img src="{xml_escape(opts.img_prefix + jpg)}" alt="Planche botanique : {xml_escape(f_item["name"])}"/></div>'
                if jpg
                else ""
            )
            ch_href, _ = resolve_internal_href(f'/cours/{f_item["chapter_slug"]}', repo, opts)
            ch_ref = (
                f'<p class="card-ref"><a href="{xml_escape(ch_href)}">Approfondir au Chapitre {xml_escape(f_item["chapter_number"])}</a></p>'
                if ch_href
                else f'<p class="card-ref">Référence cours : Chapitre {xml_escape(f_item["chapter_number"])}</p>'
            )
            fruit_cards.append(
                f'<article class="directory-card" id="fruit-{xml_escape(f_item["slug"])}">'
                f'<div class="card-top">{img_block}<div class="card-head-meta">'
                f'<p class="card-kicker">{xml_escape(f_item["category_label"])} • {xml_escape(f_item["pollination_label"])} • {xml_escape(f_item["difficulty"].capitalize())}</p>'
                f'<h2>{xml_escape(f_item["name"])} <span class="latin-sub">({xml_escape(f_item["latin_name"])} · {xml_escape(f_item["family"])})</span></h2>'
                f'<p class="card-lead"><strong>Atout au verger :</strong> {render_inline_md(f_item["summary"], repo, opts)}</p>'
                f'<p class="card-cal"><strong>Plantation :</strong> {fmt_months(f_item.get("plant_months", []))} · '
                f'<strong>Taille :</strong> {fmt_months(f_item.get("prune_months", []))} · '
                f'<strong>Récolte :</strong> {fmt_months(f_item.get("harvest_months", []))}</p>'
                f"</div></div>"
                f'<div class="card-specs">'
                f'<div><span class="spec-label">Espace min.</span> {xml_escape(f_item["scale_label"])}</div>'
                f'<div><span class="spec-label">Rusticité</span> {xml_escape(f_item["hardiness_label"])}</div>'
                f'<div><span class="spec-label">Porte-greffe</span> {xml_escape(f_item["rootstock_form"])}</div>'
                f'<div><span class="spec-label">Espacement</span> {xml_escape(f_item["spacing"])}</div>'
                f'<div><span class="spec-label">Sol &amp; pH</span> {xml_escape(f_item["soil_need"])}</div>'
                f'<div><span class="spec-label">Soleil &amp; eau</span> {xml_escape(f_item["sun_hours"])} · {xml_escape(f_item["water_need"])}</div>'
                f'<div><span class="spec-label">Mise à fruit</span> {xml_escape(f_item["fruiting_delay"])}</div>'
                f'<div class="spec-wide"><span class="spec-label">Rendement adulte</span> {xml_escape(f_item["yield_estimate"])}</div>'
                f"</div>"
                f'<div class="card-notes">'
                f'<p><strong>Geste clé :</strong> {render_inline_md(f_item["key_gesture"], repo, opts)}</p>'
                f'<p><strong>Santé &amp; prévention bio :</strong> {render_inline_md(f_item["main_issue"], repo, opts)}</p>'
                f'<p><strong>Récolte &amp; maturité :</strong> {render_inline_md(f_item["harvest_tip"], repo, opts)}</p>'
                f'<p><strong>Conservation &amp; cuisine :</strong> {render_inline_md(f_item["storage_tip"], repo, opts)}</p>'
                f'<p><strong>Guilde &amp; voisins :</strong> {xml_escape(", ".join(f_item.get("companions", [])))}'
                + (f' — {render_inline_md(f_item["companions_reason"], repo, opts)}' if f_item.get("companions_reason") else "")
                + "</p>"
                f'<p><strong>À éviter / pièges :</strong> {xml_escape(", ".join(f_item.get("avoid", [])))}'
                + (f' — {render_inline_md(f_item["avoid_reason"], repo, opts)}' if f_item.get("avoid_reason") else "")
                + "</p>"
                f"</div>{ch_ref}</article>"
            )

        sections.append(
            BookSection(
                filename="repertoire-fruits.xhtml",
                anchor_id="repertoire-fruits",
                title=f"Répertoire des {len(fruits)} fruits & arbres fruitiers",
                html_body=(
                    f'<section class="directory-section" id="repertoire-fruits">'
                    f'<p class="part-kicker">Partie II — Répertoires naturalistes</p>'
                    f"<h1>Répertoire des {len(fruits)} fruits &amp; arbres fruitiers</h1>"
                    f'<p class="section-intro">Petits fruits, lianes, arbres à pépins, noyaux, méditerranéens, agrumes et fruits à coque : porte-greffes, pollinisation, rusticité, taille et récolte.</p>'
                    f'{"".join(fruit_cards)}'
                    f"</section>"
                ),
                part_label="Partie II — Répertoires naturalistes & diagnostic",
                toc_level=1,
                volume_num=2,
            )
        )

        # 3. Animaux du potager & de la micro-ferme
        animals = repo.animals_data.get("animals", [])
        animal_cards = []
        for a in animals:
            jpg = img_mgr.register(a.get("image", ""))
            img_block = (
                f'<div class="card-plate"><img src="{xml_escape(opts.img_prefix + jpg)}" alt="Planche naturaliste : {xml_escape(a["name"])}"/></div>'
                if jpg
                else ""
            )
            ch_href, _ = resolve_internal_href(f'/cours/{a["chapter_slug"]}', repo, opts)
            ch_ref = (
                f'<p class="card-ref"><a href="{xml_escape(ch_href)}">Approfondir au Chapitre {xml_escape(a["chapter_number"])}</a></p>'
                if ch_href
                else f'<p class="card-ref">Référence cours : Chapitre {xml_escape(a["chapter_number"])}</p>'
            )
            origin_lbl = "Faune sauvage" if a.get("origin") == "sauvage" else "Élevage domestique"
            animal_cards.append(
                f'<article class="directory-card" id="animal-{xml_escape(a["slug"])}">'
                f'<div class="card-top">{img_block}<div class="card-head-meta">'
                f'<p class="card-kicker">{xml_escape(a["category_label"])} • {origin_lbl} • {xml_escape(a["difficulty"].capitalize())}</p>'
                f'<h2>{xml_escape(a["name"])} <span class="latin-sub">({xml_escape(a["latin_name"])})</span></h2>'
                f'<p class="card-lead"><strong>Rôle au potager :</strong> {render_inline_md(a["role_summary"], repo, opts)}</p>'
                f'<p class="card-cal"><strong>Activité :</strong> {fmt_months(a.get("active_months", []))} · '
                f'<strong>Pic :</strong> {fmt_months(a.get("peak_months", []))} · '
                f'<strong>Repos :</strong> {fmt_months(a.get("rest_months", []))}</p>'
                f"</div></div>"
                f'<div class="card-specs">'
                f'<div><span class="spec-label">Terrain min.</span> {xml_escape(a["scale_label"])}</div>'
                f'<div><span class="spec-label">Vie sociale</span> {xml_escape(a["social_need"])}</div>'
                f'<div><span class="spec-label">Espace requis</span> {xml_escape(a["space_need"])}</div>'
                f'<div><span class="spec-label">Alimentation</span> {xml_escape(a["diet"])}</div>'
                f'<div><span class="spec-label">Abri / habitat</span> {xml_escape(a["housing"])}</div>'
                f'<div><span class="spec-label">Production</span> {xml_escape(a["production"])}</div>'
                f'<div class="spec-wide"><span class="spec-label">Fumier ou service écologique</span> {xml_escape(a["manure_or_service"])}</div>'
                f"</div>"
                f'<div class="card-notes">'
                f'<p><strong>Geste clé :</strong> {render_inline_md(a["key_gesture"], repo, opts)}</p>'
                f'<p><strong>Synergie potager :</strong> {render_inline_md(a["garden_synergy"], repo, opts)}</p>'
                f'<p><strong>Vigilance &amp; santé :</strong> {render_inline_md(a["vigilance"], repo, opts)}</p>'
                f'<p><strong>Réglementation :</strong> {render_inline_md(a["regulation"], repo, opts)}</p>'
                f'<p><strong>Complémentaires :</strong> {xml_escape(", ".join(a.get("companions", [])))}'
                + (f' — {render_inline_md(a["companions_reason"], repo, opts)}' if a.get("companions_reason") else "")
                + "</p>"
                f'<p><strong>À éviter / dangers :</strong> {xml_escape(", ".join(a.get("avoid", [])))}'
                + (f' — {render_inline_md(a["avoid_reason"], repo, opts)}' if a.get("avoid_reason") else "")
                + "</p>"
                f"</div>{ch_ref}</article>"
            )

        sections.append(
            BookSection(
                filename="repertoire-animaux.xhtml",
                anchor_id="repertoire-animaux",
                title=f"Répertoire des {len(animals)} animaux du potager & de la micro-ferme",
                html_body=(
                    f'<section class="directory-section" id="repertoire-animaux">'
                    f'<p class="part-kicker">Partie II — Répertoires naturalistes</p>'
                    f"<h1>Répertoire des {len(animals)} animaux du potager &amp; de la micro-ferme</h1>"
                    f'<p class="section-intro">Basse-cour, ruminants, traction animale, pollinisateurs et faune sauvage alliée : espace, habitat, alimentation, services écologiques et réglementation.</p>'
                    f'{"".join(animal_cards)}'
                    f"</section>"
                ),
                part_label="Partie II — Répertoires naturalistes & diagnostic",
                toc_level=1,
                volume_num=2,
            )
        )

        # 3bis. Plantes sauvages comestibles & utiles
        wild_plants = repo.wild_plants_data.get("wild_plants", [])
        wild_cards = []
        for w in wild_plants:
            jpg = img_mgr.register(w.get("image", ""))
            img_block = (
                f'<div class="card-plate"><img src="{xml_escape(opts.img_prefix + jpg)}" alt="Planche botanique : {xml_escape(w["name"])}"/></div>'
                if jpg
                else ""
            )
            ch_href, _ = resolve_internal_href(f'/cours/{w["chapter_slug"]}', repo, opts)
            ch_ref = (
                f'<p class="card-ref"><a href="{xml_escape(ch_href)}">Approfondir au Chapitre {xml_escape(w["chapter_number"])}</a></p>'
                if ch_href
                else f'<p class="card-ref">Référence cours : Chapitre {xml_escape(w["chapter_number"])}</p>'
            )
            wild_cards.append(
                f'<article class="directory-card" id="sauvage-{xml_escape(w["slug"])}">'
                f'<div class="card-top">{img_block}<div class="card-head-meta">'
                f'<p class="card-kicker">{xml_escape(w["category_label"])} • {xml_escape(w["difficulty"].capitalize())}</p>'
                f'<h2>{xml_escape(w["name"])} <span class="latin-sub">({xml_escape(w["latin_name"])} · {xml_escape(w["family"])})</span></h2>'
                f'<p class="card-lead"><strong>Statut :</strong> {xml_escape(w["edibility_label"])}</p>'
                f'<p class="card-cal"><strong>Récolte :</strong> {fmt_months(w.get("harvest_months", []))} · '
                f'<strong>Floraison :</strong> {fmt_months(w.get("flower_months", []))}</p>'
                f"</div></div>"
                f'<div class="card-specs">'
                f'<div class="spec-wide"><span class="spec-label">Parties utilisées</span> {xml_escape(w["parts_used"])}</div>'
                f'<div class="spec-wide"><span class="spec-label">Habitat</span> {xml_escape(w["habitat"])}</div>'
                f"</div>"
                f'<div class="card-notes">'
                f'<p><strong>Identification (3 critères) :</strong> {render_inline_md(w["identification"], repo, opts)}</p>'
                f'<p><strong>Usages :</strong> {render_inline_md(w["uses"], repo, opts)}</p>'
                f'<p><strong>Préparation :</strong> {render_inline_md(w["preparation"], repo, opts)}</p>'
                f'<p><strong>Sosies &amp; confusions :</strong> {xml_escape(" · ".join(w.get("toxic_lookalikes", [])))}</p>'
                f'<p><strong>Sécurité &amp; précautions :</strong> {render_inline_md(w["safety_warning"], repo, opts)}</p>'
                f"</div>{ch_ref}</article>"
            )

        sections.append(
            BookSection(
                filename="repertoire-plantes-sauvages.xhtml",
                anchor_id="repertoire-plantes-sauvages",
                title=f"Répertoire des {len(wild_plants)} plantes sauvages comestibles & utiles",
                html_body=(
                    f'<section class="directory-section" id="repertoire-plantes-sauvages">'
                    f'<p class="part-kicker">Partie II — Répertoires naturalistes</p>'
                    f"<h1>Répertoire des {len(wild_plants)} plantes sauvages comestibles &amp; utiles</h1>"
                    f'<p class="section-intro">Feuilles sauvages, baies, glands, plantes de soin, vannerie, cordage, feu, lessive et teintures : critères botaniques croisés, sosies toxiques et règles de sécurité.</p>'
                    f'{"".join(wild_cards)}'
                    f"</section>"
                ),
                part_label="Partie II — Répertoires naturalistes & diagnostic",
                toc_level=1,
                volume_num=2,
            )
        )

        # 4. SOS Diagnostic terrain (regroupé dans Tome 2 avec les fiches terrain illustrées)
        diag_cats = {cat["id"]: cat for cat in repo.diagnostics_data.get("categories", [])}
        diag_cases = repo.diagnostics_data.get("cases", [])
        diag_blocks = []
        for cat_id, cat in diag_cats.items():
            cat_cases = [c for c in diag_cases if c.get("category") == cat_id]
            if not cat_cases:
                continue
            diag_blocks.append(
                f'<h2 class="diag-cat-title">{xml_escape(cat["label"])}</h2>'
                f'<p class="section-intro">{xml_escape(cat.get("summary", ""))}</p>'
            )
            for c in cat_cases:
                jpg = img_mgr.register(c.get("image", ""))
                img_block = (
                    f'<div class="card-plate"><img src="{xml_escape(opts.img_prefix + jpg)}" alt="Diagnostic : {xml_escape(c["diagnosis"])}"/></div>'
                    if jpg
                    else ""
                )
                ch_href, _ = resolve_internal_href(f'/cours/{c.get("chapter_slug", "")}', repo, opts)
                ch_ref = (
                    f'<p class="card-ref"><a href="{xml_escape(ch_href)}">Voir au Chapitre {xml_escape(c.get("chapter_number", ""))}</a></p>'
                    if ch_href
                    else f'<p class="card-ref">Référence cours : Chapitre {xml_escape(c.get("chapter_number", ""))}</p>'
                )
                diag_blocks.append(
                    f'<article class="directory-card diag-card" id="cas-{xml_escape(c["id"])}">'
                    f'<div class="card-top">{img_block}<div class="card-head-meta">'
                    f'<p class="card-kicker">{xml_escape(c.get("kind_label", ""))}</p>'
                    f'<h3>{xml_escape(c["diagnosis"])}</h3>'
                    f'<p><strong>Symptôme :</strong> {render_inline_md(c.get("symptom", ""), repo, opts)}</p>'
                    f'<p><strong>Vérification rapide :</strong> {render_inline_md(c.get("quick_check", ""), repo, opts)}</p>'
                    f"</div></div>"
                    f'<div class="card-notes">'
                    f'<p><strong>Cause :</strong> {render_inline_md(c.get("cause", ""), repo, opts)}</p>'
                    f'<p><strong>Action immédiate :</strong> {render_inline_md(c.get("action_now", ""), repo, opts)}</p>'
                    f'<p><strong>Prévention :</strong> {render_inline_md(c.get("prevention", ""), repo, opts)}</p>'
                    f"</div>{ch_ref}</article>"
                )

        sections.append(
            BookSection(
                filename="annexe-diagnostics.xhtml",
                anchor_id="annexe-diagnostics",
                title=f"SOS Diagnostic terrain ({len(diag_cases)} cas)",
                html_body=(
                    f'<section class="annex-section" id="annexe-diagnostics">'
                    f'<p class="part-kicker">Partie II — Répertoires naturalistes &amp; diagnostic</p>'
                    f"<h1>SOS Diagnostic terrain ({len(diag_cases)} cas illustrés)</h1>"
                    f'{"".join(diag_blocks)}'
                    f"</section>"
                ),
                part_label="Partie II — Répertoires naturalistes & diagnostic",
                toc_level=1,
                volume_num=2,
            )
        )

    # ------------------------------------------------------------------
    # TOME 3 / PARTIE III & IV : GUIDES, CALENDRIER, FICHES MÉMO & GLOSSAIRE
    # ------------------------------------------------------------------
    if volume_filter in (None, 3):
        pg_title, pg_body = render_static_template_page("premiers_gestes.html", repo, img_mgr, opts)
        sections.append(
            BookSection(
                filename="annexe-premiers-gestes.xhtml",
                anchor_id="annexe-premiers-gestes",
                title=pg_title,
                html_body=f'<section class="annex-section" id="annexe-premiers-gestes">{pg_body}</section>',
                part_label="Partie III — Guides pratiques & annexes",
                toc_level=1,
                volume_num=3,
            )
        )

        bs_title, bs_body = render_static_template_page("bases_sciences.html", repo, img_mgr, opts)
        sections.append(
            BookSection(
                filename="annexe-bases-sciences.xhtml",
                anchor_id="annexe-bases-sciences",
                title=bs_title,
                html_body=f'<section class="annex-section" id="annexe-bases-sciences">{bs_body}</section>',
                part_label="Partie III — Guides pratiques & annexes",
                toc_level=1,
                volume_num=3,
            )
        )

        # Calendrier mensuel
        months = repo.calendar_data.get("months", [])
        month_blocks = []
        for mo in months:
            tasks_li = "".join(f"<li>{render_inline_md(t, repo, opts)}</li>" for t in mo.get("tasks", []))
            ch_href, _ = resolve_internal_href(f'/cours/{mo.get("chapter_slug", "")}', repo, opts)
            ch_ref = (
                f'<p class="card-ref"><a href="{xml_escape(ch_href)}">Chapitre associé : Ch. {xml_escape(mo.get("chapter_number", ""))}</a></p>'
                if ch_href
                else f'<p class="card-ref">Chapitre associé : Ch. {xml_escape(mo.get("chapter_number", ""))}</p>'
            )
            month_blocks.append(
                f'<article class="month-card">'
                f'<p class="card-kicker">{xml_escape(mo.get("season", ""))} • Mois {mo.get("number", "")}</p>'
                f'<h2>{xml_escape(mo.get("name", ""))} — {xml_escape(mo.get("headline", ""))}</h2>'
                f'<p>{render_inline_md(mo.get("summary", ""), repo, opts)}</p>'
                f"<ul>{tasks_li}</ul>"
                f"{ch_ref}</article>"
            )
        sections.append(
            BookSection(
                filename="annexe-calendrier.xhtml",
                anchor_id="annexe-calendrier",
                title="Calendrier annuel : mois par mois au potager",
                html_body=(
                    f'<section class="annex-section" id="annexe-calendrier">'
                    f'<p class="part-kicker">Partie III — Guides pratiques &amp; annexes</p>'
                    f"<h1>Calendrier annuel : mois par mois au potager</h1>"
                    f'{"".join(month_blocks)}'
                    f"</section>"
                ),
                part_label="Partie III — Guides pratiques & annexes",
                toc_level=1,
                volume_num=3,
            )
        )

        # 12 fiches mémo (avec tableaux adaptatifs en EPUB)
        sheets = repo.sheets_data.get("sheets", [])
        crops = repo.crops_data.get("crops", [])
        climates = repo.crops_data.get("climates", [])
        diag_cases = repo.diagnostics_data.get("cases", [])
        sheet_blocks = []
        for s in sheets:
            skind = s.get("kind", "table")
            inner = ""
            if skind == "table":
                cols = [str(c) for c in s.get("columns", [])]
                rows = [[str(cell) for cell in row] for row in s.get("rows", [])]
                inner = render_table_adaptive(cols, rows, opts, table_class="sheet-table", repo=repo)
            elif skind == "crops_table":
                headers = ["Légume", "Mode", "Profondeur", "T° sol", "Levée", "Espacement"]
                rows_html = []
                for c in crops:
                    c_href, _ = resolve_internal_href(f'/legumes#legume-{c["slug"]}', repo, opts)
                    cname = f'<a href="{xml_escape(c_href)}">{xml_escape(c["name"])}</a>' if c_href else xml_escape(c["name"])
                    rows_html.append([
                        cname,
                        xml_escape(c["mode"]),
                        xml_escape(c["depth_mm"]),
                        xml_escape(c["temp_soil"]),
                        xml_escape(c["germination_days"]),
                        xml_escape(c["spacing"]),
                    ])
                inner = render_table_adaptive(
                    headers, rows_html, opts, table_class="sheet-table", cells_already_html=True
                )
            elif skind == "climate_calendar":
                headers = ["Zone climatique", "Printemps", "Été", "Automne &amp; Hiver"]
                rows_html = []
                for cl in climates:
                    rows_html.append([
                        f"<strong>{xml_escape(cl['label'])}</strong> (dernier gel : {xml_escape(cl['frost_end'])})",
                        xml_escape(cl["spring_note"]),
                        xml_escape(cl["summer_note"]),
                        xml_escape(cl["autumn_note"]),
                    ])
                inner = render_table_adaptive(
                    headers, rows_html, opts, table_class="sheet-table", cells_already_html=True
                )
            elif skind == "diagnostics_table":
                headers = ["Observation", "Diagnostic", "Geste immédiat en bio"]
                rows_html = []
                for d in diag_cases:
                    d_href, _ = resolve_internal_href(f'/diagnostic#cas-{d["id"]}', repo, opts)
                    dname = f'<a href="{xml_escape(d_href)}">{xml_escape(d["diagnosis"])}</a>' if d_href else xml_escape(d["diagnosis"])
                    rows_html.append([
                        xml_escape(d["symptom"]),
                        f"<strong>{dname}</strong>",
                        xml_escape(d["action_now"]),
                    ])
                inner = render_table_adaptive(
                    headers, rows_html, opts, table_class="sheet-table", cells_already_html=True
                )

            tip_html = (
                f'<p class="sheet-tip"><strong>{xml_escape(s["tip_label"])} :</strong> {render_inline_md(s["tip"], repo, opts)}</p>'
                if s.get("tip")
                else ""
            )
            sheet_blocks.append(
                f'<article class="sheet-block" id="{xml_escape(s["id"])}">'
                f'<p class="card-kicker">Fiche mémo n° {s["number"]}</p>'
                f'<h2>{xml_escape(s["title"])}</h2>'
                f"{inner}{tip_html}</article>"
            )

        sections.append(
            BookSection(
                filename="annexe-fiches.xhtml",
                anchor_id="annexe-fiches",
                title=f"Les {len(sheets)} fiches mémo de terrain",
                html_body=(
                    f'<section class="annex-section" id="annexe-fiches">'
                    f'<p class="part-kicker">Partie III — Guides pratiques &amp; annexes</p>'
                    f"<h1>Les {len(sheets)} fiches mémo du potager manuel</h1>"
                    f'{"".join(sheet_blocks)}'
                    f"</section>"
                ),
                part_label="Partie III — Guides pratiques & annexes",
                toc_level=1,
                volume_num=3,
            )
        )

        # Bibliographie & ressources
        res_title, res_body = render_static_template_page("ressources.html", repo, img_mgr, opts)
        sections.append(
            BookSection(
                filename="annexe-ressources.xhtml",
                anchor_id="annexe-ressources",
                title=res_title,
                html_body=f'<section class="annex-section" id="annexe-ressources">{res_body}</section>',
                part_label="Partie III — Guides pratiques & annexes",
                toc_level=1,
                volume_num=3,
            )
        )

        # Glossaire scientifique complet
        gloss_entries = sorted(
            repo.glossary_data.get("entries", []),
            key=lambda e: _sort_key_fr(e.get("term", "")),
        )
        gloss_items = []
        cur_letter = None
        for g in gloss_entries:
            letter = _initial_letter_fr(g.get("term", ""))
            if letter != cur_letter:
                cur_letter = letter
                gloss_items.append(f'<h2 class="glossary-letter" id="gloss-{letter}">{letter}</h2>')
            jpg = img_mgr.register(g.get("image", ""))
            img_block = (
                f'<div class="glossary-thumb"><img src="{xml_escape(opts.img_prefix + jpg)}" alt="{xml_escape(g["term"])}"/></div>'
                if jpg
                else ""
            )
            ch_href, _ = resolve_internal_href(f'/cours/{g.get("chapter_slug", "")}', repo, opts)
            ch_ref = (
                f' <a class="glossary-ref" href="{xml_escape(ch_href)}">(Ch. {xml_escape(g["chapter_number"])})</a>'
                if ch_href
                else f' <span class="glossary-ref">(Ch. {xml_escape(g["chapter_number"])})</span>'
            )
            gloss_items.append(
                f'<article class="glossary-entry" id="terme-{xml_escape(g["slug"])}">'
                f"{img_block}"
                f'<h3>{xml_escape(g["term"])} <span class="glossary-cat">· {xml_escape(g["category_label"])}</span></h3>'
                f'<p>{render_inline_md(g["definition"], repo, opts)}{ch_ref}</p>'
                f"</article>"
            )

        sections.append(
            BookSection(
                filename="glossaire.xhtml",
                anchor_id="glossaire",
                title=f"Glossaire scientifique ({len(gloss_entries)} notions)",
                html_body=(
                    f'<section class="glossary-section" id="glossaire">'
                    f'<p class="part-kicker">Partie IV — Référence</p>'
                    f"<h1>Glossaire scientifique du maraîcher bio ({len(gloss_entries)} notions)</h1>"
                    f'<div class="glossary-list">{"".join(gloss_items)}</div>'
                    f"</section>"
                ),
                part_label="Partie IV — Glossaire",
                toc_level=1,
                volume_num=3,
            )
        )

    return sections


def _sort_key_fr(s: str) -> str:
    trans = str.maketrans(
        "àâäáãåçéèêëíìîïñóòôöõøúùûüýÿœæÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕØÚÙÛÜÝŸŒÆ",
        "aaaaaaceeeeiiiinoooooouuuuyyoaAAAAAACEEEEIIIINOOOOOOUUUUYYOA",
    )
    return s.translate(trans).lower()


def _initial_letter_fr(s: str) -> str:
    k = _sort_key_fr(s).strip()
    for ch in k:
        if "a" <= ch <= "z":
            return ch.upper()
    return "#"


# ---------------------------------------------------------------------------
# Feuilles de style : PDF A4 & EPUB 3 (couleur + variante e-ink monochrome)
# ---------------------------------------------------------------------------

def build_pdf_css(fonts_dir: Path, eink: bool = False) -> str:
    eink_overrides = """
    body, h1, h2, h3, h4, a, .callout-title, .callout-attention .callout-title,
    .callout-terrain .callout-title, .part-kicker, .chapter-kicker, .card-kicker { color: #000 !important; }
    .book-cover, .module-opener, .callout, .callout-attention, .callout-terrain,
    .field-mission, .quiz-answers, .card-specs, .card-cal, .sheet-tip, th, .glossary-letter {
      background: #fff !important;
      border-color: #222 !important;
    }
    """ if eink else ""

    return f"""
@font-face {{
  font-family: 'Newsreader';
  src: url('file://{fonts_dir}/newsreader-normal-400-latin.woff2') format('woff2');
  font-weight: 400; font-style: normal;
}}
@font-face {{
  font-family: 'Newsreader';
  src: url('file://{fonts_dir}/newsreader-italic-400-latin.woff2') format('woff2');
  font-weight: 400; font-style: italic;
}}
@font-face {{
  font-family: 'Source Sans 3';
  src: url('file://{fonts_dir}/source-sans-3-normal-400-latin.woff2') format('woff2');
  font-weight: 400; font-style: normal;
}}
@font-face {{
  font-family: 'Source Sans 3';
  src: url('file://{fonts_dir}/source-sans-3-italic-400-latin.woff2') format('woff2');
  font-weight: 400; font-style: italic;
}}

@page {{
  size: A4 portrait;
  margin: 18mm 19mm 19mm 19mm;
  @top-left {{
    content: "L'Atelier du Sol Vivant";
    font-family: 'Newsreader', Georgia, serif;
    font-size: 8pt;
    font-style: italic;
    color: #5b685c;
  }}
  @bottom-center {{
    content: counter(page);
    font-family: 'Source Sans 3', sans-serif;
    font-size: 8.5pt;
    color: #4a554b;
  }}
}}
@page :first {{
  margin: 0;
  @top-left {{ content: none; }}
  @bottom-center {{ content: none; }}
}}

* {{ box-sizing: border-box; }}
body {{
  margin: 0;
  font-family: 'Source Sans 3', sans-serif;
  font-size: 10.2pt;
  line-height: 1.42;
  color: #1c201c;
}}
a {{ color: #1f4b2b; text-decoration: none; }}
a.ext-link {{ text-decoration: underline; text-decoration-style: dotted; }}

.book-cover {{
  width: 210mm;
  height: 297mm;
  padding: 24mm 22mm 20mm 22mm;
  background: #faf7f0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: center;
  break-after: page;
}}
.cover-eyebrow {{ font-size: 9.5pt; letter-spacing: 0.14em; text-transform: uppercase; color: #48634d; margin: 0 0 5mm 0; }}
.book-cover h1 {{ font-family: 'Newsreader', Georgia, serif; font-size: 28pt; line-height: 1.14; color: #1d3c24; margin: 0 0 5mm 0; }}
.cover-subtitle {{ font-family: 'Newsreader', Georgia, serif; font-style: italic; font-size: 12.5pt; line-height: 1.4; color: #3a463c; max-width: 148mm; margin: 0 auto; }}
.cover-art {{ margin: 8mm auto; }}
.cover-art img {{ max-width: 162mm; max-height: 118mm; width: auto; height: auto; border-radius: 2mm; border: 0.5pt solid #d9d2c2; }}
.cover-meta {{ font-size: 9.5pt; color: #556156; border-top: 0.6pt solid #c8c0af; padding-top: 4mm; }}

.book-toc {{ break-after: page; }}
.book-toc h1 {{ font-size: 18pt; margin-bottom: 5mm; }}
.toc-part {{ font-family: 'Newsreader', Georgia, serif; font-size: 11.5pt; font-weight: 700; color: #1f4026; margin: 4mm 0 1.5mm 0; border-bottom: 0.4pt solid #ccd6cc; padding-bottom: 0.8mm; }}
.toc-list {{ list-style: none; padding: 0; margin: 0 0 2mm 0; column-count: 2; column-gap: 8mm; }}
.toc-list li {{ font-size: 8.6pt; line-height: 1.38; margin-bottom: 0.8mm; break-inside: avoid; }}
.toc-list li.toc-lvl-2 {{ font-weight: 700; color: #1f4026; margin-top: 2mm; }}
.toc-list li.toc-lvl-3 {{ padding-left: 3.5mm; }}

.book-section {{ break-before: page; }}
h1, h2, h3, h4 {{ font-family: 'Newsreader', Georgia, serif; color: #1f4026; break-after: avoid; }}
h1 {{ font-size: 18.5pt; line-height: 1.18; margin: 0 0 2.5mm 0; }}
h2 {{ font-size: 13pt; line-height: 1.24; margin: 5mm 0 2mm 0; border-bottom: 0.3pt solid #d8e0d8; padding-bottom: 0.8mm; }}
h3 {{ font-size: 11pt; line-height: 1.28; margin: 3.5mm 0 1.2mm 0; }}
p {{ margin: 0 0 2.5mm 0; text-align: justify; hyphens: auto; }}
ul, ol {{ margin: 0 0 3mm 0; padding-left: 5.5mm; }}
li {{ margin-bottom: 1.1mm; }}
code {{ font-family: monospace; font-size: 9pt; background: #f2f4f2; padding: 0.2mm 1mm; border-radius: 0.8mm; }}
blockquote {{ border-left: 2pt solid #9db29f; margin: 3mm 0; padding: 1mm 3.5mm; color: #364137; font-style: italic; }}
hr {{ border: none; border-top: 0.5pt solid #d0d7d0; margin: 4mm 0; }}

.part-kicker, .chapter-kicker, .card-kicker, .mission-kicker, .eyebrow {{
  font-size: 8pt; text-transform: uppercase; letter-spacing: 0.07em; color: #516855; margin: 0 0 1.2mm 0; text-align: left;
}}
.chapter-subtitle, .section-intro, .section-desc {{ font-style: italic; color: #444d45; font-size: 10.2pt; margin: 0 0 4mm 0; text-align: left; }}
.chapter-header {{ border-bottom: 0.8pt solid #2f5938; padding-bottom: 2.5mm; margin-bottom: 4.5mm; }}

.module-opener {{ background: #faf7f0; border: 0.7pt solid #d8d1c2; border-radius: 2mm; padding: 10mm 9mm; margin-top: 8mm; }}
.module-summary {{ font-size: 10.8pt; line-height: 1.48; color: #2f3830; margin: 3mm 0 6mm 0; }}
.module-toc-box {{ border-top: 0.5pt solid #cfc8b8; padding-top: 4mm; }}
.module-toc-title {{ font-weight: 700; font-size: 9pt; text-transform: uppercase; letter-spacing: 0.06em; color: #4a614e; margin-bottom: 2mm; }}
.module-toc-list {{ margin: 0; padding-left: 5mm; }}
.module-toc-list li {{ margin-bottom: 1.5mm; font-size: 9.8pt; }}

.callout {{ border-left: 2.5pt solid #2f5938; background: #f3f7f3; padding: 2.5mm 3.5mm; margin: 3.5mm 0; break-inside: avoid; font-size: 9.6pt; }}
.callout-attention {{ border-left-color: #9e3d22; background: #fcf3f0; }}
.callout-terrain {{ border-left-color: #8c6618; background: #fbf8ef; }}
.callout-title {{ font-weight: 700; color: #1f4026; margin: 0 0 1.2mm 0; text-align: left; }}
.callout-attention .callout-title {{ color: #8a301a; }}
.callout-terrain .callout-title {{ color: #755310; }}
.callout-body p:last-child, .callout-body ul:last-child {{ margin-bottom: 0; }}

figure.plate-figure, figure.concept-plate {{ margin: 3.5mm auto; text-align: center; break-inside: avoid; }}
figure.plate-figure img, figure.concept-plate img {{ max-width: 138mm; max-height: 92mm; width: auto; height: auto; display: block; margin: 0 auto; border-radius: 1mm; }}
figure.diagram-plate img {{ max-width: 162mm; max-height: 108mm; }}
figure figcaption {{ font-size: 8.6pt; line-height: 1.32; color: #444d45; font-style: italic; margin-top: 1.5mm; text-align: left; }}

.vcard-deck {{ margin: 4mm 0; padding: 3mm 3.5mm; background: #faf7f0; border: 0.5pt solid #d8d1c2; border-radius: 2mm; }}
.vcard-deck-head {{ text-align: center; margin-bottom: 2.5mm; padding-bottom: 1.8mm; border-bottom: 0.4pt solid #d8d1c2; break-after: avoid; }}
.vcard-deck-title {{ font-family: 'Newsreader', Georgia, serif; font-size: 11.2pt; font-weight: 700; color: #1f4026; margin: 0 0 0.6mm 0; text-align: center; }}
.vcard-deck-sub {{ font-style: italic; font-size: 8.6pt; color: #4a534b; margin: 0; text-align: center; }}
.vcard-grid {{ display: grid; grid-template-columns: repeat(2, 1fr); gap: 2.8mm; }}
.vcard-cols-3 .vcard-grid {{ grid-template-columns: repeat(3, 1fr); }}
.vcard {{ background: #fff; border: 0.45pt solid #cfd6cf; border-top: 1.8pt solid #2f5938; border-radius: 1.5mm; overflow: hidden; break-inside: avoid; display: flex; flex-direction: column; }}
.vcard-tone-ochre {{ border-top-color: #9e6b1e; }}
.vcard-tone-slate {{ border-top-color: #3f6789; }}
.vcard-tone-terracotta {{ border-top-color: #a6462b; }}
.vcard-art {{ background: #fff; padding: 2mm 2.5mm 1mm 2.5mm; text-align: center; border-bottom: 0.3pt solid #ece8dc; }}
.vcard-art img {{ max-width: 100%; max-height: 30mm; width: auto; height: auto; display: block; margin: 0 auto; }}
.vcard-content {{ padding: 2mm 2.6mm 2.4mm 2.6mm; font-size: 8.4pt; line-height: 1.32; }}
.vcard-head {{ display: flex; justify-content: space-between; align-items: baseline; gap: 1.5mm; margin-bottom: 0.6mm; }}
.vcard-title {{ font-family: 'Newsreader', Georgia, serif; font-size: 9.8pt; font-weight: 700; color: #1f4026; margin: 0; }}
.vcard-badge {{ font-size: 7pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #2f5938; background: #edf3ed; padding: 0.3mm 1.4mm; border-radius: 1mm; white-space: nowrap; }}
.vcard-meta {{ font-size: 7.8pt; font-style: italic; color: #526054; margin: 0 0 1.4mm 0; text-align: left; }}
.vcard-body ul {{ margin: 0; padding-left: 3.8mm; }}
.vcard-body li {{ margin-bottom: 0.8mm; }}
.vcard-body p {{ margin: 0 0 1mm 0; text-align: left; }}
.vcard-body p:last-child, .vcard-body ul:last-child {{ margin-bottom: 0; }}
.vcard-deck-footer {{ margin-top: 2.5mm; padding: 2mm 2.8mm; background: #f3f7f3; border-left: 2pt solid #2f5938; font-size: 8.5pt; line-height: 1.34; break-inside: avoid; }}
.vcard-deck-footer p {{ margin: 0; text-align: left; }}

.table-wrap {{ margin: 3.2mm 0; }}
table {{ width: 100%; border-collapse: collapse; font-size: 8.8pt; line-height: 1.3; }}
thead {{ display: table-header-group; }}
tr {{ break-inside: avoid; }}
th, td {{ border: 0.4pt solid #c4cdc4; padding: 1.4mm 2mm; text-align: left; vertical-align: top; }}
th {{ background: #ecf2ec; font-weight: 700; color: #1b3821; }}

.field-mission {{ border: 0.8pt solid #2f5938; background: #f6faf6; border-radius: 1.5mm; padding: 3mm 4mm; margin: 4.5mm 0; break-inside: avoid; font-size: 9.5pt; }}
.field-mission h2 {{ font-size: 11.2pt; border: none; margin: 0 0 1.8mm 0; padding: 0; }}
.field-mission ol {{ margin-bottom: 0; }}

.quiz-block {{ margin-top: 5mm; padding-top: 3mm; border-top: 0.8pt dashed #9fb2a1; }}
.quiz-question {{ break-inside: avoid; margin-bottom: 3mm; padding-bottom: 2.2mm; border-bottom: 0.3pt solid #e1e6e1; font-size: 9.4pt; }}
.quiz-prompt {{ margin-bottom: 1.2mm; text-align: left; }}
.quiz-options {{ list-style: none; padding-left: 3mm; margin: 0.8mm 0 0 0; }}
.quiz-options li {{ margin-bottom: 0.7mm; }}
.quiz-figure {{ margin: 1.5mm 0; text-align: left; }}
.quiz-figure img {{ max-width: 72mm; max-height: 44mm; width: auto; height: auto; border-radius: 1mm; }}
.quiz-jump, .quiz-back {{ font-weight: 700; font-size: 9.2pt; margin-top: 2.5mm; text-align: left; }}
.quiz-answers {{ margin-top: 4mm; background: #f8f7f2; border: 0.5pt solid #d4cfc0; border-radius: 1.5mm; padding: 3mm 3.8mm; font-size: 8.8pt; line-height: 1.34; }}
.detached-answer-block {{ margin-bottom: 4mm; break-inside: avoid; }}
.quiz-answers h2, .quiz-answers h3 {{ margin: 0 0 2mm 0; font-size: 10.4pt; border: none; padding: 0; }}
.quiz-answers-list {{ list-style: none; padding: 0; margin: 0; }}
.quiz-answer-item {{ margin-bottom: 2mm; break-inside: avoid; }}
.quiz-answer-item:last-child {{ margin-bottom: 0; }}
.quiz-answer-item p {{ margin: 0 0 0.6mm 0; text-align: left; }}
.quiz-explanation {{ color: #3c473e; }}

.directory-card {{ border: 0.6pt solid #c4cdc4; border-radius: 2mm; padding: 3.5mm 4mm; margin-bottom: 4.5mm; break-inside: avoid; font-size: 9.2pt; line-height: 1.34; }}
.card-top {{ display: flex; gap: 4mm; align-items: flex-start; margin-bottom: 2.2mm; }}
.card-plate {{ flex: 0 0 54mm; }}
.card-plate img {{ width: 54mm; height: auto; border-radius: 1.5mm; display: block; }}
.card-head-meta {{ flex: 1; }}
.directory-card h2, .directory-card h3 {{ margin: 0 0 1mm 0; font-size: 12.5pt; border: none; padding: 0; }}
.latin-sub {{ font-weight: 400; font-style: italic; font-size: 9pt; color: #526054; }}
.card-lead {{ margin: 0 0 1.4mm 0; text-align: left; }}
.card-cal {{ font-size: 8.2pt; background: #edf3ed; padding: 1.2mm 2mm; border-radius: 1mm; margin: 0; text-align: left; }}
.card-specs {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.2mm 3mm; background: #f6f8f6; padding: 2mm 2.5mm; margin: 2mm 0; font-size: 8.4pt; border-radius: 1mm; }}
.spec-label {{ display: block; font-size: 7.4pt; font-weight: 700; text-transform: uppercase; color: #526455; }}
.spec-wide {{ grid-column: 1 / -1; }}
.card-notes p {{ margin: 0 0 1.2mm 0; text-align: left; }}
.card-notes p:last-child {{ margin-bottom: 0; }}
.card-ref {{ margin: 1.5mm 0 0 0; font-size: 8.2pt; color: #2f5938; text-align: right; }}

.month-card, .science-card, .trap-card, .budget-card, .ressource-card {{ border: 0.5pt solid #cfd6cf; border-radius: 1.5mm; padding: 3mm 3.8mm; margin-bottom: 3.5mm; break-inside: avoid; }}
.sheet-block {{ break-before: page; margin-bottom: 4mm; }}
.sheet-block:first-of-type {{ break-before: auto; }}
.sheet-tip {{ background: #f5f8f5; border-left: 2pt solid #2f5938; padding: 2mm 3mm; font-size: 9pt; margin-top: 2.5mm; }}
.concept-category-head {{ display: flex; gap: 3mm; align-items: baseline; margin: 4mm 0 2.5mm 0; }}
.concept-cat-roman {{ font-family: 'Newsreader', serif; font-size: 16pt; font-weight: 700; color: #2f5938; }}
.science-num {{ display: inline-block; font-weight: 700; color: #2f5938; margin-right: 2mm; }}
.concept-card-head {{ display: flex; align-items: baseline; gap: 1.5mm; margin-bottom: 1.5mm; }}
.concept-card-head h3 {{ margin: 0; }}
.diag-cat-title {{ margin-top: 5mm; }}

.glossary-list {{ column-count: 2; column-gap: 7mm; }}
.glossary-letter {{ column-span: all; font-size: 13pt; background: #edf3ed; padding: 1mm 2.5mm; margin: 3.5mm 0 2mm 0; border: none; border-radius: 1mm; }}
.glossary-entry {{ break-inside: avoid; margin-bottom: 3mm; padding-bottom: 2.2mm; border-bottom: 0.3pt solid #dde2dd; font-size: 8.8pt; line-height: 1.34; }}
.glossary-entry h3 {{ margin: 0 0 0.6mm 0; font-size: 9.8pt; }}
.glossary-cat {{ font-weight: 400; font-size: 7.8pt; color: #566859; }}
.glossary-entry p {{ margin: 0; text-align: left; }}
.glossary-thumb {{ float: right; width: 25mm; margin: 0 0 1.2mm 2.2mm; }}
.glossary-thumb img {{ width: 100%; height: auto; border-radius: 1mm; display: block; }}
.glossary-entry::after {{ content: ""; display: table; clear: both; }}
.glossary-ref {{ font-size: 8pt; color: #2f5938; }}
{eink_overrides}
"""


def build_epub_css(eink: bool = False) -> str:
    eink_block = """
/* Mode e-ink noir & blanc : bordures franches, pas de fonds pastel boueux */
h1, h2, h3, h4, a, .callout-title, .callout-attention .callout-title,
.part-kicker, .chapter-kicker, .card-kicker, .spec-label { color: inherit; }
.module-opener, .callout, .callout-attention, .callout-terrain,
.field-mission, .quiz-answers, .card-cal, .card-specs, .glossary-letter,
.epub-row-card, .vcard-deck, .vcard, .vcard-art, .vcard-badge, .vcard-deck-footer, th {
  background-color: transparent;
  border-color: #333;
}
.callout, .callout-attention, .callout-terrain {
  border-top: 1px solid #666;
  border-right: 1px solid #666;
  border-bottom: 1px solid #666;
  border-left: 4px solid #000;
}
.glossary-letter { border-bottom: 2px solid #000; }
.quiz-jump a, .quiz-back a { border-color: #000; }
""" if eink else ""

    return f"""@charset "UTF-8";
body {{
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.5;
  margin: 0;
  padding: 0 0.4em;
}}
h1, h2, h3, h4 {{
  font-family: Georgia, serif;
  line-height: 1.22;
  color: #1f4026;
  page-break-after: avoid;
  break-after: avoid;
}}
h1 {{ font-size: 1.6em; margin: 0.4em 0 0.35em 0; }}
h2 {{ font-size: 1.24em; margin: 1.2em 0 0.45em 0; border-bottom: 1px solid #d5ddd5; padding-bottom: 0.15em; }}
h3 {{ font-size: 1.06em; margin: 1em 0 0.3em 0; }}
p {{ margin: 0 0 0.65em 0; }}
ul, ol {{ margin: 0 0 0.75em 0; padding-left: 1.35em; }}
li {{ margin-bottom: 0.3em; }}
a {{ color: #1f4b2b; }}
a.gloss-noteref {{
  text-decoration: none;
  border-bottom: 1px dotted currentColor;
  color: inherit;
}}
code {{ font-family: monospace; font-size: 0.9em; }}
blockquote {{ border-left: 3px solid #9db29f; margin: 0.7em 0; padding: 0.2em 0.8em; font-style: italic; }}
hr {{ border: none; border-top: 1px solid #d0d7d0; margin: 1em 0; }}

.part-kicker, .chapter-kicker, .card-kicker, .mission-kicker, .eyebrow {{
  font-family: sans-serif;
  font-size: 0.78em;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #516855;
  margin: 0 0 0.25em 0;
}}
.chapter-subtitle, .section-intro, .section-desc {{ font-style: italic; margin: 0 0 0.9em 0; }}
.chapter-header {{ border-bottom: 2px solid #2f5938; padding-bottom: 0.5em; margin-bottom: 1em; }}

.module-opener {{ padding: 1em; border: 1px solid #c9c3b4; background-color: #faf7f0; }}
.module-toc-title {{ font-family: sans-serif; font-weight: bold; font-size: 0.85em; text-transform: uppercase; }}

.callout {{
  border-left: 4px solid #2f5938;
  background-color: #f3f7f3;
  padding: 0.6em 0.85em;
  margin: 0.9em 0;
  page-break-inside: avoid;
}}
.callout-attention {{ border-left-color: #9e3d22; background-color: #fcf3f0; }}
.callout-terrain {{ border-left-color: #8c6618; background-color: #fbf8ef; }}
.callout-title {{ font-family: sans-serif; font-weight: bold; margin: 0 0 0.35em 0; color: #1f4026; }}
.callout-attention .callout-title {{ color: #8a301a; }}

figure {{ margin: 0.9em 0; text-align: center; page-break-inside: avoid; }}
img {{ max-width: 100%; height: auto; }}
figcaption {{ font-size: 0.86em; font-style: italic; margin-top: 0.35em; text-align: left; }}

.vcard-deck {{ margin: 1em 0; }}
.vcard-deck-head {{ margin-bottom: 0.55em; padding-bottom: 0.3em; border-bottom: 1px solid #d5ddd5; }}
.vcard-deck-title {{ font-family: sans-serif; font-weight: bold; font-size: 1.02em; color: #1f4026; margin: 0 0 0.15em 0; }}
.vcard-deck-sub {{ font-style: italic; font-size: 0.88em; margin: 0; }}
.vcard {{ border: 1px solid #c4cdc4; border-left: 3px solid #2f5938; padding: 0.55em 0.7em; margin-bottom: 0.7em; page-break-inside: avoid; }}
.vcard-tone-ochre {{ border-left-color: #9e6b1e; }}
.vcard-tone-slate {{ border-left-color: #3f6789; }}
.vcard-tone-terracotta {{ border-left-color: #a6462b; }}
.vcard-art {{ text-align: center; margin-bottom: 0.4em; }}
.vcard-art img {{ max-width: 72%; max-height: 11em; width: auto; height: auto; }}
.vcard-title {{ font-family: sans-serif; font-size: 0.98em; font-weight: bold; margin: 0 0 0.15em 0; color: #1f4026; }}
.vcard-badge {{ display: inline-block; font-family: sans-serif; font-size: 0.76em; font-weight: bold; padding: 0.08em 0.45em; border: 1px solid #9db29f; margin-bottom: 0.25em; }}
.vcard-meta {{ font-style: italic; font-size: 0.86em; margin: 0 0 0.35em 0; }}
.vcard-body {{ font-size: 0.92em; }}
.vcard-body ul {{ margin: 0.2em 0 0 0; }}
.vcard-deck-footer {{ border-left: 3px solid #2f5938; background-color: #f3f7f3; padding: 0.45em 0.7em; margin-top: 0.4em; font-size: 0.9em; page-break-inside: avoid; }}

/* Tableaux compacts (<= 3 colonnes) */
.table-wrap {{ margin: 0.8em 0; }}
table {{ width: 100%; border-collapse: collapse; font-size: 0.86em; font-family: sans-serif; }}
th, td {{ border: 1px solid #c4cdc4; padding: 0.35em 0.45em; text-align: left; vertical-align: top; }}
th {{ background-color: #ecf2ec; font-weight: bold; }}

/* Tableaux larges (>= 4 colonnes) transformés en cartes empilées pour écran 6" */
.epub-table-cards {{ margin: 0.85em 0; }}
.epub-row-card {{
  border: 1px solid #c4cdc4;
  border-left: 3px solid #2f5938;
  padding: 0.5em 0.7em;
  margin-bottom: 0.65em;
  page-break-inside: avoid;
  font-size: 0.9em;
}}
.epub-row-title {{
  font-family: sans-serif;
  font-weight: bold;
  font-size: 1em;
  margin: 0 0 0.3em 0;
}}
.epub-row-field {{
  margin: 0 0 0.22em 0;
  line-height: 1.38;
}}
.epub-row-field:last-child {{ margin-bottom: 0; }}

.field-mission {{
  border: 1.5px solid #2f5938;
  background-color: #f6faf6;
  padding: 0.7em 0.9em;
  margin: 1.1em 0;
  page-break-inside: avoid;
}}
.field-mission h2 {{ border: none; margin: 0 0 0.4em 0; font-size: 1.12em; }}

.quiz-block {{ margin-top: 1.4em; padding-top: 0.8em; border-top: 1px dashed #9fb2a1; }}
.quiz-question {{ margin-bottom: 0.9em; padding-bottom: 0.6em; border-bottom: 1px solid #e1e6e1; page-break-inside: avoid; }}
.quiz-options {{ list-style: none; padding-left: 0.8em; }}
.quiz-jump, .quiz-back {{
  font-family: sans-serif;
  font-weight: bold;
  margin: 0.9em 0 0.4em 0;
}}
.quiz-jump a, .quiz-back a {{
  display: inline-block;
  padding: 0.35em 0.75em;
  border: 1px solid #2f5938;
  text-decoration: none;
}}
.quiz-answers {{
  margin-top: 1.1em;
  padding: 0.7em 0.9em;
  border: 1px solid #d4cfc0;
  background-color: #f8f7f2;
  font-size: 0.92em;
}}
.detached-answer-block {{ margin-bottom: 1.3em; page-break-inside: avoid; }}
.detached-answer-block h2 {{ margin-top: 0; font-size: 1.12em; }}
.quiz-answers-list {{ list-style: none; padding-left: 0; }}
.quiz-answer-item {{ margin-bottom: 0.7em; }}

/* Notes de lexique de fin de chapitre (infobulles natives EPUB 3) */
.chapter-footnotes {{
  margin-top: 1.6em;
  padding-top: 0.7em;
  border-top: 1px solid #ccd5cc;
  font-size: 0.86em;
}}
.footnotes-heading {{ font-size: 1em; border: none; margin: 0 0 0.5em 0; }}
.gloss-footnote {{ margin: 0 0 0.5em 0; page-break-inside: avoid; }}
.gloss-footnote p {{ margin: 0; line-height: 1.38; }}
.fn-back, .fn-gloss-link {{ font-family: sans-serif; font-size: 0.9em; text-decoration: none; }}

.directory-card, .month-card, .science-card, .sheet-block, .ressource-card {{
  border: 1px solid #c4cdc4;
  padding: 0.75em 0.9em;
  margin: 0 0 1.2em 0;
}}
.card-plate {{ text-align: center; margin-bottom: 0.6em; }}
.card-plate img {{ max-width: 100%; max-height: 260px; width: auto; height: auto; }}
.latin-sub {{ font-weight: normal; font-style: italic; font-size: 0.85em; }}
.card-cal {{ font-family: sans-serif; font-size: 0.86em; background-color: #edf3ed; padding: 0.35em 0.5em; }}
.card-specs {{ font-family: sans-serif; font-size: 0.86em; background-color: #f6f8f6; padding: 0.5em 0.65em; margin: 0.6em 0; }}
.card-specs div {{ margin-bottom: 0.25em; }}
.spec-label {{ font-weight: bold; color: #36503b; }}
.card-ref {{ font-family: sans-serif; font-size: 0.85em; text-align: right; margin-bottom: 0; }}

.glossary-letter {{ background-color: #edf3ed; padding: 0.2em 0.5em; border: none; margin-top: 1em; }}
.glossary-entry {{ border-bottom: 1px solid #dde2dd; padding-bottom: 0.6em; margin-bottom: 0.7em; page-break-inside: avoid; }}
.glossary-entry h3 {{ margin: 0 0 0.2em 0; font-size: 1.02em; }}
.glossary-cat {{ font-family: sans-serif; font-weight: normal; font-size: 0.8em; color: #566859; }}
.glossary-thumb {{ text-align: center; margin: 0.35em 0; }}
.glossary-thumb img {{ max-width: 180px; height: auto; }}

.cover-page {{ text-align: center; padding: 1em 0.5em; }}
.cover-page img {{ max-width: 100%; max-height: 75vh; height: auto; }}
{eink_block}
"""


# ---------------------------------------------------------------------------
# Génération de couverture & d'archive EPUB 3 (+ NCX)
# ---------------------------------------------------------------------------

def generate_cover_image(
    hero_src: Path,
    dst: Path,
    title: str,
    subtitle: str,
    edition_label: str,
    eink: bool = False,
) -> None:
    if Image is None or not hero_src.exists():
        return
    W, H = 1200, 1600
    bg_col = (255, 255, 255) if eink else (250, 247, 240)
    border_col = (40, 40, 40) if eink else (196, 189, 173)
    border_inner = (130, 130, 130) if eink else (218, 212, 198)
    title_col = (0, 0, 0) if eink else (29, 60, 36)
    eyebrow_col = (50, 50, 50) if eink else (72, 99, 77)
    sub_col = (35, 35, 35) if eink else (65, 76, 67)

    canvas = Image.new("RGB", (W, H), bg_col)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle([38, 38, W - 38, H - 38], outline=border_col, width=3)
    draw.rectangle([50, 50, W - 50, H - 50], outline=border_inner, width=1)

    with Image.open(hero_src) as im:
        rgb = im.convert("RGB")
        target_w = W - 160
        target_h = round(rgb.height * (target_w / rgb.width))
        rgb = rgb.resize((target_w, target_h), Image.Resampling.LANCZOS)
        if eink:
            g = ImageOps.grayscale(rgb)
            g = ImageOps.autocontrast(g, cutoff=(0.4, 2.0))
            g = ImageEnhance.Contrast(g).enhance(1.16)
            rgb = g.convert("RGB")
        y_img = (H - target_h) // 2 + 65
        canvas.paste(rgb, (80, y_img))
        draw.rectangle([79, y_img - 1, 80 + target_w, y_img + target_h], outline=border_col, width=2)

    font_paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
    ]
    font_reg = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf",
    ]
    title_font = sub_font = small_font = None
    for fp in font_paths:
        if Path(fp).exists():
            title_font = ImageFont.truetype(fp, 56 if len(title) > 26 else 64)
            break
    for fp in font_reg:
        if Path(fp).exists():
            sub_font = ImageFont.truetype(fp, 30)
            small_font = ImageFont.truetype(fp, 24)
            break
    title_font = title_font or ImageFont.load_default()
    sub_font = sub_font or ImageFont.load_default()
    small_font = small_font or ImageFont.load_default()

    draw.text((W // 2, 110), "COURS COMPLET DE MARAÎCHAGE BIOLOGIQUE MANUEL", fill=eyebrow_col, font=small_font, anchor="mm")

    # Titre sur 1 ou 2 lignes si nécessaire
    if len(title) > 30 and "—" in title:
        t1, t2 = [p.strip() for p in title.split("—", 1)]
        draw.text((W // 2, 195), t1, fill=title_col, font=title_font, anchor="mm")
        draw.text((W // 2, 265), t2, fill=title_col, font=sub_font, anchor="mm")
        y_sub = 335
    else:
        draw.text((W // 2, 210), title, fill=title_col, font=title_font, anchor="mm")
        y_sub = 305

    words = subtitle.split()
    lines, cur = [], []
    for w in words:
        if len(" ".join(cur + [w])) > 54:
            lines.append(" ".join(cur))
            cur = [w]
        else:
            cur.append(w)
    if cur:
        lines.append(" ".join(cur))
    for line in lines[:3]:
        draw.text((W // 2, y_sub), line, fill=sub_col, font=sub_font, anchor="mm")
        y_sub += 42

    year = dt.date.today().year
    draw.text((W // 2, H - 115), f"{edition_label} • {year}", fill=sub_col, font=small_font, anchor="mm")
    draw.text((W // 2, H - 78), "maraichage.johanbaskovec.fr", fill=eyebrow_col, font=small_font, anchor="mm")

    if eink:
        canvas = ImageOps.grayscale(canvas)
    canvas.save(dst, "JPEG", quality=84, optimize=True, progressive=True)


def wrap_xhtml(title: str, body: str, css_href: str = "styles.css") -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        "<!DOCTYPE html>\n"
        f'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="{BOOK_LANG}" lang="{BOOK_LANG}">\n'
        "<head>\n"
        '  <meta charset="utf-8"/>\n'
        f"  <title>{xml_escape(title)}</title>\n"
        f'  <link rel="stylesheet" type="text/css" href="{css_href}"/>\n'
        "</head>\n"
        f"<body>\n{body}\n</body>\n"
        "</html>\n"
    )


def build_epub(
    repo: RepoContent,
    sections: list[BookSection],
    img_mgr: ImageManager,
    out_epub: Path,
    work_dir: Path,
    vol: VolumeSpec,
    eink: bool = False,
) -> dict:
    book_uuid = f"urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL, SITE_ORIGIN + '/book' + vol.slug_suffix + ('-eink' if eink else ''))}"
    modified = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    img_files = img_mgr.build_all()

    cover_jpg_path = work_dir / "cover.jpg"
    has_cover = False
    hero_src = repo.img_dir / "hero-potager.webp"
    edition_label = "Édition liseuse N&B" if eink else "Édition complète illustrée"
    if img_mgr.include_images and hero_src.exists() and Image is not None:
        generate_cover_image(hero_src, cover_jpg_path, vol.title, vol.subtitle, edition_label, eink=eink)
        has_cover = cover_jpg_path.exists()

    nav_ol = _build_nested_nav_ol(sections)
    nav_xhtml = wrap_xhtml(
        "Table des matières",
        f'<nav epub:type="toc" id="toc"><h1>Table des matières</h1>{nav_ol}</nav>',
    )
    ncx_xml = _build_ncx(book_uuid, vol.title, sections)

    if has_cover:
        cover_body = (
            '<div class="cover-page">'
            f'<img src="images/cover.jpg" alt="Couverture — {xml_escape(vol.title)}"/>'
            "</div>"
        )
    else:
        cover_body = (
            '<div class="cover-page">'
            f"<h1>{xml_escape(vol.title)}</h1>"
            f'<p class="chapter-subtitle">{xml_escape(vol.subtitle)}</p>'
            f"<p>{xml_escape(SITE_ORIGIN)}</p>"
            "</div>"
        )
    cover_xhtml = wrap_xhtml(vol.title, cover_body)

    manifest_items = [
        '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
        '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
        '<item id="css" href="styles.css" media-type="text/css"/>',
        '<item id="cover-page" href="cover.xhtml" media-type="application/xhtml+xml"/>',
    ]
    if has_cover:
        manifest_items.append(
            '<item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>'
        )
    spine_items = ['<itemref idref="cover-page"/>', '<itemref idref="nav"/>']

    for idx, sec in enumerate(sections, 1):
        item_id = f"sec-{idx:03d}"
        manifest_items.append(
            f'<item id="{item_id}" href="{xml_escape(sec.filename)}" media-type="application/xhtml+xml"/>'
        )
        spine_items.append(f'<itemref idref="{item_id}"/>')

    for idx, jpg_name in enumerate(sorted(img_files.keys()), 1):
        manifest_items.append(
            f'<item id="img-{idx:04d}" href="images/{xml_escape(jpg_name)}" media-type="image/jpeg"/>'
        )

    cover_meta = '<meta name="cover" content="cover-image"/>' if has_cover else ""
    series_meta = ""
    if vol.series_name and vol.number > 0:
        series_meta = (
            f'\n    <meta property="belongs-to-collection" id="series">{xml_escape(vol.series_name)}</meta>'
            f'\n    <meta refines="#series" property="collection-type">series</meta>'
            f'\n    <meta refines="#series" property="group-position">{vol.number}</meta>'
        )

    opf_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="{BOOK_LANG}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">{book_uuid}</dc:identifier>
    <dc:title>{xml_escape(vol.title)}</dc:title>
    <dc:creator>{xml_escape(BOOK_AUTHOR)}</dc:creator>
    <dc:language>{BOOK_LANG}</dc:language>
    <dc:description>{xml_escape(vol.subtitle)}</dc:description>
    <dc:source>{SITE_ORIGIN}</dc:source>
    <meta property="dcterms:modified">{modified}</meta>
    {cover_meta}{series_meta}
  </metadata>
  <manifest>
    {chr(10).join("    " + x for x in manifest_items)}
  </manifest>
  <spine toc="ncx">
    {chr(10).join("    " + x for x in spine_items)}
  </spine>
</package>
"""

    container_xml = """<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
"""

    ET.fromstring(container_xml.encode("utf-8"))
    ET.fromstring(opf_xml.encode("utf-8"))
    ET.fromstring(nav_xhtml.encode("utf-8"))
    ET.fromstring(ncx_xml.encode("utf-8"))
    ET.fromstring(cover_xhtml.encode("utf-8"))

    out_epub.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_epub, "w") as zf:
        zf.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        zf.writestr("META-INF/container.xml", container_xml, compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/content.opf", opf_xml, compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/toc.ncx", ncx_xml, compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/nav.xhtml", nav_xhtml, compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/styles.css", build_epub_css(eink=eink), compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/cover.xhtml", cover_xhtml, compress_type=zipfile.ZIP_DEFLATED)

        for sec in sections:
            doc = wrap_xhtml(sec.title, sec.html_body)
            try:
                ET.fromstring(doc.encode("utf-8"))
            except ET.ParseError as err:
                raise RuntimeError(f"XHTML invalide dans {sec.filename} : {err}") from err
            zf.writestr(f"OEBPS/{sec.filename}", doc, compress_type=zipfile.ZIP_DEFLATED)

        if has_cover:
            zf.write(cover_jpg_path, "OEBPS/images/cover.jpg", compress_type=zipfile.ZIP_STORED)

        for jpg_name, path in sorted(img_files.items()):
            zf.write(path, f"OEBPS/images/{jpg_name}", compress_type=zipfile.ZIP_STORED)

    return {
        "path": out_epub,
        "size_mb": out_epub.stat().st_size / (1024 * 1024),
        "sections": len(sections),
        "images": len(img_files) + (1 if has_cover else 0),
    }


def _build_nested_nav_ol(sections: list[BookSection]) -> str:
    out = ["<ol>"]
    in_mod = False
    for sec in sections:
        if sec.toc_level == 2:
            if in_mod:
                out.append("</ol></li>")
            out.append(f'<li><a href="{xml_escape(sec.filename)}">{xml_escape(sec.title)}</a><ol>')
            in_mod = True
        elif sec.toc_level == 3 and in_mod:
            out.append(f'<li><a href="{xml_escape(sec.filename)}">{xml_escape(sec.title)}</a></li>')
        else:
            if in_mod:
                out.append("</ol></li>")
                in_mod = False
            out.append(f'<li><a href="{xml_escape(sec.filename)}">{xml_escape(sec.title)}</a></li>')
    if in_mod:
        out.append("</ol></li>")
    out.append("</ol>")
    return "\n".join(out)


def _build_ncx(book_uuid: str, title: str, sections: list[BookSection]) -> str:
    play_order = 1
    nav_points: list[str] = []
    i = 0
    while i < len(sections):
        sec = sections[i]
        if sec.toc_level == 2:
            mod_order = play_order
            play_order += 1
            children = []
            j = i + 1
            while j < len(sections) and sections[j].toc_level == 3:
                ch = sections[j]
                children.append(
                    f'<navPoint id="np-{play_order}" playOrder="{play_order}">'
                    f"<navLabel><text>{xml_escape(ch.title)}</text></navLabel>"
                    f'<content src="{xml_escape(ch.filename)}"/>'
                    f"</navPoint>"
                )
                play_order += 1
                j += 1
            nav_points.append(
                f'<navPoint id="np-{mod_order}" playOrder="{mod_order}">'
                f"<navLabel><text>{xml_escape(sec.title)}</text></navLabel>"
                f'<content src="{xml_escape(sec.filename)}"/>'
                f'{"".join(children)}'
                f"</navPoint>"
            )
            i = j
        else:
            nav_points.append(
                f'<navPoint id="np-{play_order}" playOrder="{play_order}">'
                f"<navLabel><text>{xml_escape(sec.title)}</text></navLabel>"
                f'<content src="{xml_escape(sec.filename)}"/>'
                f"</navPoint>"
            )
            play_order += 1
            i += 1

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="{book_uuid}"/>
    <meta name="dtb:depth" content="2"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>{xml_escape(title)}</text></docTitle>
  <navMap>
    {chr(10).join("    " + np for np in nav_points)}
  </navMap>
</ncx>
"""


# ---------------------------------------------------------------------------
# Génération du PDF A4
# ---------------------------------------------------------------------------

def find_chrome_binary() -> str:
    for name in ("google-chrome", "chromium", "chromium-browser", "chrome"):
        found = shutil.which(name)
        if found:
            return found
    mac_chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    if Path(mac_chrome).exists():
        return mac_chrome
    raise RuntimeError(
        "Aucun navigateur Chrome/Chromium trouvé sur PATH pour générer le PDF. "
        "Installez google-chrome ou chromium, ou utilisez --format epub."
    )


def build_pdf(
    repo: RepoContent,
    sections: list[BookSection],
    img_mgr: ImageManager,
    out_pdf: Path,
    work_dir: Path,
    vol: VolumeSpec,
    eink: bool = False,
) -> dict:
    hero_jpg = img_mgr.register("hero-potager.webp")
    img_files = img_mgr.build_all()

    hero_html = (
        f'<div class="cover-art"><img src="images/{xml_escape(hero_jpg)}" alt="Potager maraîcher bio"/></div>'
        if hero_jpg
        else ""
    )
    today_fr = dt.date.today().strftime("%d/%m/%Y")
    meta_summary = _volume_meta_summary(repo, vol.number)

    cover_html = f"""
    <section class="book-cover">
      <div>
        <p class="cover-eyebrow">Cours complet de maraîchage biologique manuel</p>
        <h1>{xml_escape(vol.title)}</h1>
        <p class="cover-subtitle">{xml_escape(vol.subtitle)}</p>
      </div>
      {hero_html}
      <div class="cover-meta">
        <p>{meta_summary}</p>
        <p>Édition générée le {today_fr} — {SITE_ORIGIN}</p>
      </div>
    </section>
    """

    toc_chunks = ['<section class="book-toc"><h1>Table des matières</h1>']
    cur_part = None
    in_ul = False
    for sec in sections:
        if sec.part_label != cur_part:
            if in_ul:
                toc_chunks.append("</ul>")
                in_ul = False
            cur_part = sec.part_label
            toc_chunks.append(f'<p class="toc-part">{xml_escape(cur_part)}</p><ul class="toc-list">')
            in_ul = True
        toc_chunks.append(
            f'<li class="toc-lvl-{sec.toc_level}"><a href="#{xml_escape(sec.anchor_id)}">{xml_escape(sec.title)}</a></li>'
        )
    if in_ul:
        toc_chunks.append("</ul>")
    toc_chunks.append("</section>")
    toc_html = "\n".join(toc_chunks)

    body_chunks = [cover_html, toc_html]
    for sec in sections:
        body_chunks.append(f'<div class="book-section">{sec.html_body}</div>')

    full_html = (
        '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8"/>\n'
        f"<title>{xml_escape(vol.title)}</title>\n"
        f"<style>{build_pdf_css(repo.fonts_dir, eink=eink)}</style>\n"
        "</head>\n<body>\n"
        + "\n".join(body_chunks)
        + "\n</body>\n</html>\n"
    )

    html_path = work_dir / "book.html"
    html_path.write_text(full_html, encoding="utf-8")

    chrome = find_chrome_binary()
    out_pdf.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        chrome,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--run-all-compositor-stages-before-draw",
        "--generate-pdf-document-outline",
        "--no-pdf-header-footer",
        f"--print-to-pdf={out_pdf}",
        f"file://{html_path}",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not out_pdf.exists():
        raise RuntimeError(f"Échec du rendu PDF via {chrome} :\n{res.stderr}")

    pdf_bytes = out_pdf.read_bytes()
    pages = len(re.findall(rb"/Type\s*/Page(?![a-zA-Z])", pdf_bytes))
    return {
        "path": out_pdf,
        "size_mb": len(pdf_bytes) / (1024 * 1024),
        "pages": pages,
        "images": len(img_files),
    }


def _volume_meta_summary(repo: RepoContent, vol_num: int) -> str:
    nb_chap = len(repo.published_chapter_slugs)
    nb_crops = len(repo.crops_data.get("crops", []))
    nb_fruits = len(repo.fruits_data.get("fruits", []))
    nb_animals = len(repo.animals_data.get("animals", []))
    nb_wild = len(repo.wild_plants_data.get("wild_plants", []))
    nb_gloss = len(repo.glossary_data.get("entries", []))
    nb_diag = len(repo.diagnostics_data.get("cases", []))
    nb_sheets = len(repo.sheets_data.get("sheets", []))

    if vol_num == 1:
        return f"<strong>Tome 1</strong> · <strong>{nb_chap} chapitres</strong> · Missions terrain, contrôles de connaissances &amp; corrigés"
    if vol_num == 2:
        return f"<strong>Tome 2</strong> · <strong>{nb_crops} légumes</strong> · <strong>{nb_fruits} fruits</strong> · <strong>{nb_animals} animaux</strong> · <strong>{nb_wild} plantes sauvages</strong> · <strong>{nb_diag} diagnostics terrain</strong>"
    if vol_num == 3:
        return f"<strong>Tome 3</strong> · Premiers gestes &amp; sciences · Calendrier 12 mois · <strong>{nb_sheets} fiches mémo</strong> · <strong>{nb_gloss} notions de glossaire</strong>"
    return (
        f"<strong>{nb_chap} chapitres</strong> · <strong>{nb_crops} légumes</strong> · "
        f"<strong>{nb_fruits} fruits</strong> · <strong>{nb_animals} animaux</strong> · "
        f"<strong>{nb_wild} plantes sauvages</strong> · <strong>{nb_gloss} notions de glossaire</strong> · Annexes &amp; corrigés"
    )


def get_volume_specs(repo: RepoContent, split: bool) -> list[VolumeSpec]:
    base_title = repo.course.get("title", "L'Atelier du Sol Vivant")
    base_sub = repo.course.get("subtitle", "")
    if not split:
        return [VolumeSpec(number=0, slug_suffix="", title=base_title, subtitle=base_sub)]
    return [
        VolumeSpec(
            number=1,
            slug_suffix="-tome-1-cours",
            title=f"{base_title} — Tome 1 : Le cours complet",
            subtitle=base_sub,
            series_name=base_title,
        ),
        VolumeSpec(
            number=2,
            slug_suffix="-tome-2-repertoires",
            title=f"{base_title} — Tome 2 : Plantes, animaux & diagnostic",
            subtitle="Répertoires illustrés des légumes, fruits, animaux, plantes sauvages utiles et SOS Diagnostic terrain.",
            series_name=base_title,
        ),
        VolumeSpec(
            number=3,
            slug_suffix="-tome-3-guides-glossaire",
            title=f"{base_title} — Tome 3 : Guides, fiches mémo & glossaire",
            subtitle="Premiers gestes, bases de physique-chimie, calendrier mensuel, fiches mémo, bibliographie et glossaire scientifique.",
            series_name=base_title,
        ),
    ]


# ---------------------------------------------------------------------------
# CLI principale
# ---------------------------------------------------------------------------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Génère les versions livre (PDF A4 et EPUB 3) de L'Atelier du Sol Vivant."
    )
    parser.add_argument("--format", choices=("all", "pdf", "epub"), default="all", help="Format(s) à générer (défaut : all).")
    parser.add_argument("--out-dir", type=Path, default=None, help="Dossier de sortie (défaut : <racine_repo>/dist).")
    parser.add_argument("--basename", default="atelier-du-sol-vivant", help="Nom de base des fichiers générés.")
    parser.add_argument("--split-volumes", action="store_true", help="Découper le livre en coffret de 3 tomes indépendants.")
    parser.add_argument("--eink", action="store_true", help="Mode liseuse noir & blanc (images en niveaux de gris contrastés, CSS monochrome).")
    parser.add_argument("--no-images", action="store_true", help="Générer sans illustrations (version texte seul).")
    parser.add_argument("--no-quizzes", action="store_true", help="Ne pas inclure les contrôles de connaissances ni leurs corrigés.")
    parser.add_argument("--inline-answers", action="store_true", help="Dans l'EPUB, placer les corrigés juste sous les questions (au lieu de corriges.xhtml).")
    parser.add_argument("--detached-answers-pdf", action="store_true", help="Dans le PDF, regrouper aussi les corrigés dans une section dédiée.")
    parser.add_argument("--no-glossary-popups", action="store_true", help="Désactiver les infobulles natives EPUB 3 de glossaire dans les chapitres.")
    parser.add_argument("--keep-tables", action="store_true", help="Conserver tous les tableaux en <table> dans l'EPUB (sans conversion en cartes empilées).")
    parser.add_argument("--epub-max-width", type=int, default=None, help="Largeur max JPEG dans l'EPUB (défaut : 1000 couleur, 800 en --eink).")
    parser.add_argument("--epub-quality", type=int, default=None, help="Qualité JPEG EPUB (défaut : 80 couleur, 74 en --eink).")
    parser.add_argument("--pdf-max-width", type=int, default=1250, help="Largeur max JPEG dans le PDF (défaut : 1250).")
    parser.add_argument("--pdf-quality", type=int, default=82, help="Qualité JPEG PDF (défaut : 82).")
    parser.add_argument("--cache-dir", type=Path, default=None, help="Cache JPEG persistant (défaut : <out-dir>/.img-cache).")

    args = parser.parse_args(argv)
    repo_root = Path(__file__).resolve().parent.parent
    out_dir = (args.out_dir or (repo_root / "dist")).resolve()
    cache_dir = (args.cache_dir or (out_dir / ".img-cache")).resolve()

    include_images = not args.no_images
    include_quizzes = not args.no_quizzes
    epub_max_w = args.epub_max_width if args.epub_max_width is not None else (800 if args.eink else 1000)
    epub_qual = args.epub_quality if args.epub_quality is not None else (74 if args.eink else 80)

    t_start = time.time()
    print(f"Chargement du contenu depuis {repo_root} ...")
    repo = RepoContent(repo_root)
    print(
        f"  -> {len(repo.published_chapter_slugs)} chapitres, "
        f"{len(repo.crops_data.get('crops', []))} légumes, "
        f"{len(repo.fruits_data.get('fruits', []))} fruits, "
        f"{len(repo.animals_data.get('animals', []))} animaux, "
        f"{len(repo.wild_plants_data.get('wild_plants', []))} plantes sauvages, "
        f"{len(repo.glossary_data.get('entries', []))} notions de glossaire, "
        f"{len(repo.diagnostics_data.get('cases', []))} diagnostics, "
        f"{len(repo.sheets_data.get('sheets', []))} fiches mémo."
    )

    mode_suffix = ("-sans-images" if args.no_images else "") + ("-eink" if args.eink else "")
    volumes = get_volume_specs(repo, split=args.split_volumes)

    with tempfile.TemporaryDirectory(prefix="atelier-book-") as tmp_str:
        tmp = Path(tmp_str)

        if args.format in ("all", "epub"):
            epub_detached = not args.inline_answers
            vol_files_map = repo.volume_file_sets(include_quizzes, epub_detached) if args.split_volumes else {}
            for vol in volumes:
                t0 = time.time()
                work = tmp / f"epub-v{vol.number}"
                work.mkdir()
                img_mgr = ImageManager(
                    repo.img_dir,
                    work,
                    max_width=epub_max_w,
                    quality=epub_qual,
                    include_images=include_images,
                    eink=args.eink,
                    cache_dir=cache_dir,
                )
                opts = BuildOptions(
                    mode="epub",
                    img_prefix="images/",
                    include_images=include_images,
                    include_quizzes=include_quizzes,
                    detached_answers=epub_detached,
                    glossary_popups=not args.no_glossary_popups,
                    compact_tables=not args.keep_tables,
                    eink=args.eink,
                    active_files=vol_files_map.get(vol.number) if args.split_volumes else None,
                )
                sections = build_sections(
                    repo, img_mgr, opts, volume_filter=(vol.number if args.split_volumes else None)
                )
                out_epub = out_dir / f"{args.basename}{vol.slug_suffix}{mode_suffix}.epub"
                info = build_epub(repo, sections, img_mgr, out_epub, work, vol, eink=args.eink)
                print(
                    f"[EPUB] {info['path']} "
                    f"({info['size_mb']:.1f} Mo, {info['sections']} sections, {info['images']} images) "
                    f"en {time.time() - t0:.1f}s"
                )

        if args.format in ("all", "pdf"):
            pdf_detached = args.detached_answers_pdf
            vol_files_map = repo.volume_file_sets(include_quizzes, pdf_detached) if args.split_volumes else {}
            for vol in volumes:
                t0 = time.time()
                work = tmp / f"pdf-v{vol.number}"
                work.mkdir()
                img_mgr = ImageManager(
                    repo.img_dir,
                    work,
                    max_width=args.pdf_max_width,
                    quality=args.pdf_quality,
                    include_images=include_images,
                    eink=args.eink,
                    cache_dir=cache_dir,
                )
                opts = BuildOptions(
                    mode="pdf",
                    img_prefix="images/",
                    include_images=include_images,
                    include_quizzes=include_quizzes,
                    detached_answers=pdf_detached,
                    glossary_popups=False,
                    compact_tables=False,
                    eink=args.eink,
                    active_files=vol_files_map.get(vol.number) if args.split_volumes else None,
                )
                sections = build_sections(
                    repo, img_mgr, opts, volume_filter=(vol.number if args.split_volumes else None)
                )
                out_pdf = out_dir / f"{args.basename}{vol.slug_suffix}{mode_suffix}.pdf"
                info = build_pdf(repo, sections, img_mgr, out_pdf, work, vol, eink=args.eink)
                print(
                    f"[PDF]  {info['path']} "
                    f"({info['pages']} pages A4, {info['size_mb']:.1f} Mo, {info['images']} images) "
                    f"en {time.time() - t0:.1f}s"
                )

    print(f"Terminé en {time.time() - t_start:.1f}s.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
