# Guide de style — L'Atelier du Sol Vivant

Ce guide fige l'identité visuelle, éditoriale et technique du cours afin que chaque nouveau chapitre ajouté dans 3 mois ou 2 ans s'intègre comme s'il avait été dessiné et rédigé le même jour.

---

## 1. Illustrations aquarelles naturalistes (Gemini)

Le cours utilise **deux familles cohérentes** d'illustrations aquarelles, toutes peintes sur le même papier crème (`#FAF7F0`) dans le style **Delachaux & Niestlé / planches scolaires Deyrolle** :

### Règles impératives d'ergonomie mobile & d'intégration HTML
1. **Zéro titre ni texte externalisable dans le fichier image (chapitres ET glossaire)** : ne jamais graver de titre, sous-titre, légende, boîte de texte, tableau, liste à puces ou paragraphe explicatif dans une image s'il peut vivre en HTML à l'extérieur (`@titre`/`@soustitre`, `titre`/`meta` d'une carte `:::cartes`, `<figcaption>`, texte Markdown ou définition de carte glossaire). Pour le **glossaire** (`static/img/glossaire-*.webp`), on conserve **1 planche autonome au format 3:2** (jamais découpée en `:::cartes`), **100 % aquarelle muette par défaut** (zéro texte incrusté si ce n'est pas strictement nécessaire — n'autoriser que les symboles, axes ou formules chimiques/physiques indispensables à la compréhension visuelle). Même sur un schéma spatial unique (`{{schema:...}}`), ne conserver **que les annotations strictement spatiales** (traits de rappel, flèches, règles graduées, axes, repères courts de 1–4 mots) — **jamais** de bandeau de titre général dans l'image.
2. **Séparer systématiquement les images en plusieurs parties** *(chapitres uniquement)* : ne jamais regrouper 2 parties ou plus (étapes chronologiques, comparaisons avant/après, bandes horizontales, grilles 2×2) dans un seul fichier image. Chaque partie doit avoir **son propre fichier image recadré serré** (`static/img/carte-*.webp`) avec **son propre titre et texte en HTML** via la directive native `:::cartes id=<id> cols=2|3` (côte à côte sur ordinateur, empilé pleine largeur sur mobile).
3. **Aucune marge vide inutile (sur les 4 côtés)** *(toutes les images : `:::cartes`, `{{figure:...}}`, `{{schema:...}}` et glossaire)* : les marges vides en haut, en bas, à gauche ou à droite rapetissent le dessin et le rendent illisible sur mobile. Recadrer **systématiquement au plus près du sujet sur les 4 bords** (~90–95 % de remplissage utile, ~8–16 px de respiration maximum) avant l'export `.webp`, et adapter le ratio du canevas au dessin au lieu d'imposer un cadre `16:9` vide.

### A. Planches muettes (portraits, gestes, espèces, vignettes `:::cartes`, visuels de quiz)
Utilisées pour les portraits de légumes, insectes, symptômes, vignettes de cartes ou gestes qui peuvent aussi être réutilisés dans les contrôles de connaissances (sans révéler la réponse) :

```text
Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [DESCRIPTION PRÉCISE DE LA SCÈNE : cadrage, espèces, gestes, détails anatomiques ou mécaniques exacts]. Soft natural daylight, subtle watercolor pigment edges, subject framed generously to fill the canvas with minimal clean cream paper breathing room (#FAF7F0) and no excessive empty margins on any edge. Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame.
```

### B. Cartes illustrées HTML (`:::cartes`) pour toute figure en plusieurs parties ou étapes
Dès qu'une explication comporte plusieurs panneaux, étapes ou comparaisons (ex. occultation en 4 étapes, rotation sur 4 ans, bêche vs grelinette, 3 étapes du CAH) :
- Découper ou générer **un fichier image autonome par partie** (`static/img/carte-<nom>.webp`), sans titre gravé dans l'image, fond papier normalisé en blanc pur (`#FFFFFF`) pour un fondu invisible via `mix-blend-mode: multiply`, recadrage serré sur les 4 bords (~90–95 % de remplissage, ~10 px de marge) et échelle cohérente au sein d'un même jeu de cartes.
- Mettre le titre général (`@titre`), le sous-titre (`@soustitre`), les titres/badges/textes de chaque partie et l'éventuelle synthèse (`===`) en **HTML/Markdown natif** dans un bloc `:::cartes id=<id> cols=2` (pour 2 ou 4 cartes) ou `cols=3` (pour 3 cartes).

### C. Schémas spatiaux uniques annotés (aquarelle muette + SVG vectoriel)
Réservés uniquement aux **scènes spatiales indivisibles** (coupe de sol graduée, carte de terrain, anatomie fléchée, courbe/graphique) où les repères pointent directement sur le dessin :

1. **Base aquarelle 100 % muette** : générer uniquement le dessin avec le prompt muet (section A ci-dessus), sans texte ni marges vides excessives.
2. **Calque vectoriel rééditable (`assets/schemas/<id>/`)** : poser **uniquement les annotations strictement spatiales** (traits de rappel, flèches, règles graduées, axes, courts repères de 1–4 mots et symboles `✓`, `✗`, `⚠`) en HTML/SVG avec les polices locales du site (`Newsreader` + `Source Sans 3`), encre sépia (`#2D241C`), vert forêt (`#3D6B44`), terre cuite (`#A63F2B`) et ocre (`#B67A22`). **Ne jamais inclure de bandeau titre/sous-titre ni d'encadré de prose** dans le schéma (ils vont dans `<figcaption>` ou le texte Markdown). Normaliser le fond crème de l'aquarelle en blanc pur puis l'incruster avec `mix-blend-mode: multiply` sur le papier `#FAF7F0`.
3. **Export WebP déterministe et compact** : ajuster `<body data-width="..." data-height="...">` au plus près du contenu (sans marges vides sur aucun des 4 côtés), rendre via `python3 scripts/render_schema_plate.py <id>` à `2×` HiDPI puis exporter dans `static/img/schema-<id>.webp` (`quality=84, method=6`).

*(Méthode historique conservée uniquement si l'on retouche une ancienne planche sans base muette nécessitant de redessiner un élément graphique :)*

```text
Classic French naturalist educational wall chart (planche scolaire Deyrolle / Delachaux & Niestlé) rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [DESCRIPTION DÉTAILLÉE DE LA SCÈNE ET DES ÉLÉMENTS SCIENTIFIQUES]. Fine sepia-charcoal ink pointer lines ending in tiny dots with crisp, perfectly spelled classic French serif labels in dark sepia (#332920), terracotta (#8C3B2B) for warnings, and forest green (#2F5938) for good practices: [LISTE EXACTE DES LIBELLÉS SPATIAUX COURTS EN FRANÇAIS]. Strictly no overall title header, no bottom prose box, compact framing with minimal clean cream paper margins (#FAF7F0) on all 4 sides, no outer box frame, warm earthy palette (sage green, terracotta, golden ochre, burnt umber, muted steel grey). Perfectly spelled French accents and scientific symbols, sharp legible serif typography, no watermark.
```

### Choix du format & ratio d'aspect
- **Multi-parties / étapes / comparaisons** : **toujours `:::cartes`** (vignettes individuelles recadrées serré sur les 4 bords, jamais de bandeau `16:9` unique).
- **Scène panoramique indivisible** (coupe large de jardin, carte d'observation) : ratio adapté au contenu (jusqu'à `16:9` si le sujet l'occupe réellement sans bandes vides).
- **Coupes de sol, gros plans de gestes, portraits botaniques** : ratio compact (`4:3`, carré ou adapté au sujet après recadrage serré).

### Palette & intégration CSS
- Fond papier du site : `#FAF7F0` (`--paper`).
- Toutes les planches sont rendues dans `.plate-figure img` et `.vcard-art img` avec `mix-blend-mode: multiply` (en mode clair), ce qui fond automatiquement le fond papier dans la page sans aucun cadre rectangulaire visible. En mode lecture du soir (`dark`), elles s'affichent proprement sur une carte papier adoucie.

### Contrôle qualité systématique avant intégration
1. **Inspection visuelle obligatoire** : vérifier chaque image générée pour s'assurer qu'il n'y a **aucune faute d'orthographe ni d'accent** (`é`, `è`, `ê`, `à`, `ç`, `œ`, `CO₂`, `NH₄⁺`) sur les repères spatiaux, **aucun titre ni texte externalisable** gravé dans l'image, et **zéro texte parasite** sur les planches muettes.
2. **Recadrage serré (mobile-first)** : vérifier l'absence de marges vides inutiles en haut, en bas, à gauche et à droite (~90–95 % de contenu utile) et vérifier que toute figure en plusieurs parties est bien découpée en fichiers individuels (`:::cartes`).
3. **Lisibilité mobile & accessibilité** : garder des libellés spatiaux courts (1–4 mots) bien contrastés ; reprendre systématiquement le contenu complet dans `alt` et la `<figcaption>` (ou dans le corps HTML des cartes `:::cartes`).
4. **Exactitude botanique et mécanique** :
   - *Grelinette* : deux grands manches droits en frêne reliés **uniquement** à la barre d'appui en acier au bas des 4 ou 5 dents — **jamais** de barreau horizontal en bois entre les manches.
   - *Racines & espèces* : vérifier la morphologie réelle (carotte = racine pivotante orange conique ; haricot = feuilles trifoliées + nodosités ; betterave = glomérule liégeux donnant 2–4 tiges rouges).
5. **Optimisation WebP** dans `static/img/<nom-kebab>.webp` :
   - Largeur max : `1400 px` pour les panoramas, `1100 px` pour les planches standards, `900 px` pour les portraits `/legumes`.
   - Qualité WebP : `84`, `method=6` (via Python `PIL`).
   - Vérifier que chaque `.webp` est référencé (test anti-orphelin dans `tests/integration.rs`).

```python
from PIL import Image

im = Image.open(src).convert("RGB")
if im.width > max_w:
    h = round(im.height * (max_w / im.width))
    im = im.resize((max_w, h), Image.Resampling.LANCZOS)
im.save(dst, "WEBP", quality=84, method=6)
```

---

## 2. Registre des schémas didactiques (`src/diagrams.rs`)

Les directives `{{svg:<id>}}` (ou `{{schema:<id>}}`) s'appuient sur le registre `src/diagrams.rs`, qui associe chaque identifiant à sa **planche aquarelle annotée** (`static/img/schema-<id>.webp`), sa légende (`<figcaption>`), son attribut `alt` complet et sa transcription accessible dépliable. Tous les schémas sont ainsi automatiquement vérifiés au démarrage, dotés de `width`/`height` anti-CLS, zoomables via la lightbox et mis en cache hors-ligne.

---

## 3. Ligne éditoriale & scientifique

- **Public** : débutants absolus n'ayant jamais jardiné, mais curieux de comprendre **le pourquoi scientifique** (minéraux de la roche-mère, complexe argilo-humique, photosynthèse, xylème/phloème, rapport C/N, capillarité, aérodynamique, microbiologie de la lactofermentation, écologie des insectes), jusqu'à l'autonomie complète et au micro-maraîchage manuel.
- **Ton** : chaleureux, concret, précis, sans jargon gratuit (chaque terme technique est expliqué dès sa première apparition par une image du quotidien).
- **Typographie chimique** : utiliser Unicode (`CO₂`, `O₂`, `H₂O`, `Ca²⁺`, `NH₄⁺`, `NO₃⁻`, `K⁺`, `Mg²⁺`, `°C`, `×`, `« … »`), jamais de syntaxe LaTeX `$...$`.
- **Densité visuelle** : illustrer systématiquement chaque geste, outil, symptôme foliaire, insecte ou structure biologique abordé (viser 2 à 5 planches + 1–2 schémas didactiques aquarelles + 1 atelier interactif JS + 1 mission terrain 15 min par chapitre).

---

## 4. Ateliers interactifs JS, missions terrain & contrôles

- Modules ES natifs dans `static/js/widget-<nom>.js` (zéro bundler npm).
- Chaque atelier inclut un **mini-défi concret** qui appelle `recordExerciseComplete("<exercise-id>", {...})` depuis `static/js/app.js` (fonctionne hors connexion via `localStorage` et synchronisé en SQLite si connecté).
- Chaque chapitre se termine par une **Mission terrain de 15 min** (cochable et consignable en 1 clic dans le journal de terrain) et un contrôle TOML (`content/chapters/<slug>.quiz.toml`) de 5 questions variées (`choice`, `boolean`, `order`) enrichi d'illustrations d'identification.
