# L'Atelier du Sol Vivant (`maraichage.johanbaskovec.fr`)

Cours encyclopédique de maraîchage biologique à la main, pensé pour accompagner un lecteur **de débutant absolu jusqu'au maraîcher bio-intensif autonome**, sans aucune machine lourde.

Application web **tout-en-un en Rust** : un seul binaire embarquant le serveur HTTP (`axum`), les templates (`askama`), les **171 chapitres Markdown (36 modules, 7 cycles, ~434 000 mots)**, les **171 contrôles de connaissances TOML (1 011 questions)**, les **157 planches didactiques annotées** et **65 jeux de cartes visuelles responsives (`:::cartes`)**, les **180 ateliers/calculateurs JavaScript interactifs** (accessibles par chapitre ou via `/ateliers`, plus le simulateur `/defi` à **4 scénarios**, les **9 parcours diplômants** sur `/examen` avec diplôme A4 imprimable, et le `/carnet` enrichi de 4 outils de terrain + flashcards visuelles) et **1 405 planches illustrées WebP** (`rust-embed`, planches sur l'ensemble des 171 chapitres, **6 répertoires / atlas illustrés**, 90 diagnostics, glossaire **100 % illustré** de 600 termes, 16 planches sciences et 20 gestes fondamentaux), avec base SQLite intégrée (`rusqlite`).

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

- `content/course.toml` : plan complet des **36 modules (7 cycles)**, **171 chapitres** (`published = true`), **171 missions terrain (15–30 min)** et **180 ateliers/calculateurs** (`script`).
- `content/glossary.toml` : glossaire scientifique de **600 termes (100 % illustrés — planches WebP dédiées)**, filtrables sur 4 catégories canoniques ; alimente `/glossaire` et les infobulles illustrées en ligne avec gestion des pluriels et acronymes scientifiques.
- **6 répertoires & atlas naturalistes illustrés (279 fiches)** :
  - `content/crops.toml` : **70 légumes, vivaces, aromatiques, céréales & oléagineux** avec portraits botaniques dédiés (`/legumes`) et les 4 zones climatiques (décalages printemps et automne séparés).
  - `content/fruits.toml` : **46 fruits & arbres fruitiers** (petits fruits, lianes, pépins, noyaux, méditerranéens, agrumes et fruits à coque) avec portraits aquarelles dédiés, sélecteur de verger et liens directs vers le module Arboriculture (`/fruits`).
  - `content/animals.toml` : **54 animaux du potager, de l'étang & de la micro-ferme** (basse-cour, volailles rustiques, chiens de protection, porc plein air, poissons d'eau douce, ruminants, traction, pollinisateurs, auxiliaires, faune sauvage et visiteurs à surveiller) avec portraits aquarelles dédiés (`/animaux`).
  - `content/wild_plants.toml` : **51 plantes sauvages comestibles, médicinales, utiles et confusions toxiques** avec critères botaniques de sécurité (`/plantes-sauvages`).
  - `content/mushrooms.toml` : **28 champignons sauvages & confusions mortelles** avec critères mycologiques, toxicité et sécurité de cueillette (`/champignons`).
  - `content/trees.toml` : **30 arbres utiles, haies vives, bois d'œuvre/chauffage (classe 4, PCI), trognes fourragères, essences littorales et espèces toxiques ou invasives** avec portraits aquarelles dédiés (`/arbres`).
- `content/diagnostics.toml` : assistant SOS Potager, Verger, Élevage, Conserves & Habitat et **90 fiches illustrées** en **9 catégories** (`/diagnostic`).
- `content/sheets.toml` : **36 fiches mémo A4 imprimables** couvrant l'ensemble des 36 modules (impression globale ou fiche individuelle) sur `/fiches`.
- `content/calendar.toml` : guide mensuel vivant (`/ce-mois` — potager, verger & vigne, vivrier & forêt, élevage, ruches & autonomie) avec vignettes botaniques et **export `.ics` annuel** adapté au climat.
- `/premiers-gestes` : **Les 20 gestes fondamentaux (Potager, Verger & Atelier)** — **Volet I** (10 premiers gestes du potager Jour 1) + **Volet II** (10 gestes du verger, affûtage, faux, nœuds, scie, VAT, perçage/chevillage, étanchéité plomberie & port de charge), pièges en jardinerie et budgets Année 1 réalistes.
- `/bases-sciences` : page illustrée de rappel sans prérequis (**16 planches dédiées** en 6 catégories : *Chimie du sol*, *Molécules & physique de l'eau*, *Unités & conversions*, *Énergie DC/AC, thermique du bâti, calories & sécurité pH 4,6/Aw*, *Biologie cellulaire, génétique & cycles C/N*, et *Mécanique simple & hydraulique gravitaire*).
- `/examen` : **9 parcours diplômants** — **Examen Express (36 questions)**, **Grand Examen « Maître du Sol Vivant » (72 questions)** et **7 diplômes de cycle (20 questions chacun)** avec diplôme A4 nominatif imprimable.
- `/defi` : simulateur de synthèse interactif à **4 scénarios** (`templates/challenge.html`, `static/js/page-challenge.js`).
- `/carnet` : suivi de progression, profil de sol, **plan parcellaire interactif sur 4 ans** avec détection des conflits de rotation, journal de terrain, révision express SRS, et **4 outils interactifs** : **Grainothèque** (inventaire & germination des semences), **Carnet de Verger** (suivi des arbres, tailles et porte-greffes), **Projet d'Autonomie** (feuille de route chiffrée) et **Flashcards Visuelles** (reconnaissance illustrée incluant les 30 arbres).
- `content/chapters/*.md` : chapitres en Markdown enrichi de directives (validées strictement au démarrage) :
  - `{{figure:fichier.webp|Légende|Texte alternatif}}`
  - `{{svg:identifiant}}` / `{{schema:identifiant}}` (**157 planches didactiques annotées** enregistrées dans `src/diagrams.rs`)
  - `:::cartes id=... cols=2|3` (**65 jeux de cartes visuelles responsives** HTML + vignettes aquarelles)
  - `{{widget:identifiant|Titre}}` (modules ES dans `static/js/`)
  - `:::retenir Titre` / `:::terrain Titre` / `:::attention Titre` ... `:::`
- `content/chapters/*.quiz.toml` : **171 contrôles de connaissances** (`choice`, `boolean`, `order`) totalisant **1 011 questions**.

## Direction artistique & conventions

Les modèles de prompts Gemini (planches muettes Delachaux & Niestlé et planches didactiques annotées façon Deyrolle), la palette, les règles d'exactitude botanique et le script WebP sont figés dans [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) (ainsi que dans [CLAUDE.md](CLAUDE.md)).

Convertir ensuite les images en WebP dans `static/img/` (largeur max 1400 px en 16:9, 1100 px en 4:3, 900 px pour les portraits `/legumes`, qualité 84).
