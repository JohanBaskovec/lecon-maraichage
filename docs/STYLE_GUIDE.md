# Guide de style — L'Atelier du Sol Vivant

Ce guide fige l'identité visuelle, éditoriale et technique du cours afin que chaque nouveau chapitre ajouté dans 3 mois ou 2 ans s'intègre comme s'il avait été dessiné et rédigé le même jour.

---

## 1. Illustrations aquarelles naturalistes (Gemini)

Le cours utilise **deux familles cohérentes** d'illustrations aquarelles, toutes peintes sur le même papier crème (`#FAF7F0`) dans le style **Delachaux & Niestlé / planches scolaires Deyrolle** :

### A. Planches muettes (portraits, gestes, espèces, visuels de quiz)
Utilisées pour les portraits de légumes, insectes, symptômes ou gestes qui peuvent aussi être réutilisés dans les contrôles de connaissances (sans révéler la réponse) :

```text
Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [DESCRIPTION PRÉCISE DE LA SCÈNE : cadrage, espèces, gestes, détails anatomiques ou mécaniques exacts]. Soft natural daylight, subtle watercolor pigment edges, generous clean cream paper margins (#FAF7F0). Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame.
```

### B. Planches didactiques annotées en français (schémas scientifiques & planches anatomiques)
Remplacent entièrement les anciens schémas SVG : dessin aquarelle naturaliste + flèches fines à l'encre sépia + typographie sérif française courte et lisible (façon planche Deyrolle). On peut soit les générer directement, soit annoter une aquarelle existante via `ImagePaths` :

```text
Classic French naturalist educational wall chart (planche scolaire Deyrolle / Delachaux & Niestlé) rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [DESCRIPTION DÉTAILLÉE DE LA SCÈNE ET DES ÉLÉMENTS SCIENTIFIQUES]. Fine sepia-charcoal ink pointer lines ending in tiny dots with crisp, perfectly spelled classic French serif labels in dark sepia (#332920), terracotta (#8C3B2B) for warnings, and forest green (#2F5938) for good practices: [LISTE EXACTE DES LIBELLÉS COURTS EN FRANÇAIS]. Generous clean cream paper margins (#FAF7F0), no outer box frame, warm earthy palette (sage green, terracotta, golden ochre, burnt umber, muted steel grey). Perfectly spelled French accents and scientific symbols, sharp legible serif typography, no watermark.
```

### Choix du ratio d'aspect
- **`16:9`** : panoramas, comparaisons côte à côte (avant/après, bêche vs grelinette, posture), chronologies, schémas didactiques larges.
- **`4:3`** : coupes de sol, gros plans de gestes, portraits botaniques individuels des légumes, planches anatomiques verticales.

### Palette & intégration CSS
- Fond papier du site : `#FAF7F0` (`--paper`).
- Toutes les planches sont rendues dans `.plate-figure img` avec `mix-blend-mode: multiply` (en mode clair), ce qui fond automatiquement les bords crème `#FAF7F0` de l'aquarelle dans le papier de la page sans aucun cadre rectangulaire visible. En mode lecture du soir (`dark`), elles s'affichent proprement sur une carte papier adoucie.

### Contrôle qualité systématique avant intégration
1. **Inspection visuelle obligatoire** : vérifier chaque image générée pour s'assurer qu'il n'y a **aucune faute d'orthographe ni d'accent** (`é`, `è`, `ê`, `à`, `ç`, `œ`, `CO₂`, `NH₄⁺`) sur les planches annotées, et **zéro texte parasite** sur les planches muettes.
2. **Lisibilité mobile & accessibilité** : garder des libellés courts (2–5 mots) bien contrastés ; reprendre systématiquement le contenu complet dans `alt` et la `<figcaption>` (et une transcription `<details>` pour les schémas denses).
3. **Exactitude botanique et mécanique** :
   - *Grelinette* : deux grands manches droits en frêne reliés **uniquement** à la barre d'appui en acier au bas des 4 ou 5 dents — **jamais** de barreau horizontal en bois entre les manches.
   - *Racines & espèces* : vérifier la morphologie réelle (carotte = racine pivotante orange conique ; haricot = feuilles trifoliées + nodosités ; betterave = glomérule liégeux donnant 2–4 tiges rouges).
4. **Optimisation WebP** dans `static/img/<nom-kebab>.webp` :
   - Largeur max : `1400 px` pour les `16:9`, `1100 px` pour les `4:3`, `900 px` pour les portraits `/legumes`.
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
