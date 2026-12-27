# Working on `lecon-maraichage` (L'Atelier du Sol Vivant)

All-in-one Rust web application (`maraichage.johanbaskovec.fr`) teaching manual organic market gardening in French from absolute beginner to autonomous micro-farming, with rich scientific explanations, Delachaux & Niestlé / Deyrolle botanical watercolor plates (both silent and French-annotated didactic charts), interactive JS workshops, 15-min field missions, visual quizzes, a 12-month capstone simulator, and account/localStorage progress tracking.

Read `docs/STYLE_GUIDE.md` before generating any illustration or writing a chapter.

## Canonical Gemini Illustration Prompts (NEVER deviate from this style)

Every illustration added to `static/img/*.webp` MUST match the French naturalist watercolor identity (`#FAF7F0` textured paper, fine sepia-charcoal ink linework, warm earthy palette):

- **Silent botanical plates** (portraits, species, symptoms, quiz visuals — keep text-free so they never spoil visual quizzes):
  > `Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [Detailed, botanically and mechanically accurate scene description]. Generous clean cream paper margins (#FAF7F0). Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame.`

- **Annotated didactic plates (NEW DEFAULT — Hybrid Silent Watercolor + Vector SVG)** (for all **new** didactic charts registered in `src/diagrams.rs` and any future text/arrow/symbol corrections, without needing to migrate existing plates):
  1. **Never bake text, arrows, numbers, rulers, or symbols into AI-generated pixels.** Generate ONLY the **silent watercolor artwork** with the Silent Botanical Plate prompt above (`Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame`), leaving generous `#FAF7F0` paper margins around the drawn subjects for external labels.
  2. **Compose all text, leader lines, arrows, rulers, badges, and symbols in editable SVG/HTML** (stored under `assets/schemas/<id>/` alongside the silent base image, e.g. `base.webp` + `plate.html` or `plate.svg`) using the site's local fonts (`static/fonts/newsreader-*.woff2` and `static/fonts/source-sans-3-*.woff2`), warm sepia-charcoal ink (`#2D241C`), earthy accents (forest green `#3D6B44`, terracotta `#A63F2B`, ochre `#B67A22`), and `mix-blend-mode: multiply` after normalizing the artwork's paper corner tint to pure white so it blends 100% seamlessly onto `#FAF7F0`.
  3. **Render deterministically to `static/img/schema-<id>.webp`** using `python3 scripts/render_schema_plate.py <id>` (or `--all`), which opens `assets/schemas/<id>/plate.html` via Playwright/Chromium at `2×` HiDPI, expands `{{FONTS_CSS}}` and `{{IMG:base.webp}}` (auto-normalizing paper corners), and downsamples to `1344×756` (16:9) or `1100×825` (4:3) (`quality = 84`, `method = 6`). That way, any future correction to a number, date, legal threshold, or French wording takes 2 seconds in source text with zero AI regeneration, zero accent typos, and zero change to the Rust app or PDF/EPUB exporter.
  - *(Legacy fallback — only when editing an older pre-existing plate that has no silent base AND requires changing drawn artwork, or when a text label sits over dense watercolor washes)*: edit via `ImagePaths` in the classic Deyrolle style, or patch text over plain `#FAF7F0` cream margins programmatically when only a label changes.

Key rules:
- **Always inspect every generated or rendered image** for French spelling/accents, leader-line accuracy (no crossing boxes, dots landing cleanly on the target), crisp legibility, and botanical & mechanical accuracy (e.g. a French grelinette has NO middle wooden crossbar between the two tall vertical handles; carrots have conical orange taproots; beetroot glomerules sprout 2–4 red stems).
- **Keep quiz-target images text-free** whenever a quiz asks the learner to identify the subject.
- **Always convert to `.webp`** in `static/img/` (`max_w = 1400` for `16:9`, `1100` for `4:3`, `900` for `/legumes` crop portraits, `quality = 84`, `method = 6`). Every `.webp` in `static/img/` must be referenced by the catalog (validated by `tests/integration.rs`); keep editable hybrid source files outside `static/img/` (in `assets/schemas/<id>/`).
- **Add generous illustrations**: whenever a chapter describes a visual gesture, biological structure, insect, plant symptom, or tool usage, generate a dedicated plate right beside it.

## Content & Writing Conventions

- Language: **French**, accessible to complete beginners who have never touched soil, while giving rigorous, concrete **scientific explanations** (soil chemistry, minerals, plant anatomy, photosynthesis, seed physiology, physics/aerodynamics, lactofermentation microbiology).
- Chemistry & units in Markdown: use **Unicode** (`CO₂`, `O₂`, `H₂O`, `Ca²⁺`, `NH₄⁺`, `NO₃⁻`, `K⁺`, `Mg²⁺`, `°C`, `×`), never raw LaTeX `$...$` (there is no KaTeX parser in the web app).
- Chapter directives supported by `src/content.rs` (substituted *after* `pulldown-cmark` so raw HTML is never escaped):
  - `{{figure:name.webp|Planche N — Légende...|Texte alternatif}}` (keep `Planche N` numbered sequentially within each chapter)
  - `{{svg:diagram-id}}` / `{{schema:diagram-id}}` (registered in `src/diagrams.rs` as Deyrolle annotated watercolor plates with accessible transcription)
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
