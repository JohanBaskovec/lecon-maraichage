# L'Atelier du Sol Vivant (`maraichage.johanbaskovec.fr`)

Cours encyclopédique de maraîchage biologique à la main, pensé pour accompagner un lecteur **de débutant absolu jusqu'au maraîcher bio-intensif autonome**, sans aucune machine lourde.

Application web **tout-en-un en Rust** : un seul binaire embarquant le serveur HTTP (`axum`), les templates (`askama`), les **64 chapitres Markdown (21 modules)**, les **64 contrôles de connaissances TOML (320 questions)**, les **61 planches didactiques aquarelles annotées**, les **74 ateliers/calculateurs JavaScript interactifs** (dont 2 ateliers pratiques dans chacun des 10 chapitres fondamentaux des Modules 1–6, le simulateur `/defi`, le plan parcellaire rotatif sur 4 ans et le **Grand Examen Final `/examen`** avec diplôme A4 imprimable) et les **466 planches illustrées WebP** (`rust-embed`, planches sur l'ensemble des 64 chapitres, répertoires légumes, fruits & animaux, glossaire 100 % illustré et ateliers interactifs), avec base SQLite intégrée (`rusqlite`).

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

## Tests

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
node --test tests/js/agronomy.test.mjs
```

## Structure du contenu

- `content/course.toml` : plan complet des **21 modules**, **64 chapitres** (`published = true`), **64 missions terrain (15–30 min)** et **74 ateliers/calculateurs** (`script`), guidés depuis l'accueil par un **sélecteur d'itinéraire en 3 profils** (*Balcon & bacs*, *Premier jardin 15–50 m²*, *Autonomie & micro-ferme*).
- `content/glossary.toml` : glossaire scientifique de **305 termes** (**100 % illustrés** d'aquarelles botaniques avec zoom plein écran, filtrables sur 4 catégories canoniques ; alimente `/glossaire` et les infobulles illustrées en ligne avec gestion des pluriels et acronymes scientifiques).
- `content/crops.toml` : répertoire des **48 légumes, vivaces, aromatiques et petits fruits** avec portraits botaniques dédiés (`/legumes`) et des 4 zones climatiques (décalages printemps et automne séparés).
- `content/fruits.toml` : répertoire des **40 fruits & arbres fruitiers** (petits fruits, lianes, pépins, noyaux, méditerranéens, agrumes et fruits à coque) avec portraits aquarelles dédiés, sélecteur de verger et calendriers adaptés au climat (`/fruits`).
- `content/animals.toml` : répertoire des **24 animaux du potager & de la micro-ferme** (basse-cour, ruminants, traction, pollinisateurs, auxiliaires et faune sauvage alliée) avec portraits aquarelles dédiés et sélecteur de terrain (`/animaux`).
- `content/diagnostics.toml` : assistant SOS Potager et **40 fiches illustrées** (`/diagnostic`).
- `content/sheets.toml` : **12 fiches mémo A4 imprimables** (impression globale ou fiche individuelle) sur `/fiches`.
- `content/calendar.toml` : guide mensuel vivant (`/ce-mois`) avec vignettes botaniques et **export `.ics` annuel** adapté au climat.
- `/premiers-gestes` : **Les 10 gestes fondamentaux & Guide d'achat Jour 1** (10 planches dédiées — une image par geste, regroupées par catégories — test du sol ressuyé, pièges de jardinerie et budgets Année 1 réalistes).
- `/bases-sciences` : page illustrée de rappel sans prérequis (« Bases de physique-chimie du jardinier » : 7 planches dédiées — une image par concept, classées en *Chimie du sol*, *Molécules & physique de l'eau* et *Unités & conversions*).
- `/examen` : **Grand Examen Final « Maître du Sol Vivant »** (30 questions tirées des 21 modules + diplôme A4 nominatif imprimable).
- `/carnet` : suivi de progression, profil de sol, **plan parcellaire interactif sur 4 ans** avec détection des conflits de rotation, journal de terrain et révision express SRS.
- `content/chapters/*.md` : chapitres en Markdown enrichi de directives (validées strictement au démarrage) :
  - `{{figure:fichier.webp|Légende|Texte alternatif}}`
  - `{{svg:identifiant}}` / `{{schema:identifiant}}` (**61 planches didactiques aquarelles annotées** enregistrées dans `src/diagrams.rs`)
  - `{{widget:identifiant|Titre}}` (modules ES dans `static/js/`)
  - `:::retenir Titre` / `:::terrain Titre` / `:::attention Titre` ... `:::`
- `content/chapters/*.quiz.toml` : contrôles de connaissances (`choice`, `boolean`, `order`) avec **320 questions** illustrées.
- `/defi` : simulateur de synthèse interactif « 12 mois au potager » (`templates/challenge.html`, `static/js/page-challenge.js`).

## Direction artistique & conventions

Les modèles de prompts Gemini (planches muettes Delachaux & Niestlé et planches didactiques annotées façon Deyrolle), la palette, les règles d'exactitude botanique et le script WebP sont figés dans [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) (ainsi que dans [CLAUDE.md](CLAUDE.md)).

Convertir ensuite les images en WebP dans `static/img/` (largeur max 1400 px en 16:9, 1100 px en 4:3, 900 px pour les portraits `/legumes`, qualité 84).
