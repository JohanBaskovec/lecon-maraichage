# Working on `lecon-maraichage` (L'Atelier du Sol Vivant)

All-in-one Rust web application (`maraichage.johanbaskovec.fr`) teaching manual organic market gardening in French from absolute beginner to autonomous micro-farming, with rich scientific explanations, Delachaux & Niestlé / Deyrolle botanical watercolor plates (both silent and French-annotated didactic charts), interactive JS workshops, 15-min field missions, visual quizzes, a 12-month capstone simulator, and account/localStorage progress tracking.

Read `docs/STYLE_GUIDE.md` before generating any illustration or writing a chapter.

## Canonical Gemini Illustration Prompts (NEVER deviate from this style)

Every illustration added to `static/img/*.webp` MUST match the French naturalist watercolor identity (`#FAF7F0` textured paper, fine sepia-charcoal ink linework, warm earthy palette):

- **Silent botanical plates** (portraits, species, symptoms, quiz visuals — keep text-free so they never spoil visual quizzes):
  > `Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [Detailed, botanically and mechanically accurate scene description]. Subject framed generously to fill the canvas cleanly with minimal clean cream paper breathing room (#FAF7F0) and no excessive empty margins on any edge. Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame.`

- **Course chapters — Native HTML illustrated cards (`:::cartes`) vs. Spatial Hybrid Plates (`assets/schemas/`)**:
  - **Rule 1 — No title, subtitle, or externalizable text inside images (ALL chapters & glossary plates)**: Never bake a title, subtitle, caption, pure prose, comparison table, bulleted list, or multi-card grid into an image file whenever that text can live in HTML outside the image (`@titre`/`@soustitre`, card `titre`/`meta`, `<figcaption>`, surrounding Markdown, or glossary card text). Putting text in HTML makes it selectable, responsive on mobile/tablet, dark-mode native, clickable (inter-chapter links + automatic inline glossary tooltips), and eliminates duplication with Markdown prose. Even on unified spatial diagrams (`{{schema:...}}`), keep **only strictly spatial labels** anchored to a point, arrow, ruler, or axis — **never** include a top title/subtitle banner inside the image.
  - **Rule 2 — Always split multi-part / multi-step / multi-panel images into separate files (chapters ONLY)**: **Never combine 2+ distinct parts, panels, steps, stages, or comparisons (left-to-right strips, 2×2 grids, chronological sequences, before/after views) into a single image file** — it shrinks every illustration and becomes unreadable on mobile! Even when individual sub-panels contain arrows, rulers, or leader lines (e.g., Bêche vs Grelinette, Profondeur vs Drainage, 3-step CAH, 4-step Occultation, 4-year Rotation), split them into **separate standalone image files** (`static/img/carte-*.webp`) inside a native `:::cartes` HTML deck, with each part's title and explanation in HTML, so they sit side-by-side on desktop and stack vertically at full width on mobile.
  - **Rule 3 — No unnecessary empty margins on ANY side (all 4 edges, ALL illustrations)**: Never leave large empty cream/white margins on the top, bottom, left, or right of any image (`:::cartes`, `{{figure:...}}`, `{{schema:...}}`, or glossary plates) — empty margins shrink the subject and make images tiny and hard to read on mobile! Always **tightly crop all 4 edges** (~90–95 % ink/content fill, ~8–16 px breathing margin max) before saving `.webp`, and size every canvas compactly around its artwork instead of forcing a fixed `16:9` box with dead space.
  - **Glossary rule (`static/img/glossaire-*.webp`)**: The glossary (`/glossaire`) keeps **one single self-contained 3:2 plate per entry** (do **not** split into `:::cartes` HTML cards), rendered **as a 100 % silent Delachaux & Niestlé watercolor by default — zero embedded text, zero titles, zero text boxes, and zero prose baked into the image** whenever text is not strictly required. Only allow minimal spatial symbols, axes, or pure chemical/physical formulas (e.g. pH scale, molecular diagram) when strictly indispensable to visual comprehension, and always crop tightly on all 4 edges.
  - **Do NOT update the EPUB/PDF exporter (`scripts/export_book.py`)**: We are not using the book exporter for now — do not maintain or modify `scripts/export_book.py` when adding directives, chapters, or illustrations.
  - **Case A — Multi-part / multi-step / comparison illustrations → Native HTML `:::cartes` directive**:
    - Use `:::cartes id=<id> cols=2` (for 2 or 4 cards) or `cols=3` (for 3 cards) with `@titre`, `@soustitre`, `---`-separated cards (`image`, `alt`, `titre`, `meta`, `badge`, `ton: ochre|forest|slate|terracotta` + Markdown body), optional `===` footer, and closing `:::`.
    - Slice or render **tightly cropped sub-images** (`static/img/carte-*.webp`) normalized to pure `#FFFFFF` paper (for seamless `mix-blend-mode: multiply` on light cards and warm `#f3eee2` dark-mode insets), with ~90–95 % ink fill (~10 px margin on all 4 edges) and **no baked-in titles**, at **uniform scale within each deck** so they display generously on both mobile and tablet.
    - Replace any duplicated Markdown table/list right beside the old plate so the `:::cartes` deck is the single source of truth; delete obsolete `static/img/schema-<id>.webp` and `assets/schemas/<id>/` and update `tests/integration.rs` + sequential `Schéma X.N` numbering in `src/diagrams.rs`.
    - Supported in `src/content.rs` (`render_visual_cards_block`), `static/css/parts/05-new-features-dark.css`, and `static/css/print.css`.
  - **Case B — Single unified spatial diagrams (one indivisible scene with arrows, leader lines, maps, graphs) → Hybrid Silent Watercolor + Vector SVG (`assets/schemas/<id>/`)**:
    1. **Never bake text, arrows, numbers, rulers, or symbols into AI-generated pixels.** Generate ONLY the **silent watercolor artwork** with the Silent Botanical Plate prompt above (`Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame`).
    2. **Keep ONLY strictly spatial annotations inside the plate** — leader lines + dots, arrows, rulers, axes, and short point-anchored tags (1–4 words). **Do NOT add an overall title/subtitle header or bottom prose/protocol boxes inside the image** — titles, captions, detailed explanations, lists, and links belong in HTML outside the image (`<figcaption>` or surrounding Markdown). Size `<body data-width="..." data-height="...">` compactly around the artwork with **minimal margins on all 4 sides** (top, bottom, left, right) so labels stay large and legible on mobile.
    3. **Compose in editable SVG/HTML** (`assets/schemas/<id>/base.webp` + `plate.html`) using local fonts (`static/fonts/newsreader-*.woff2`, `static/fonts/source-sans-3-*.woff2`), warm sepia-charcoal ink (`#2D241C`), earthy accents (`#3D6B44`, `#A63F2B`, `#B67A22`), and `mix-blend-mode: multiply`.
    4. **Render deterministically to `static/img/schema-<id>.webp`** using `python3 scripts/render_schema_plate.py <id>` (or `--all`), which renders at `2×` HiDPI via Playwright/Chromium, auto-normalizes paper corners via `{{IMG:base.webp}}`, and downsamples cleanly (`quality = 84`, `method = 6`).
    - *(Legacy fallback — only when editing an older pre-existing plate that has no silent base AND requires changing drawn artwork, or when a text label sits over dense watercolor washes)*: edit via `ImagePaths` in the classic Deyrolle style, or patch text over plain `#FAF7F0` cream margins programmatically when only a label changes.

Key rules:
- **Always inspect every generated or rendered image** for French spelling/accents, zero externalizable titles/prose baked into the pixels, leader-line accuracy (no crossing boxes, dots landing cleanly on the target), crisp legibility, **tight 4-edge cropping** (never leave unnecessary empty top, bottom, left, or right margins on `{{figure:...}}`, `{{schema:...}}`, `:::cartes`, or glossary images — they shrink the artwork on mobile!), and botanical & mechanical accuracy (e.g. a French grelinette has NO middle wooden crossbar between the two tall vertical handles; carrots have conical orange taproots; beetroot glomerules sprout 2–4 red stems).
- **Keep quiz-target images text-free** whenever a quiz asks the learner to identify the subject.
- **Always convert to `.webp`** in `static/img/` (`max_w = 1400` for wide plates, `1100` for standard plates, `900` for `/legumes` crop portraits, `quality = 84`, `method = 6`). Every `.webp` in `static/img/` must be referenced by the catalog (validated by `tests/integration.rs`); keep editable hybrid source files outside `static/img/` (in `assets/schemas/<id>/`).
- **Add generous illustrations**: whenever a chapter describes a visual gesture, biological structure, insect, plant symptom, or tool usage, generate a dedicated plate right beside it.

## Content & Writing Conventions

- Language: **French**, accessible to complete beginners who have never touched soil, while giving rigorous, concrete **scientific explanations** (soil chemistry, minerals, plant anatomy, photosynthesis, seed physiology, physics/aerodynamics, lactofermentation microbiology).
- Chemistry & units in Markdown: use **Unicode** (`CO₂`, `O₂`, `H₂O`, `Ca²⁺`, `NH₄⁺`, `NO₃⁻`, `K⁺`, `Mg²⁺`, `°C`, `×`), never raw LaTeX `$...$` (there is no KaTeX parser in the web app).
- Chapter directives supported by `src/content.rs` (substituted *after* `pulldown-cmark` so raw HTML is never escaped):
  - `{{figure:name.webp|Planche N — Légende...|Texte alternatif}}` (keep `Planche N` numbered sequentially within each chapter)
  - `{{svg:diagram-id}}` / `{{schema:diagram-id}}` (registered in `src/diagrams.rs` as Deyrolle annotated watercolor plates with accessible transcription)
  - `:::cartes id=<id> cols=2|3` ... `:::` (native HTML responsive card decks with silent watercolor vignettes `static/img/carte-*.webp`, `@titre`/`@soustitre`, `---` cards, optional `===` footer)
  - `{{widget:widget-id|Titre}}` (ES module in `static/js/`, loaded in `templates/chapter.html`, registered in `content/course.toml` under `[[modules.chapters.exercises]]`)
  - Callouts: `:::retenir Titre`, `:::terrain Titre`, `:::attention Titre` ... `:::`

## Git, CI & Deployment Conventions

- Work directly on `main` (unless asked otherwise). There is no `dev` branch: every push to `main` runs `.github/workflows/build.yml`, publishes `build.tar.gz` + `version.txt` to the `main-build` release with Sigstore provenance on `refs/heads/main`, and the VPS `dev-update` / `deploy-live maraichage` scripts fetch and verify it directly.
- Before pushing, always verify:
  1. `cargo fmt --check`
  2. `cargo clippy --all-targets -- -D warnings`
  3. `cargo test`
  4. `node --test tests/js/agronomy.test.mjs`
- If a push from an automated token does not trigger `build.yml` automatically, run `gh workflow run build.yml -R JohanBaskovec/lecon-maraichage --ref main`.
