# Guide de style — L'Atelier du Sol Vivant

Ce guide fige l'identité visuelle, éditoriale et technique du cours afin que chaque nouveau chapitre ajouté dans 3 mois ou 2 ans s'intègre comme s'il avait été dessiné et rédigé le même jour.

---

## 1. Illustrations aquarelles naturalistes (Gemini)

### Modèle de prompt canonique (à copier tel quel)

```text
Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [DESCRIPTION PRÉCISE DE LA SCÈNE : cadrage, espèces, gestes, détails anatomiques ou mécaniques exacts]. Soft natural daylight, subtle watercolor pigment edges, generous clean cream paper margins (#FAF7F0). Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no arrows, no numbers, no watermark, no frame.
```

### Choix du ratio d'aspect
- **`16:9`** : panoramas, comparaisons côte à côte (avant/après, 2 mains, 4 feuilles), planches de collection alignées (6 outils, 6 graines, séquences en 4 étapes).
- **`4:3`** : coupes de sol, gros plans de gestes, objets isolés, portraits botaniques d'une plante ou d'un insecte.

### Palette & intégration CSS
- Fond papier du site : `#FAF7F0` (`--paper`).
- Toutes les planches sont rendues dans `.plate-figure img` avec `mix-blend-mode: multiply`, ce qui fond automatiquement les bords crème `#FAF7F0` de l'aquarelle dans le papier de la page sans aucun cadre rectangulaire visible.

### Contrôle qualité systématique avant intégration
1. **Zéro texte parasite** : rejeter et régénérer si Gemini glisse des lettres, chiffres, logos (ex. sur un carton ou un sachet kraft) ou flèches.
2. **Exactitude botanique et mécanique** :
   - *Grelinette* : deux grands manches droits en frêne reliés **uniquement** à la barre d'appui en acier au bas des 5 dents — **jamais** de barreau horizontal en bois entre les manches.
   - *Racines & espèces* : vérifier la morphologie réelle (carotte = racine pivotante orange conique ; haricot = feuilles trifoliées + nodosités ; betterave = glomérule liégeux donnant 2–4 tiges rouges).
3. **Optimisation WebP** dans `static/img/<nom-kebab>.webp` :
   - Largeur max : `1400 px` pour les `16:9`, `1100 px` pour les `4:3`.
   - Qualité WebP : `84`, `method=6` (via Python `PIL`).
   - Ajouter le nouveau fichier dans la boucle de vérification de `tests/integration.rs`.

```python
from PIL import Image

im = Image.open(src).convert("RGB")
if im.width > max_w:
    h = round(im.height * (max_w / im.width))
    im = im.resize((max_w, h), Image.Resampling.LANCZOS)
im.save(dst, "WEBP", quality=84, method=6)
```

---

## 2. Schémas scientifiques & techniques (SVG)

Tout schéma comportant des **légendes en français, graduations, flèches ou formules** est codé en **SVG vectoriel** dans `src/diagrams.rs` (jamais généré en image raster) :
- `viewBox="0 0 820 H"` (largeur standard `820`, `class="edu-svg"`).
- Couleurs alignées sur la charte : fond `#FBF8F1` / `#F7FAF4`, bordures `#DFD5C3` / `#C7D7BE`, titres `Georgia, serif`, légendes `system-ui, sans-serif`, accent positif vert forêt `#2F5938`, accent alerte terre cuite `#8C3B2B` / `#B54A35`, ocre `#B5842C`.
- Inclure `<title>` + `<desc>` + `role="img"` pour l'accessibilité.
- Vérifier visuellement dans le navigateur qu'aucun texte ne déborde d'un rectangle ou ne coupe une ligne.

---

## 3. Ligne éditoriale & scientifique

- **Public** : débutants absolus n'ayant jamais jardiné, mais curieux de comprendre **le pourquoi scientifique** (minéraux de la roche-mère, complexe argilo-humique, photosynthèse, xylème/phloème, rapport C/N, capillarité, aérodynamique, écologie des insectes).
- **Ton** : chaleureux, concret, précis, sans jargon gratuit (chaque terme technique est expliqué dès sa première apparition par une image du quotidien).
- **Typographie chimique** : utiliser Unicode (`CO₂`, `O₂`, `H₂O`, `Ca²⁺`, `NH₄⁺`, `NO₃⁻`, `K⁺`, `Mg²⁺`, `°C`, `×`, `« … »`), jamais de syntaxe LaTeX `$...$`.
- **Densité visuelle** : illustrer systématiquement chaque geste, outil, symptôme foliaire, insecte ou structure biologique abordé (viser 3 à 6 planches + 1–2 schémas SVG + 1 atelier interactif JS par chapitre).

---

## 4. Ateliers interactifs JS & contrôles

- Modules ES natifs dans `static/js/widget-<nom>.js` (zéro bundler npm).
- Chaque atelier inclut un **mini-défi concret** qui appelle `recordExerciseComplete("<exercise-id>", {...})` depuis `static/js/app.js` (fonctionne hors connexion via `localStorage` et synchronisé en SQLite si connecté).
- Chaque chapitre se termine par un contrôle TOML (`content/chapters/<slug>.quiz.toml`) de 5 questions variées (`choice`, `boolean`, `order`) avec explication pédagogique immédiate pour chaque réponse.
