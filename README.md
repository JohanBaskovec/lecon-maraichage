# L'Atelier du Sol Vivant (`maraichage.johanbaskovec.fr`)

Cours encyclopédique de maraîchage biologique à la main, pensé pour accompagner un lecteur **de débutant absolu jusqu'au maraîcher bio-intensif autonome**, sans aucune machine lourde.

Application web **tout-en-un en Rust** : un seul binaire embarquant le serveur HTTP (`axum`), les templates (`askama`), les **131 chapitres Markdown (32 modules, 5 cycles, ~285 000 mots)**, les **131 contrôles de connaissances TOML (655 questions)**, les **116 planches didactiques annotées** et **53 jeux de cartes visuelles responsives (`:::cartes`)**, les **140 ateliers/calculateurs JavaScript interactifs** (accessibles par chapitre ou via `/ateliers`, plus le simulateur `/defi` à 2 scénarios, le plan parcellaire rotatif sur 4 ans et le **Grand Examen Final `/examen`** avec diplôme A4 imprimable) et les **1 063 planches illustrées WebP** (`rust-embed`, planches sur l'ensemble des 131 chapitres, répertoires légumes, fruits, animaux & plantes sauvages, diagnostics potager & verger, glossaire **100 % illustré** et ateliers interactifs), avec base SQLite intégrée (`rusqlite`).

## Lancer en local

```bash
MARAICHAGE_SECURE_COOKIE=false cargo run
```

Par défaut, le serveur écoute sur `http://127.0.0.1:3006` et crée la base SQLite dans `data/maraichage.db`.

Variables d'environnement disponibles :

| Variable | Défaut | Rôle |
| :--- | :--- | :--- |
| `BIND` (ou `MARAICHAGE_BIND`) | `127.0.0.1:3006` | Adresse et port d'écoute |
| `DATABASE_URL` (ou `MARAICHAGE_DB`) | `data/maraichage.db` | Chemin SQLite (accepte le préfixe `sqlite://`) |
| `MARAICHAGE_SECURE_COOKIE` | `true` | Fail-closed (`__Host-` + `Secure`) en production ; mettre `false` en dev HTTP local |
| `MARAICHAGE_ORIGIN` | `https://maraichage.johanbaskovec.fr` | Origine publique utilisée pour les URL canoniques et la protection CSRF |

## Tests

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
node --test tests/js/agronomy.test.mjs
```

## Structure du contenu

- `content/course.toml` : plan complet des **32 modules (5 cycles)**, **131 chapitres** (`published = true`), **131 missions terrain (15–30 min)** et **140 ateliers/calculateurs** (`script`).
- `content/glossary.toml` : glossaire scientifique de **520 termes (100 % illustrés — 520 / 520 planches WebP)**, filtrables sur 4 catégories canoniques ; alimente `/glossaire` et les infobulles illustrées en ligne avec gestion des pluriels et acronymes scientifiques.
- `content/crops.toml` : répertoire des **60 légumes, vivaces, aromatiques, céréales & oléagineux** avec portraits botaniques dédiés (`/legumes`) et des 4 zones climatiques (décalages printemps et automne séparés).
- `content/fruits.toml` : répertoire des **40 fruits & arbres fruitiers** (petits fruits, lianes, pépins, noyaux, méditerranéens, agrumes et fruits à coque) avec portraits aquarelles dédiés, sélecteur de verger et liens directs vers le module Arboriculture (`/fruits`).
- `content/animals.toml` : répertoire des **42 animaux du potager & de la micro-ferme** (basse-cour, porc plein air, étang, ruminants, traction, pollinisateurs, auxiliaires, faune sauvage et visiteurs à surveiller) avec portraits aquarelles dédiés (`/animaux`).
- `content/wild_plants.toml` : répertoire des **39 plantes sauvages comestibles, médicinales, utiles et confusions toxiques** avec critères botaniques de sécurité (`/plantes-sauvages`).
- `content/diagnostics.toml` : assistant SOS Potager & Verger et **56 fiches illustrées** sur 5 catégories (`/diagnostic`).
- `content/sheets.toml` : **24 fiches mémo A4 imprimables** couvrant l'ensemble des 32 modules (impression globale ou fiche individuelle) sur `/fiches`.
- `content/calendar.toml` : guide mensuel vivant (`/ce-mois` — potager, verger & vigne, vivrier & forêt, élevage & ruches) avec vignettes botaniques et **export `.ics` annuel** adapté au climat.
- `/premiers-gestes` : **Les 10 gestes fondamentaux & Guide d'achat Jour 1** (10 planches dédiées — une image par geste, regroupées par catégories — test du sol ressuyé, pièges de jardinerie et budgets Année 1 réalistes).
- `/bases-sciences` : page illustrée de rappel sans prérequis (« Bases de physique-chimie du jardinier » : **11 planches dédiées** classées en *Chimie du sol*, *Molécules & physique de l'eau*, *Unités & conversions* et *Énergie DC/AC, thermique du bâti, calories & sécurité pH 4,6/Aw*).
- `/examen` : **Grand Examen Final « Maître du Sol Vivant »** (32 questions équilibrées sur les 32 modules + diplôme A4 nominatif imprimable).
- `/carnet` : suivi de progression, profil de sol, **plan parcellaire interactif sur 4 ans** avec détection des conflits de rotation, journal de terrain et révision express SRS.
- `content/chapters/*.md` : chapitres en Markdown enrichi de directives (validées strictement au démarrage) :
  - `{{figure:fichier.webp|Légende|Texte alternatif}}`
  - `{{svg:identifiant}}` / `{{schema:identifiant}}` (**116 planches didactiques annotées** enregistrées dans `src/diagrams.rs`)
  - `:::cartes id=... cols=2|3` (**53 jeux de cartes visuelles responsives** HTML + vignettes aquarelles)
  - `{{widget:identifiant|Titre}}` (modules ES dans `static/js/`)
  - `:::retenir Titre` / `:::terrain Titre` / `:::attention Titre` ... `:::`
- `content/chapters/*.quiz.toml` : contrôles de connaissances (`choice`, `boolean`, `order`) avec **655 questions**.
- `/defi` : simulateur de synthèse interactif à **2 scénarios** (« 12 mois au potager » et « 12 mois en micro-ferme autonome » — `templates/challenge.html`, `static/js/page-challenge.js`).

## Direction artistique & conventions

Les modèles de prompts Gemini (planches muettes Delachaux & Niestlé et planches didactiques annotées façon Deyrolle), la palette, les règles d'exactitude botanique et le script WebP sont figés dans [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) (ainsi que dans [CLAUDE.md](CLAUDE.md)).

Convertir ensuite les images en WebP dans `static/img/` (largeur max 1400 px en 16:9, 1100 px en 4:3, 900 px pour les portraits `/legumes`, qualité 84).
