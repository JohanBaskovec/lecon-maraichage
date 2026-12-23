# L'Atelier du Sol Vivant (`maraichage.johanbaskovec.fr`)

Cours complet de maraîchage biologique à la main, pensé pour des débutants absolus, sans aucune machine lourde.

Application web **tout-en-un en Rust** : un seul binaire embarquant le serveur HTTP (`axum`), les templates (`askama`), les chapitres Markdown, les contrôles de connaissances TOML, les schémas SVG, les modules JavaScript interactifs et les planches illustrées WebP (`rust-embed`), avec base SQLite intégrée (`rusqlite`).

## Lancer en local

```bash
cargo run
```

Par défaut, le serveur écoute sur `http://127.0.0.1:3006` et crée la base SQLite dans `data/maraichage.db`.

Variables d'environnement disponibles :

| Variable | Défaut | Rôle |
| :--- | :--- | :--- |
| `BIND` (ou `MARAICHAGE_BIND`) | `127.0.0.1:3006` | Adresse et port d'écoute |
| `DATABASE_URL` (ou `MARAICHAGE_DB`) | `data/maraichage.db` | Chemin SQLite (accepte le préfixe `sqlite://`) |
| `MARAICHAGE_SECURE_COOKIE` | `false` | Mettre `true` en production derrière HTTPS/nginx |

## Tests

```bash
cargo test
```

## Structure du contenu

- `content/course.toml` : plan complet des modules et chapitres (`published = true/false`).
- `content/chapters/*.md` : chapitres en Markdown enrichi de directives :
  - `{{figure:fichier.webp|Légende|Texte alternatif}}`
  - `{{svg:identifiant}}` (définis dans `src/diagrams.rs`)
  - `{{widget:identifiant|Titre}}` (modules ES dans `static/js/`)
  - `:::retenir Titre` / `:::terrain Titre` / `:::attention Titre` ... `:::`
- `content/chapters/*.quiz.toml` : contrôles de connaissances (`choice`, `boolean`, `order`).

## Direction artistique des illustrations (Gemini)

Pour conserver la cohérence « carnet naturaliste » de toutes les futures planches :

> *Editorial naturalist field-guide illustration in the style of classic French botanical watercolors (Delachaux & Niestlé), rendered with delicate fine sepia-charcoal ink linework and soft translucent watercolor washes on warm cream textured paper (#FAF7F0). [Sujet précis et exactitude botanique/technique]. Generous clean cream paper margins (#FAF7F0). Warm harmonious earthy palette of sage green, terracotta, golden ochre, burnt umber, and muted steel grey. Strictly no text, no letters, no labels, no numbers, no watermark, no frame.*

Convertir ensuite les images en WebP dans `static/img/` (largeur max 1000–1400 px, qualité ~84).
