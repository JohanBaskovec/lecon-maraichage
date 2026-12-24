# L'Atelier du Sol Vivant (`maraichage.johanbaskovec.fr`)

Cours complet de maraîchage biologique à la main, pensé pour des débutants absolus, sans aucune machine lourde.

Application web **tout-en-un en Rust** : un seul binaire embarquant le serveur HTTP (`axum`), les templates (`askama`), les 26 chapitres Markdown (11 modules), les contrôles de connaissances TOML, les planches didactiques aquarelles annotées, les modules JavaScript interactifs (dont le simulateur `/defi`) et les 138 planches illustrées WebP (`rust-embed`), avec base SQLite intégrée (`rusqlite`).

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

- `content/course.toml` : plan complet des 11 modules, 26 chapitres (`published = true/false`), 26 missions terrain (15 min) et ateliers (`script`).
- `content/glossary.toml` : glossaire scientifique de 80 termes (alimente `/glossaire` et les infobulles en ligne dans les chapitres).
- `content/crops.toml` : répertoire des 32 légumes, aromatiques et petits fruits avec portraits botaniques dédiés (`/legumes`) et des 4 zones climatiques (décalages printemps et automne séparés).
- `content/diagnostics.toml` : assistant SOS Potager et 28 fiches illustrées (`/diagnostic`).
- `content/calendar.toml` : guide mensuel vivant (`/ce-mois`).
- `content/chapters/*.md` : chapitres en Markdown enrichi de directives (validées strictement au démarrage) :
  - `{{figure:fichier.webp|Légende|Texte alternatif}}`
  - `{{svg:identifiant}}` / `{{schema:identifiant}}` (28 planches didactiques aquarelles annotées enregistrées dans `src/diagrams.rs`)
  - `{{widget:identifiant|Titre}}` (modules ES dans `static/js/`)
  - `:::retenir Titre` / `:::terrain Titre` / `:::attention Titre` ... `:::`
- `content/chapters/*.quiz.toml` : contrôles de connaissances (`choice`, `boolean`, `order`) avec 55 questions illustrées sur 130.
- `/defi` : simulateur de synthèse interactif « 12 mois au potager » (`templates/challenge.html`, `static/js/page-challenge.js`).

## Direction artistique & conventions

Les modèles de prompts Gemini (planches muettes Delachaux & Niestlé et planches didactiques annotées façon Deyrolle), la palette, les règles d'exactitude botanique et le script WebP sont figés dans [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) (ainsi que dans [CLAUDE.md](CLAUDE.md)).

Convertir ensuite les images en WebP dans `static/img/` (largeur max 1400 px en 16:9, 1100 px en 4:3, 900 px pour les portraits `/legumes`, qualité 84).
