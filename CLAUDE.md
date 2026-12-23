# Working on `lecon-maraichage` (L'Atelier du Sol Vivant)

All-in-one Rust web application (`maraichage.johanbaskovec.fr`) teaching manual organic market gardening in French for absolute beginners, with rich scientific explanations, botanical watercolor plates, crisp French SVG diagrams, interactive JS workshops, quizzes, and account/localStorage progress tracking.

Read `docs/STYLE_GUIDE.md` before generating any illustration, writing a chapter, or creating an SVG diagram.

## Canonical Gemini Illustration Prompt (NEVER deviate from this style)

Every illustration added to `static/img/*.webp` MUST use this exact framing so the entire course looks illustrated by the same French naturalist artist:

> `Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [Detailed, botanically and mechanically accurate scene description]. Generous clean cream paper margins (#FAF7F0). Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame.`

Key rules:
- **Never put text, labels, numbers, or arrows inside Gemini-generated images** — put all French labels in hand-crafted inline SVGs (`src/diagrams.rs`) or captions (`{{figure:...}}`).
- **Always inspect generated images for botanical & mechanical accuracy** before keeping them (e.g. a French grelinette has NO middle wooden crossbar between the two tall vertical handles; carrots have conical orange taproots; beetroot glomerules sprout 2–4 red stems).
- **Always convert to `.webp`** in `static/img/` (`max_w = 1100` for `4:3`, `1400` for `16:9`, `quality = 84`, `method = 6`) and add every new `.webp` filename to `tests/integration.rs`.
- **Add generous illustrations**: whenever a chapter describes a visual gesture, biological structure, insect, plant symptom, or tool usage, generate a dedicated plate right beside it.

## Content & Writing Conventions

- Language: **French**, accessible to complete beginners who have never touched soil, while giving rigorous, concrete **scientific explanations** (soil chemistry, minerals, plant anatomy, photosynthesis, seed physiology, physics/aerodynamics).
- Chemistry & units in Markdown: use **Unicode** (`CO₂`, `O₂`, `H₂O`, `Ca²⁺`, `NH₄⁺`, `NO₃⁻`, `K⁺`, `Mg²⁺`, `°C`, `×`), never raw LaTeX `$...$` (there is no KaTeX parser in the web app).
- Chapter directives supported by `src/content.rs` (substituted *after* `pulldown-cmark` so raw HTML/SVG is never escaped):
  - `{{figure:name.webp|Planche N — Légende...|Texte alternatif}}` (keep `Planche N` numbered sequentially within each chapter)
  - `{{svg:diagram-id}}` (registered in `src/diagrams.rs`)
  - `{{widget:widget-id|Titre}}` (ES module in `static/js/`, loaded in `templates/chapter.html`, registered in `content/course.toml` under `[[modules.chapters.exercises]]`)
  - Callouts: `:::retenir Titre`, `:::terrain Titre`, `:::attention Titre` ... `:::`

## Git, CI & Deployment Conventions

- Work directly on `main` (unless asked otherwise), keeping `dev` fast-forwarded to `main` (`git branch -f dev main && git push origin main dev`) because the VPS `dev-update` / `deploy-live maraichage` scripts verify Sigstore provenance built from `.github/workflows/dev.yml` on `refs/heads/dev`.
- Before pushing, always verify:
  1. `cargo fmt --check`
  2. `cargo clippy --all-targets -- -D warnings`
  3. `cargo test`
- If a push from an automated token does not trigger `dev.yml` automatically, run `gh workflow run dev.yml -R JohanBaskovec/lecon-maraichage --ref dev`.
