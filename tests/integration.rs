use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use http_body_util::BodyExt;
use maraichage::assets::{all_img_webp_files, asset_url};
use maraichage::config::Config;
use maraichage::content::CourseCatalog;
use maraichage::db::Db;
use maraichage::{build_router, AppState, AuthRateLimiter};
use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;
use tower::ServiceExt;

fn test_app() -> axum::Router {
    test_app_with_options(AuthRateLimiter::default(), false)
}

fn test_app_with_options(auth_limiter: AuthRateLimiter, secure_cookie: bool) -> axum::Router {
    let config = Config {
        bind_addr: "127.0.0.1:0".parse().unwrap(),
        db_path: PathBuf::from(":memory:"),
        secure_cookie,
        site_origin: "https://maraichage.johanbaskovec.fr".into(),
    };
    let db = Db::open_in_memory().expect("in-memory sqlite");
    let catalog = CourseCatalog::load().expect("load embedded course");
    build_router(AppState {
        config: Arc::new(config),
        db,
        catalog: Arc::new(catalog),
        auth_limiter,
    })
}

async fn body_text(res: axum::response::Response) -> String {
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    String::from_utf8_lossy(&bytes).to_string()
}

#[tokio::test]
async fn pages_assets_glossary_crops_seo_pwa_and_security_headers() {
    let app = test_app();

    // Home page: self-hosted fonts, canonical, JSON-LD, PWA manifest, security headers, 20 chapters
    let res = app
        .clone()
        .oneshot(Request::get("/").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    assert_eq!(
        res.headers().get(header::X_CONTENT_TYPE_OPTIONS).unwrap(),
        "nosniff"
    );
    assert_eq!(res.headers().get(header::X_FRAME_OPTIONS).unwrap(), "DENY");
    assert!(res
        .headers()
        .get(header::CONTENT_SECURITY_POLICY)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("script-src 'self'"));
    assert!(res
        .headers()
        .get(header::CACHE_CONTROL)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("private, no-cache"));
    let html = body_text(res).await;
    assert!(html.contains("L'Atelier du Sol Vivant"));
    assert!(html.contains("/static/css/fonts.css?v="));
    assert!(html.contains("/static/css/print.css?v="));
    assert!(!html.contains("fonts.googleapis.com"));
    assert!(html.contains("https://maraichage.johanbaskovec.fr/static/img/hero-potager.webp"));
    assert!(html.contains("<link rel=\"canonical\" href=\"https://maraichage.johanbaskovec.fr/\">"));
    assert!(html.contains("application/ld+json"));
    assert!(html.contains("/manifest.webmanifest"));
    assert!(html.contains("Aller au contenu principal"));
    assert!(html.contains("171 chapitres complets"));
    assert!(html.contains("href=\"/champignons\""));
    assert!(html.contains("href=\"/arbres\""));
    assert!(html.contains("<script type=\"importmap\">"));
    assert!(html.contains("href=\"/ce-mois\""));
    assert!(html.contains("href=\"/premiers-gestes\""));
    assert!(!html.contains("data-starter-tab=\"balcon\""));
    assert!(!html.contains("class=\"principles-grid\""));
    assert!(!html.contains("Votre itinéraire sur mesure"));
    assert!(html.contains("href=\"/bases-sciences\""));
    assert!(html.contains("href=\"/examen\""));
    assert!(html.contains("href=\"/defi\""));
    assert!(html.contains("/static/img/plan-culture-tableur-planches.webp?v="));

    // All 81 published chapters with their unique widget, annotated watercolor diagram, plate, script, field mission, inline glossary tooltips, and image dimensions
    let chapters: &[(&str, &str, &str, &str, &str)] = &[
        (
            "bien-demarrer-sol-vivant",
            "atelier-demarrage",
            "data-cards-id=\"demarrer-quatre-saisons\"",
            "bien-demarrer-potager.webp",
            "widget-demarrage.js",
        ),
        (
            "le-sol-vivant",
            "test-bocal",
            "data-cards-id=\"beche-vs-grelinette\"",
            "sol-vivant-coupe.webp",
            "widget-bocal.js",
        ),
        (
            "chimie-vie-du-sol",
            "atelier-cah-ph",
            "data-cards-id=\"complexe-argilo-humique\"",
            "vers-de-terre-familles.webp",
            "widget-cah-ph.js",
        ),
        (
            "comment-pousse-une-plante",
            "croissance-plante",
            "data-diagram-id=\"photosynthese-seve\"",
            "anatomie-plante-haricot.webp",
            "widget-plante.js",
        ),
        (
            "observer-son-terrain",
            "boussole-terrain",
            "data-diagram-id=\"haie-brise-vent\"",
            "course-soleil-potager.webp",
            "widget-boussole.js",
        ),
        (
            "les-six-outils-manuels",
            "outils-gestes",
            "data-cards-id=\"posture-dos\"",
            "sarcloir-fil-blanc.webp",
            "widget-outils.js",
        ),
        (
            "affuter-et-entretenir",
            "atelier-entretien",
            "data-cards-id=\"angle-affutage-biseau\"",
            "affutage-lime-sarcloir.webp",
            "widget-entretien.js",
        ),
        (
            "tracer-une-planche",
            "atelier-occultation",
            "data-cards-id=\"occultation-chronologie\"",
            "planche-permanente-coupe.webp",
            "widget-occultation.js",
        ),
        (
            "reussir-son-compost",
            "atelier-compost",
            "data-diagram-id=\"composteur-domestique-guide\"",
            "tas-compost-couches.webp",
            "widget-compost.js",
        ),
        (
            "faux-semis",
            "simulateur-faux-semis",
            "data-cards-id=\"calendrier-faux-semis\"",
            "faux-semis-trois-etapes.webp",
            "widget-faux-semis.js",
        ),
        (
            "lire-un-sachet-et-semer",
            "sachet-graines",
            "data-cards-id=\"cotyledons-huit-legumes\"",
            "graines-comparaison-taille.webp",
            "widget-sachet.js",
        ),
        (
            "semis-en-godets",
            "atelier-godets",
            "data-cards-id=\"six-gestes-repiquage-tuteur\"",
            "plant-trapu-vs-file.webp",
            "widget-godets.js",
        ),
        (
            "plants-legumes-premieres-recoltes",
            "atelier-plants-recolte",
            "data-cards-id=\"planter-tubercules-bulbes\"",
            "choisir-plants-premiere-recolte.webp",
            "widget-plants-recolte.js",
        ),
        (
            "grandes-familles-legumes",
            "simulateur-rotation",
            "data-cards-id=\"rotation-quatre-ans\"",
            "familles-botaniques-planche.webp",
            "widget-rotation.js",
        ),
        (
            "plan-potager-associations-vivaces",
            "plan-potager",
            "data-diagram-id=\"plan-orientation-strates\"",
            "plan-potager-strates.webp",
            "widget-plan-potager.js",
        ),
        (
            "pailler-et-arroser",
            "simulateur-arrosage",
            "data-diagram-id=\"paillage-thermique-eau\"",
            "quatre-paillis-planche.webp",
            "widget-arrosage.js",
        ),
        (
            "tuteurage-taille-irrigation",
            "atelier-taille",
            "data-cards-id=\"taille-et-irrigation\"",
            "tuteurage-taille-tomate.webp",
            "widget-taille.js",
        ),
        (
            "auxiliaires-et-prevention",
            "ami-ou-ravageur",
            "data-diagram-id=\"equilibre-proie-predateur\"",
            "auxiliaires-potager-planche.webp",
            "widget-auxiliaires.js",
        ),
        (
            "maladies-et-diagnostics",
            "atelier-maladies",
            "data-diagram-id=\"triangle-maladie\"",
            "maladies-feuilles-diagnostic.webp",
            "widget-maladies.js",
        ),
        (
            "calendrier-premiere-saison",
            "planificateur-saison",
            "data-diagram-id=\"calendrier-premiere-annee\"",
            "quatre-saisons-recoltes.webp",
            "widget-saison.js",
        ),
        (
            "quatre-saisons-et-graines",
            "simulateur-abris",
            "data-cards-id=\"abris-thermiques\"",
            "abris-saison-froide.webp",
            "widget-abris.js",
        ),
        (
            "petits-fruits-et-vivaces",
            "atelier-vivaces",
            "data-cards-id=\"petits-fruits-taille\"",
            "petits-fruits-vivaces.webp",
            "widget-vivaces.js",
        ),
        (
            "mottes-pressees-et-pepiniere",
            "simulateur-mottes",
            "data-cards-id=\"motte-pressee-air-pruning\"",
            "presse-mottes-semis.webp",
            "widget-mottes.js",
        ),
        (
            "mythes-et-science-potager",
            "atelier-mythes",
            "data-diagram-id=\"mythes-vs-science\"",
            "purins-plantes-jardin.webp",
            "widget-mythes.js",
        ),
        (
            "choisir-varietes-et-graines",
            "panier-graines",
            "data-diagram-id=\"duree-germinative\"",
            "varietes-catalogue-graines.webp",
            "widget-graines.js",
        ),
        (
            "aleas-climatiques-resilience",
            "atelier-climat",
            "data-cards-id=\"reflexes-aleas\"",
            "voile-ombrage-canicule.webp",
            "widget-climat.js",
        ),
        (
            "autonomie-eau-biodiversite",
            "calculateur-cuve",
            "data-diagram-id=\"cuve-pluie\"",
            "mare-haie-biodiversite.webp",
            "widget-cuve.js",
        ),
        (
            "conservation-lactofermentation",
            "atelier-conservation",
            "data-diagram-id=\"lactofermentation\"",
            "lactofermentation-bocaux.webp",
            "widget-conservation.js",
        ),
        (
            "chronique-premiere-saison",
            "atelier-imprevus",
            "data-diagram-id=\"chronique-annee\"",
            "chronique-quatre-planches.webp",
            "widget-imprevus.js",
        ),
        (
            "passer-au-micro-maraichage",
            "atelier-microferme",
            "data-diagram-id=\"analyse-sol-labo\"",
            "outils-micro-maraichage.webp",
            "widget-microferme.js",
        ),
        (
            "engrais-verts-couverts-vegetaux",
            "atelier-engrais-verts",
            "data-cards-id=\"destruction-engrais-verts\"",
            "engrais-verts-biomax.webp",
            "widget-engrais-verts.js",
        ),
        (
            "compostage-avance-brf-bokashi",
            "atelier-compost-pro",
            "data-cards-id=\"voies-compostage\"",
            "bokashi-lombricompost-brf.webp",
            "widget-compost-pro.js",
        ),
        (
            "rehabiliter-sols-difficiles",
            "atelier-sols-difficiles",
            "data-cards-id=\"sols-difficiles\"",
            "sol-remblai-renaissance.webp",
            "widget-sols-difficiles.js",
        ),
        (
            "maitrise-solanacees",
            "atelier-solanacees",
            "data-cards-id=\"greffage-tomate\"",
            "greffage-solanacees-clayettes.webp",
            "widget-solanacees.js",
        ),
        (
            "maitrise-racines-alliacees",
            "atelier-racines-alliacees",
            "data-diagram-id=\"cycle-alliacees\"",
            "poireau-oignon-curing.webp",
            "widget-racines-alliacees.js",
        ),
        (
            "maitrise-cucurbitacees-brassicacees",
            "atelier-cucurb-brass",
            "data-diagram-id=\"taille-melon-concombre\"",
            "fleurs-cucurbitacees-choux.webp",
            "widget-cucurb-brass.js",
        ),
        (
            "maitrise-feuilles-legumineuses",
            "atelier-series-salades",
            "data-diagram-id=\"series-salades\"",
            "mesclun-chicoree-nodosites.webp",
            "widget-series-salades.js",
        ),
        (
            "maraichage-hiver-persephone",
            "atelier-hiver",
            "data-diagram-id=\"fenetre-persephone\"",
            "cultures-hiver-givre.webp",
            "widget-hiver.js",
        ),
        (
            "conduite-serre-froide",
            "atelier-serre",
            "data-diagram-id=\"microclimat-serre\"",
            "serre-tunnel-aeration.webp",
            "widget-serre.js",
        ),
        (
            "potager-bacs-balcon-terrasse",
            "atelier-balcon",
            "data-diagram-id=\"substrat-bac\"",
            "balcon-bacs-profondeurs.webp",
            "widget-balcon.js",
        ),
        (
            "multiplication-vegetative-bouturage",
            "atelier-bouturage",
            "data-diagram-id=\"bouturage-physiologie\"",
            "bouturage-marcottage-division.webp",
            "widget-bouturage.js",
        ),
        (
            "produire-semences-paysannes",
            "atelier-semences-pro",
            "data-diagram-id=\"semences-isolement\"",
            "porte-graines-vannage.webp",
            "widget-semences-pro.js",
        ),
        (
            "agroforesterie-verger-potager",
            "atelier-agroforesterie",
            "data-diagram-id=\"verger-potager\"",
            "verger-potager-bande-fleurie.webp",
            "widget-agroforesterie.js",
        ),
        (
            "plan-culture-annuel-series",
            "atelier-plan-culture",
            "data-diagram-id=\"plan-culture-gantt\"",
            "plan-culture-tableur-planches.webp",
            "widget-plan-culture.js",
        ),
        (
            "irrigation-technique-reseau",
            "atelier-irrigation-pro",
            "data-diagram-id=\"reseau-irrigation\"",
            "reseau-irrigation-collecteur.webp",
            "widget-irrigation-pro.js",
        ),
        (
            "ergonomie-recolte-lavage-stockage",
            "atelier-post-recolte",
            "data-diagram-id=\"chaine-post-recolte\"",
            "station-lavage-recolte.webp",
            "widget-post-recolte.js",
        ),
        (
            "bilan-fertilisation-organique-pro",
            "atelier-bilan-npk",
            "data-diagram-id=\"bilan-fertilite\"",
            "amendements-organiques-equilibre.webp",
            "widget-bilan-npk.js",
        ),
        (
            "installer-microferme-economie",
            "atelier-economie",
            "data-diagram-id=\"economie-microferme\"",
            "microferme-marche-paniers.webp",
            "widget-economie.js",
        ),
        (
            "mecanisation-automatisation-couts",
            "atelier-mecanisation",
            "data-cards-id=\"mecanisation-echelles\"",
            "outils-batterie-porte-outils.webp",
            "widget-mecanisation.js",
        ),
        (
            "legumes-perpetuels-insolites",
            "atelier-perpetuels",
            "data-diagram-id=\"legumes-perpetuels\"",
            "legumes-perpetuels-insolites.webp",
            "widget-perpetuels.js",
        ),
        (
            "maraichage-climat-chaud-sec",
            "atelier-xeric",
            "data-diagram-id=\"maraichage-xeric\"",
            "jardin-sec-mediterraneen.webp",
            "widget-xeric.js",
        ),
        (
            "maraichage-montagne-froid",
            "atelier-montagne",
            "data-diagram-id=\"climat-froid-montagne\"",
            "potager-montagne-terrasses.webp",
            "widget-montagne.js",
        ),
        (
            "mycoculture-potager-champignons",
            "atelier-champignons",
            "data-cards-id=\"mycoculture-potager\"",
            "mycoculture-potager-champignons.webp",
            "widget-champignons.js",
        ),
        (
            "pepiniere-professionnelle-plants",
            "atelier-pepiniere-pro",
            "data-diagram-id=\"pepiniere-pro\"",
            "pepiniere-pro-led-plaques.webp",
            "widget-pepiniere-pro.js",
        ),
        (
            "atelier-greffage-potager",
            "atelier-greffage",
            "data-diagram-id=\"greffage-etapes\"",
            "atelier-greffage-confinement.webp",
            "widget-greffage.js",
        ),
        (
            "biocontrole-pnpp-preuves",
            "atelier-pnpp",
            "data-cards-id=\"pnpp-biocontrole\"",
            "biocontrole-pnpp-jardin.webp",
            "widget-pnpp.js",
        ),
        (
            "plantes-bio-indicatrices-atlas",
            "atelier-bio-indicatrices",
            "data-diagram-id=\"bio-indicatrices\"",
            "plantes-bio-indicatrices-atlas.webp",
            "widget-bio-indicatrices.js",
        ),
        (
            "microbiologie-sol-test-vess",
            "atelier-vess",
            "data-diagram-id=\"test-vess-microbio\"",
            "microbiologie-sol-vess.webp",
            "widget-vess.js",
        ),
        (
            "vaincre-adventices-vivaces",
            "atelier-vivaces-adventices",
            "data-diagram-id=\"vivaces-coriaces\"",
            "adventices-vivaces-racines.webp",
            "widget-vivaces-adventices.js",
        ),
        (
            "autoconstruction-abris-chambre-froide",
            "atelier-lowtech",
            "data-diagram-id=\"chambre-froide-lowtech\"",
            "autoconstruction-abris-froid.webp",
            "widget-lowtech.js",
        ),
        (
            "eau-hors-reseau-plastiques",
            "atelier-hors-reseau",
            "data-diagram-id=\"eau-hors-reseau\"",
            "pompage-solaire-phytopurification.webp",
            "widget-hors-reseau.js",
        ),
        (
            "transformation-conservation-complete",
            "atelier-conserves",
            "data-diagram-id=\"conserves-securite\"",
            "conserves-sterilisation-sechage.webp",
            "widget-conserves.js",
        ),
    ];

    for (slug, widget_id, diagram_attr, plate, script_name) in chapters {
        let res = app
            .clone()
            .oneshot(
                Request::get(format!("/cours/{slug}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK, "chapter {slug} failed");
        let html = body_text(res).await;
        assert!(
            html.contains(&format!("data-widget=\"{widget_id}\"")),
            "chapter {slug} missing widget {widget_id}"
        );
        assert!(
            html.contains(diagram_attr),
            "chapter {slug} missing diagram {diagram_attr}"
        );
        assert!(html.contains(plate), "chapter {slug} missing plate {plate}");
        assert!(
            html.contains("id=\"mission-terrain\""),
            "chapter {slug} missing 15-min field mission card"
        );
        assert!(
            html.contains("width=\"") && html.contains("height=\""),
            "chapter {slug} plates missing explicit width/height for CLS"
        );
        assert!(
            html.contains(&format!("/static/js/{script_name}?v=")),
            "chapter {slug} missing fingerprinted script {script_name}"
        );
        assert!(
            html.contains("glossary-inline-term"),
            "chapter {slug} missing inline glossary tooltips"
        );
        assert!(
            !html.contains("<pre><code>"),
            "chapter {slug} rendered stray <pre><code>"
        );
        assert!(html.contains("id=\"quiz-data\""));
        assert!(html.contains("reading-progress-bar"));
        assert!(html.contains("id=\"toc-details\""));
    }

    // All 6 Module 21 (Animaux & produits animaux) chapters with their plates, interactive workshops & field missions
    let m21_chapters = [
        (
            "fumiers-et-amendements-animaux",
            "atelier-fumiers",
            "fumiers-comparaison-six-especes.webp",
            "widget-fumiers.js",
        ),
        (
            "basse-cour-oeufs-et-viande",
            "atelier-basse-cour",
            "basse-cour-tracteur-poules-canards.webp",
            "widget-basse-cour.js",
        ),
        (
            "producteurs-lait-et-laine",
            "atelier-ruminants",
            "ruminants-lait-laine-ecopaturage.webp",
            "widget-ruminants.js",
        ),
        (
            "apiculture-abeilles-miel-cire",
            "atelier-apiculture",
            "apiculture-ruche-produits-potager.webp",
            "widget-apiculture.js",
        ),
        (
            "traction-animale-microferme",
            "atelier-traction-animale",
            "traction-animale-outils-maraichage.webp",
            "widget-traction-animale.js",
        ),
        (
            "reglementation-elevage-sanitaire",
            "atelier-reglementation-animaux",
            "reglementation-elevage-declarations.webp",
            "widget-reglementation-animaux.js",
        ),
    ];
    for (slug, widget_id, plate, script_name) in m21_chapters {
        let res = app
            .clone()
            .oneshot(
                Request::get(format!("/cours/{slug}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK, "chapter {slug} failed");
        let html = body_text(res).await;
        assert!(
            html.contains(&format!("data-widget=\"{widget_id}\"")),
            "chapter {slug} missing widget {widget_id}"
        );
        assert!(html.contains(plate), "chapter {slug} missing plate {plate}");
        assert!(
            html.contains("id=\"mission-terrain\""),
            "chapter {slug} missing field mission"
        );
        assert!(
            html.contains("glossary-inline-term"),
            "chapter {slug} missing inline glossary tooltips"
        );
        assert!(
            html.contains(&format!("/static/js/{script_name}?v=")),
            "chapter {slug} missing script {script_name}"
        );
        assert!(html.contains("id=\"quiz-data\""));
    }

    // All 13 Cycle 4 (Modules 22–25: Autonomie & savoir-faire paysans) chapters with plates, hybrid diagrams, widgets & field missions
    let m22_25_chapters = [
        (
            "faire-un-feu-et-rechauds",
            "atelier-feu-rechauds",
            "data-diagram-id=\"feu-allumage-rechauds\"",
            "feu-friction-rechauds.webp",
            "widget-feu-rechauds.js",
        ),
        (
            "cuisson-sobre-froid-et-bois-energie",
            "atelier-energie-cuisson",
            "data-diagram-id=\"cuisson-sobre-biochar\"",
            "cuisson-marmite-four-solaire.webp",
            "widget-energie-cuisson.js",
        ),
        (
            "eau-potable-filtration-puits-sanitaire",
            "atelier-eau-potable-puits",
            "data-diagram-id=\"potabilisation-puits\"",
            "eau-filtration-puits-belier.webp",
            "widget-eau-potable-puits.js",
        ),
        (
            "beurre-creme-fromages-maison",
            "atelier-laiterie-beurre",
            "data-diagram-id=\"beurre-creme-fromage\"",
            "laiterie-beurre-baratte.webp",
            "widget-laiterie-beurre.js",
        ),
        (
            "pain-levain-farines-boissons",
            "atelier-levain-fermentations",
            "data-diagram-id=\"levain-vinaigre-fermentations\"",
            "pain-levain-moulin-vinaigre.webp",
            "widget-levain-fermentations.js",
        ),
        (
            "savonnerie-menage-cire-plantes",
            "atelier-savonnerie",
            "data-diagram-id=\"saponification-cendre-baume\"",
            "savon-froid-cendre-bougies.webp",
            "widget-savonnerie.js",
        ),
        (
            "cueillette-sauvage-plantes-utiles",
            "atelier-cueillette-sauvage",
            "data-diagram-id=\"cueillette-confusions-toxiques\"",
            "cueillette-sauvage-panier-plantes.webp",
            "widget-cueillette-sauvage.js",
        ),
        (
            "vannerie-osier-paniers-plessis",
            "atelier-vannerie",
            "data-diagram-id=\"vannerie-panier-etapes\"",
            "vannerie-osier-panier-plessis.webp",
            "widget-vannerie.js",
        ),
        (
            "bois-vert-outils-manches-forge",
            "atelier-outils-forge",
            "data-diagram-id=\"emmanchement-forge-acier\"",
            "bois-vert-manches-forge.webp",
            "widget-outils-forge.js",
        ),
        (
            "cordages-noeuds-laine-textiles",
            "atelier-cordages-noeuds",
            "data-diagram-id=\"cordage-noeuds-laine\"",
            "cordage-ortie-noeuds-laine.webp",
            "widget-cordages-noeuds.js",
        ),
        (
            "terre-crue-poterie-pierre-colles",
            "atelier-terre-crue-colles",
            "data-diagram-id=\"terre-crue-pierre-seche\"",
            "terre-crue-poterie-pierre.webp",
            "widget-terre-crue-colles.js",
        ),
        (
            "meteo-terrain-orientation-sans-gps",
            "atelier-meteo-orientation",
            "data-diagram-id=\"meteo-nuages-orientation\"",
            "meteo-ciel-orientation-soleil.webp",
            "widget-meteo-orientation.js",
        ),
        (
            "autonomie-realiste-bilan-collectif",
            "atelier-bilan-autonomie",
            "data-diagram-id=\"pyramide-autonomie-realiste\"",
            "autonomie-realiste-atelier-collectif.webp",
            "widget-bilan-autonomie.js",
        ),
        (
            "types-habitats-du-nomade-a-la-maison",
            "atelier-habitats-comparateur",
            "data-diagram-id=\"habitat-spectre-thermique\"",
            "habitat-spectre-nomade-maison.webp",
            "widget-habitats-comparateur.js",
        ),
        (
            "techniques-construction-et-materiaux",
            "atelier-materiaux-isolation",
            "data-diagram-id=\"paroi-isolation-dephasage\"",
            "techniques-construction-chantier.webp",
            "widget-materiaux-isolation.js",
        ),
        (
            "reglementations-habitat-urbanisme",
            "atelier-reglementation-habitat",
            "data-diagram-id=\"reglementation-zones-habitat\"",
            "reglementation-terrain-plan.webp",
            "widget-reglementation-habitat.js",
        ),
        (
            "se-raccorder-eau-electricite-assainissement",
            "atelier-viabilisation-couts",
            "data-diagram-id=\"viabilisation-tranchee-reseaux\"",
            "viabilisation-reseaux-maison.webp",
            "widget-viabilisation-couts.js",
        ),
        (
            "produire-eau-electricite-autonomie",
            "atelier-solaire-eau-maison",
            "data-diagram-id=\"systeme-solaire-48v-maison\"",
            "autonomie-solaire-eau-maison.webp",
            "widget-solaire-eau-maison.js",
        ),
        (
            "chauffage-ventilation-stockage-alimentaire",
            "atelier-chauffage-stockage",
            "data-diagram-id=\"maison-bioclimatique-stockage\"",
            "chauffage-bioclimatique-cave.webp",
            "widget-chauffage-stockage.js",
        ),
        (
            "ecoles-agronomiques-comparatif",
            "atelier-ecoles-agro",
            "data-diagram-id=\"ecoles-agronomiques\"",
            "ecoles-agronomiques-comparatif.webp",
            "widget-ecoles-agro.js",
        ),
        (
            "sols-urbains-pollution-metaux-lourds",
            "atelier-sols-urbains",
            "data-diagram-id=\"sols-urbains-metaux-lourds\"",
            "sols-urbains-pollution-bacs.webp",
            "widget-sols-urbains.js",
        ),
        (
            "graines-germees-et-micropousses",
            "atelier-micropousses",
            "data-diagram-id=\"cycle-micropousses-bocal\"",
            "graines-germees-micropousses.webp",
            "widget-micropousses.js",
        ),
        (
            "fleurs-coupees-bio-et-ppam",
            "atelier-fleurs-ppam",
            "data-diagram-id=\"sechoir-ppam-fleurs\"",
            "fleurs-coupees-ppam-sechoir.webp",
            "widget-fleurs-ppam.js",
        ),
        (
            "verger-porte-greffes-pollinisation",
            "atelier-verger-choix",
            "data-diagram-id=\"porte-greffes-vigueur-sol\"",
            "verger-porte-greffes-pollinisation.webp",
            "widget-verger-choix.js",
        ),
        (
            "plantation-arbres-fruitiers-jeunes",
            "atelier-plantation-verger",
            "data-diagram-id=\"coupe-plantation-fruitier\"",
            "plantation-arbre-racines-nues.webp",
            "widget-plantation-verger.js",
        ),
        (
            "taille-fruitiere-pepins-et-noyaux",
            "atelier-taille-fruitiere",
            "data-diagram-id=\"organes-fructiferes-taille\"",
            "taille-fruitiere-bourgeons.webp",
            "widget-taille-fruitiere.js",
        ),
        (
            "greffage-ligneux-arbres-fruitiers",
            "atelier-greffage-fruitiers",
            "data-diagram-id=\"greffes-ligneuses-cambium\"",
            "greffage-ligneux-fruitiers.webp",
            "widget-greffage-fruitiers.js",
        ),
        (
            "sante-verger-bio-maladies-ravageurs",
            "atelier-sante-verger",
            "data-diagram-id=\"cycle-carpocapse-prophylaxie\"",
            "sante-verger-maladies-pieges.webp",
            "widget-sante-verger.js",
        ),
        (
            "recolte-fruitier-jus-cidre-confitures",
            "atelier-transformation-fruits",
            "data-diagram-id=\"chaine-pressage-cidre-fruitier\"",
            "pressoir-jus-cidre-fruitier.webp",
            "widget-transformation-fruits.js",
        ),
        (
            "autonomie-calorique-bilan-surfaces",
            "atelier-bilan-calorique",
            "data-diagram-id=\"rendements-caloriques-m2\"",
            "autonomie-calorique-surfaces.webp",
            "widget-bilan-calorique.js",
        ),
        (
            "cereales-jardin-parcelle-battage",
            "atelier-cereales",
            "data-diagram-id=\"chaine-cereale-moisson-battage\"",
            "cereales-moisson-vannage.webp",
            "widget-cereales.js",
        ),
        (
            "legumineuses-seches-garde-bruches",
            "atelier-legumineuses-seches",
            "data-diagram-id=\"sechage-conservation-legumineuses\"",
            "legumineuses-seches-bocaux.webp",
            "widget-legumineuses-seches.js",
        ),
        (
            "oleagineux-et-huiles-maison",
            "atelier-oleagineux",
            "data-diagram-id=\"rendement-pressage-oleagineux\"",
            "oleagineux-presse-huile.webp",
            "widget-oleagineux.js",
        ),
        (
            "foncier-rural-safer-bail-diagnostics",
            "atelier-foncier-safer",
            "data-diagram-id=\"parcours-acces-foncier-safer\"",
            "foncier-rural-cadastre-safer.webp",
            "widget-foncier-safer.js",
        ),
        (
            "statuts-agricoles-msa-fiscalite-bio",
            "atelier-statuts-msa",
            "data-diagram-id=\"seuils-statuts-agricoles-msa\"",
            "statuts-agricoles-msa-bio.webp",
            "widget-statuts-msa.js",
        ),
        (
            "prix-vente-directe-etiquetage-haccp",
            "atelier-prix-haccp",
            "data-diagram-id=\"marche-avant-haccp-prix\"",
            "vente-directe-etiquetage-haccp.webp",
            "widget-prix-haccp.js",
        ),
        (
            "fermentations-avancees-proteines-boissons",
            "atelier-fermentations-pro",
            "data-diagram-id=\"spectre-fermentations-maison\"",
            "fermentations-miso-tempeh-kefir.webp",
            "widget-fermentations-pro.js",
        ),
        (
            "sylviculture-paysanne-trognes-bois",
            "atelier-foret-trognes",
            "data-diagram-id=\"cycle-trogne-taillis-bois\"",
            "foret-trognes-taillis-piquets.webp",
            "widget-foret-trognes.js",
        ),
        (
            "bucheronnage-securite-abattage-fendage",
            "atelier-bucheronnage",
            "data-diagram-id=\"geometrie-abattage-directionnel\"",
            "bucheronnage-abattage-merlin-epi.webp",
            "widget-bucheronnage.js",
        ),
        (
            "fauchage-faux-foin-plessage-haie",
            "atelier-faux-plessage",
            "data-diagram-id=\"battage-faux-plessage-haie\"",
            "fauchage-faux-enclumette-plessage.webp",
            "widget-faux-plessage.js",
        ),
        (
            "hydrologie-keyline-mares-sources",
            "atelier-hydrologie-mare",
            "data-diagram-id=\"coupe-mare-baissiere-keyline\"",
            "mare-naturelle-baissiere-source.webp",
            "widget-hydrologie-mare.js",
        ),
        (
            "porc-plein-air-pisciculture-aquaponie",
            "atelier-porc-aquaponie",
            "data-diagram-id=\"cycle-aquaponie-vs-etang\"",
            "porc-plein-air-etang-aquaponie.webp",
            "widget-porc-aquaponie.js",
        ),
        (
            "sante-animale-soins-parasites-varroa",
            "atelier-sante-animale",
            "data-diagram-id=\"diagnostic-sante-elevage-varroa\"",
            "sante-animale-soins-varroa.webp",
            "widget-sante-animale.js",
        ),
        (
            "abattage-salaison-charcuterie-tannage",
            "atelier-salaison-tannage",
            "data-diagram-id=\"salaison-sure-tannage-vegetal\"",
            "salaison-charcuterie-tannage-cuir.webp",
            "widget-salaison-tannage.js",
        ),
        (
            "solaire-thermique-poele-masse-biogaz",
            "atelier-solaire-thermique",
            "data-diagram-id=\"thermosiphon-rocket-mass-heater\"",
            "solaire-thermique-poele-masse.webp",
            "widget-solaire-thermique.js",
        ),
        (
            "electricite-pratique-tableau-solaire-dc",
            "atelier-electricite-dc",
            "data-diagram-id=\"tableau-electrique-chute-dc\"",
            "electricite-tableau-multimetre-dc.webp",
            "widget-electricite-dc.js",
        ),
        (
            "plomberie-hydraulique-raccords-pompes",
            "atelier-plomberie-pompes",
            "data-diagram-id=\"raccords-plomberie-surpresseur\"",
            "plomberie-raccords-surpresseur.webp",
            "widget-plomberie-pompes.js",
        ),
        (
            "menuiserie-petite-charpente-toiture",
            "atelier-charpente-bois",
            "data-diagram-id=\"assemblages-charpente-contreventement\"",
            "menuiserie-assemblages-charpente.webp",
            "widget-charpente-bois.js",
        ),
        (
            "mecanique-legere-moteurs-velo-soudure",
            "atelier-mecanique-soudure",
            "data-diagram-id=\"entretien-moteur-soudure-arc\"",
            "mecanique-moteur-velo-soudure.webp",
            "widget-mecanique-soudure.js",
        ),
        (
            "renovation-ecologique-bati-ancien",
            "atelier-renovation-ancien",
            "data-diagram-id=\"humidite-mur-ancien-chaux-chanvre\"",
            "renovation-mur-pierre-chaux.webp",
            "widget-renovation-ancien.js",
        ),
        (
            "ergonomie-maraichere-preserver-corps",
            "atelier-ergonomie-corps",
            "data-diagram-id=\"biomecanique-dos-postures-jardin\"",
            "ergonomie-maraichage-dos-charges.webp",
            "widget-ergonomie-corps.js",
        ),
        (
            "risques-biologiques-tiques-tetanos-plantes",
            "atelier-risques-terrain",
            "data-diagram-id=\"prevention-risques-biologiques-terrain\"",
            "risques-terrain-tique-vipere-seve.webp",
            "widget-risques-terrain.js",
        ),
        (
            "premiers-secours-terrain-atelier-trousse",
            "atelier-premiers-secours",
            "data-diagram-id=\"algorithme-premiers-secours-terrain\"",
            "premiers-secours-trousse-rurale.webp",
            "widget-premiers-secours.js",
        ),
        (
            "viticulture-bio-vigne-vinification",
            "atelier-vigne-vinification",
            "data-diagram-id=\"taille-guyot-royat-vinification\"",
            "vigne-bio-taille-vendange.webp",
            "widget-vigne-vinification.js",
        ),
        (
            "jardin-foret-pepiniere-arbres-stratification",
            "atelier-jardin-foret",
            "data-diagram-id=\"jardin-foret-strates-cepee\"",
            "jardin-foret-sept-strates.webp",
            "widget-jardin-foret.js",
        ),
        (
            "clotures-electriques-terrassement-chemins",
            "atelier-clotures-terrain",
            "data-diagram-id=\"cloture-electrique-prise-terre\"",
            "cloture-electrique-piquet-angle.webp",
            "widget-clotures-terrain.js",
        ),
        (
            "reproduction-elevage-couvaison-essaimage",
            "atelier-reproduction-elevage",
            "data-diagram-id=\"couvaison-mirage-colostrum-essaim\"",
            "reproduction-couvaison-essaim.webp",
            "widget-reproduction-elevage.js",
        ),
        (
            "champignons-sauvages-securite-mycologique",
            "atelier-champignons-sauvages",
            "data-diagram-id=\"champignons-surs-vs-mortels\"",
            "champignons-sauvages-anatomie.webp",
            "widget-champignons-sauvages.js",
        ),
        (
            "distillation-hydrolats-seves-sucres-sel",
            "atelier-hydrolats-seves",
            "data-diagram-id=\"distillation-hydrolat-seves-sel\"",
            "alambic-hydrolat-seve-bouleau.webp",
            "widget-hydrolats-seves.js",
        ),
        (
            "couture-utilitaire-reparation-cuir-textiles",
            "atelier-couture-cuir",
            "data-diagram-id=\"points-couture-toile-ciree\"",
            "couture-utilitaire-cuir-toile-ciree.webp",
            "widget-couture-cuir.js",
        ),
        (
            "phytoepuration-habitat-eaux-grises-spanc",
            "atelier-phytoepuration-maison",
            "data-diagram-id=\"filtre-plante-roseaux-habitat\"",
            "phytoepuration-habitat-roseaux.webp",
            "widget-phytoepuration-maison.js",
        ),
        (
            "resilience-coupures-crise-radio-autonomie",
            "atelier-resilience-crise",
            "data-diagram-id=\"plan-autonomie-coupure-72h-15j\"",
            "resilience-crise-radio-kit72h.webp",
            "widget-resilience-crise.js",
        ),
        (
            "vie-collective-ecolieux-gouvernance-partage",
            "atelier-vie-collective",
            "data-diagram-id=\"gouvernance-ecolieu-mutualisation\"",
            "vie-collective-ecolieu-atelier.webp",
            "widget-vie-collective.js",
        ),
        (
            "adaptation-changement-climatique-invasives",
            "atelier-climat-2050",
            "data-diagram-id=\"adaptation-climat-2050-analogues\"",
            "climat-futur-analogues-invasives.webp",
            "widget-climat-2050.js",
        ),
        (
            "design-global-terrain-masterplan-flux",
            "atelier-design-masterplan",
            "data-diagram-id=\"zonage-flux-masterplan-terrain\"",
            "design-masterplan-ferme-zonage.webp",
            "widget-design-masterplan.js",
        ),
        (
            "jardinage-adapte-pmr-seniors-enfants",
            "atelier-jardin-adapte",
            "data-diagram-id=\"ergonomie-bac-pmr-jardin-enfants\"",
            "potager-adapte-pmr-enfants.webp",
            "widget-jardin-adapte.js",
        ),
        (
            "serre-bioclimatique-adossee-walipini",
            "atelier-serre-bioclimatique",
            "data-diagram-id=\"bilan-thermique-serre-bioclimatique\"",
            "serre-bioclimatique-adossee-walipini.webp",
            "widget-serre-bioclimatique.js",
        ),
        (
            "genetique-potagere-selection-paysanne",
            "atelier-genetique-paysanne",
            "data-diagram-id=\"mendel-dehybridation-f1-landrace\"",
            "genetique-pollinisation-selection-paysanne.webp",
            "widget-genetique-paysanne.js",
        ),
        (
            "agrumes-olivier-fruitiers-subtropicaux",
            "atelier-agrumes-olivier",
            "data-diagram-id=\"conduite-agrumes-olivier-orangerie\"",
            "agrumes-olivier-orangerie-froide.webp",
            "widget-agrumes-olivier.js",
        ),
        (
            "nutrition-hivernale-antinutriments-nixtamalisation",
            "atelier-nutrition-autonomie",
            "data-diagram-id=\"micronutriments-antinutriments-nixtamal\"",
            "nutrition-hivernale-nixtamalisation-mais.webp",
            "widget-nutrition-autonomie.js",
        ),
        (
            "potager-littoral-embruns-cultures-aquatiques",
            "atelier-littoral-aquatique",
            "data-diagram-id=\"haie-littorale-cressonniere-aquatique\"",
            "potager-littoral-cressonniere-azolla.webp",
            "widget-littoral-aquatique.js",
        ),
        (
            "cultures-specialisees-lin-houblon-safran-truffe",
            "atelier-cultures-specialisees",
            "data-diagram-id=\"rouissage-lin-houblonniere-safran\"",
            "lin-textile-houblon-safran-truffe.webp",
            "widget-cultures-specialisees.js",
        ),
        (
            "tresorerie-bfr-comptabilite-aides-retraite",
            "atelier-tresorerie-bfr",
            "data-diagram-id=\"courbe-tresorerie-bfr-maraicher\"",
            "tresorerie-bfr-comptabilite-ferme.webp",
            "widget-tresorerie-bfr.js",
        ),
        (
            "commercialisation-marche-amap-main-doeuvre",
            "atelier-vente-main-doeuvre",
            "data-diagram-id=\"circuits-vente-cadre-legal-travail\"",
            "etal-marche-amap-equipe-ferme.webp",
            "widget-vente-main-doeuvre.js",
        ),
        (
            "cuisine-autonomie-four-pain-fumage-shoyu",
            "atelier-four-fumage-cuisine",
            "data-diagram-id=\"four-a-pain-courbe-fumage-froid\"",
            "four-a-pain-fumoir-shoyu-autonomie.webp",
            "widget-four-fumage-cuisine.js",
        ),
        (
            "volailles-rustiques-oies-dindes-chiens-protection",
            "atelier-volailles-protection",
            "data-diagram-id=\"comparatif-volailles-chien-protection\"",
            "volailles-rustiques-oies-patou.webp",
            "widget-volailles-protection.js",
        ),
        (
            "peche-eau-douce-gestion-poisson",
            "atelier-peche-poisson",
            "data-diagram-id=\"zones-rivieres-preparation-poisson\"",
            "peche-eau-douce-poissons-preparation.webp",
            "widget-peche-poisson.js",
        ),
        (
            "herboristerie-galenique-droguerie-naturelle",
            "atelier-herboristerie-droguerie",
            "data-diagram-id=\"extractions-galeniques-droguerie-chimie\"",
            "herboristerie-galenique-droguerie-naturelle.webp",
            "widget-herboristerie-droguerie.js",
        ),
        (
            "atelier-bois-manuel-affutage-metal-froid",
            "atelier-bois-metal",
            "data-diagram-id=\"affutage-ciseau-taraudage-metal\"",
            "atelier-bois-rabot-metal-taraudage.webp",
            "widget-bois-metal.js",
        ),
        (
            "maconnerie-chaux-couverture-zinguerie",
            "atelier-chaux-couverture",
            "data-diagram-id=\"enduit-chaux-3-couches-couverture-solin\"",
            "maconnerie-chaux-couverture-zinguerie.webp",
            "widget-chaux-couverture.js",
        ),
        (
            "electronique-pratique-soudure-batteries-bms",
            "atelier-electronique-bms",
            "data-diagram-id=\"diagnostic-panne-soudure-etain-bms\"",
            "electronique-reparation-soudure-bms.webp",
            "widget-electronique-bms.js",
        ),
        (
            "securite-incendie-ramonage-old-inondations",
            "atelier-incendie-old",
            "data-diagram-id=\"fumisterie-dtu241-zone-old-50m\"",
            "securite-incendie-ramonage-old-coupe-feu.webp",
            "widget-incendie-old.js",
        ),
        (
            "maitrise-alliacees-pro",
            "atelier-alliacees-pro",
            "data-diagram-id=\"alliacees-photoperiode-mineuse\"",
            "alliacees-poireau-oignon-ail.webp",
            "widget-alliacees-pro.js",
        ),
        (
            "maitrise-brassicacees-pro",
            "atelier-brassicacees-pro",
            "data-diagram-id=\"brassicacees-calendrier-filets\"",
            "brassicacees-choux-diversite.webp",
            "widget-brassicacees-pro.js",
        ),
        (
            "porte-graines-bisannuels-banque-semences",
            "atelier-banque-semences",
            "data-diagram-id=\"vernalisation-banque-semences\"",
            "porte-graines-bisannuels-banque.webp",
            "widget-banque-semences.js",
        ),
        (
            "montage-baches-rotations-serre",
            "atelier-montage-serre",
            "data-diagram-id=\"ancrage-bache-palissage-serre\"",
            "montage-serre-tunnel-bache.webp",
            "widget-montage-serre.js",
        ),
        (
            "maraichage-tropical-outre-mer",
            "atelier-tropical-creole",
            "data-diagram-id=\"jardin-creole-strates-tropical\"",
            "jardin-creole-tropical-cultures.webp",
            "widget-tropical-creole.js",
        ),
        (
            "petits-fruits-lianes-verger-pro",
            "atelier-petits-fruits-pro",
            "data-diagram-id=\"taille-petits-fruits-lianes\"",
            "petits-fruits-lianes-palissage.webp",
            "widget-petits-fruits-pro.js",
        ),
        (
            "faune-sauvage-defense-cultures",
            "atelier-faune-defense",
            "data-diagram-id=\"defenses-cultures-faune-sauvage\"",
            "faune-sauvage-protections-cultures.webp",
            "widget-faune-defense.js",
        ),
        (
            "cartographie-ign-topographie-hors-ligne",
            "atelier-cartographie-ign",
            "data-diagram-id=\"courbes-niveau-bassin-versant\"",
            "carte-topographique-ign-boussole.webp",
            "widget-cartographie-ign.js",
        ),
        (
            "paturage-tournant-fourrages-hiver",
            "atelier-paturage-fourrages",
            "data-diagram-id=\"paddocks-ugb-bilan-fourrager\"",
            "paturage-tournant-paddocks-fourrage.webp",
            "widget-paturage-fourrages.js",
        ),
        (
            "bovins-rustiques-conduite-lait",
            "atelier-bovins-rustiques",
            "data-diagram-id=\"conduite-vache-rustique-an\"",
            "bovins-rustiques-prairie-traite.webp",
            "widget-bovins-rustiques.js",
        ),
        (
            "micro-elevages-bsf-escargots-spiruline",
            "atelier-micro-elevages",
            "data-diagram-id=\"boucle-bsf-spiruline-lombriculture\"",
            "micro-elevages-bsf-escargots-spiruline.webp",
            "widget-micro-elevages.js",
        ),
        (
            "conduite-rucher-extraction-frelon",
            "atelier-conduite-rucher",
            "data-diagram-id=\"calendrier-rucher-extraction-frelon\"",
            "rucher-extraction-miel-cire.webp",
            "widget-conduite-rucher.js",
        ),
        (
            "outillage-bio-intensif-manuel",
            "atelier-outillage-pro",
            "data-diagram-id=\"reglage-houe-semoir-baches\"",
            "outillage-bio-intensif-houe-semoir.webp",
            "widget-outillage-pro.js",
        ),
        (
            "droit-voisinage-bornage-servitudes-eau",
            "atelier-droit-voisinage",
            "data-diagram-id=\"distances-plantations-servitudes-eau\"",
            "bornage-servitudes-distances-terrain.webp",
            "widget-droit-voisinage.js",
        ),
        (
            "budget-domestique-transition-vie",
            "atelier-budget-transition",
            "data-diagram-id=\"trajectoire-budget-transition-5ans\"",
            "budget-transition-autonomie-plan.webp",
            "widget-budget-transition.js",
        ),
        (
            "silos-jauges-caveau-curing",
            "atelier-silos-caveau",
            "data-diagram-id=\"zones-hygrometrie-caveau-silo\"",
            "silo-jauge-caveau-conservation.webp",
            "widget-silos-caveau.js",
        ),
        (
            "cuisine-quotidienne-garde-manger",
            "atelier-cuisine-garde-manger",
            "data-diagram-id=\"rotation-peps-cuisine-saisons\"",
            "cuisine-garde-manger-reserves-hiver.webp",
            "widget-cuisine-garde-manger.js",
        ),
        (
            "peintures-finitions-naturelles-vitrerie",
            "atelier-peintures-vitrerie",
            "data-diagram-id=\"formules-peintures-naturelles-vitrage\"",
            "peinture-suedoise-badigeon-vitrerie.webp",
            "widget-peintures-vitrerie.js",
        ),
        (
            "terrassement-fondations-drainage-chantier",
            "atelier-fondations-drainage",
            "data-diagram-id=\"coupe-drainage-fondations-rga\"",
            "terrassement-fondations-drainage.webp",
            "widget-fondations-drainage.js",
        ),
        (
            "logistique-remorques-attelage-levage",
            "atelier-logistique-levage",
            "data-diagram-id=\"equilibrage-remorque-mouflage-poulies\"",
            "remorque-arrimage-mouflage-levage.webp",
            "widget-logistique-levage.js",
        ),
        (
            "sante-familiale-soins-courants",
            "atelier-soins-courants",
            "data-diagram-id=\"protocole-plaie-entorse-sro-alerte\"",
            "soins-familiaux-plaie-sro-trousse.webp",
            "widget-soins-courants.js",
        ),
    ];
    for (slug, widget_id, diagram_attr, plate, script_name) in m22_25_chapters {
        let res = app
            .clone()
            .oneshot(
                Request::get(format!("/cours/{slug}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK, "chapter {slug} failed");
        let html = body_text(res).await;
        assert!(
            html.contains(&format!("data-widget=\"{widget_id}\"")),
            "chapter {slug} missing widget {widget_id}"
        );
        assert!(
            html.contains(diagram_attr),
            "chapter {slug} missing diagram {diagram_attr}"
        );
        assert!(html.contains(plate), "chapter {slug} missing plate {plate}");
        assert!(
            html.contains("id=\"mission-terrain\""),
            "chapter {slug} missing field mission"
        );
        assert!(
            html.contains(&format!("/static/js/{script_name}?v=")),
            "chapter {slug} missing script {script_name}"
        );
        assert!(html.contains("id=\"quiz-data\""));
        assert!(!html.contains("onclick="));
    }

    // Glossary, crops, mushrooms, trees, diagnostics, calendar & sheets integrity loaded from TOML
    let catalog = CourseCatalog::load().expect("catalog");
    assert_eq!(catalog.modules.len(), 36);
    assert_eq!(catalog.published_order.len(), 171);
    assert!(catalog.glossary.len() >= 712);
    assert!(
        catalog.glossary.iter().all(|e| !e.image.is_empty()),
        "expected 100% of glossary entries to have an illustration"
    );
    assert_eq!(catalog.crops.len(), 70);
    assert_eq!(catalog.mushrooms.len(), 28);
    assert_eq!(catalog.trees.len(), 30);
    assert_eq!(catalog.diagnostics_categories.len(), 9);
    assert_eq!(catalog.diagnostics_cases.len(), 90);
    assert_eq!(catalog.calendar_months.len(), 12);
    assert_eq!(catalog.sheets.len(), 36);
    assert_eq!(catalog.climates.len(), 4);
    let mut seen_slugs = HashSet::new();
    for entry in &catalog.glossary {
        assert!(
            seen_slugs.insert(entry.slug.as_str()),
            "duplicate glossary slug {}",
            entry.slug
        );
        assert!(
            catalog.valid_chapters.contains(&entry.chapter_slug),
            "glossary term {} points to invalid chapter {}",
            entry.term,
            entry.chapter_slug
        );
    }

    let res = app
        .clone()
        .oneshot(Request::get("/glossaire").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let gloss = body_text(res).await;
    assert!(gloss.contains("id=\"terme-faim-d-azote\""));
    assert!(gloss.contains("id=\"terme-fenetre-persephone\""));
    assert!(gloss.contains("id=\"terme-glomaline\""));
    assert!(gloss.contains("id=\"terme-botulisme\""));
    assert!(gloss.contains("id=\"terme-azote\""));
    assert!(!gloss.contains("id=\"terme-limace\""));
    assert!(gloss.contains("id=\"terme-repiquage\""));
    assert!(gloss.contains("id=\"terme-echinococcose-alveolaire\""));
    assert!(gloss.contains("id=\"terme-conductivite-thermique-lambda\""));
    assert!(gloss.contains("id=\"terme-porte-greffe-arboricole\""));
    assert!(gloss.contains("id=\"terme-homologation-vasp\""));
    assert!(gloss.contains("class=\"glossary-card-thumb\""));
    assert!(gloss.contains("glossary-inline-term"));
    assert!(gloss.contains("/static/img/glossaire-echinococcose-alveolaire.webp?v="));
    assert!(gloss.contains("/static/img/glossaire-fanes.webp?v="));
    assert!(gloss.contains("/static/img/glossaire-tensiometre.webp?v="));
    assert!(gloss.contains("/static/img/glossaire-stolon.webp?v="));
    assert!(gloss.contains("/static/img/glossaire-montaison.webp?v="));
    let illustrated_glossary_count = catalog
        .glossary
        .iter()
        .filter(|g| !g.image_url.is_empty())
        .count();
    assert_eq!(
        illustrated_glossary_count,
        catalog.glossary.len(),
        "expected 100% accurately illustrated glossary terms, found {illustrated_glossary_count}/{}",
        catalog.glossary.len()
    );

    // Crops directory (/legumes) with 70 crops & fingerprinted thumbnails
    let res = app
        .clone()
        .oneshot(Request::get("/legumes").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let crops_html = body_text(res).await;
    assert!(crops_html.contains("id=\"legume-carotte\""));
    assert!(crops_html.contains("/static/img/legume-carotte.webp?v="));
    assert!(crops_html.contains("id=\"legume-pomme-de-terre\""));
    assert!(crops_html.contains("id=\"legume-asperge\""));
    assert!(crops_html.contains("id=\"legume-chou-rave\""));
    assert!(crops_html.contains("id=\"legume-ble-sarrasin\""));
    assert!(crops_html.contains("id=\"legume-soja-edamame\""));
    assert!(crops_html.contains("id=\"legume-lin-chanvre-colza\""));
    assert!(crops_html.contains("/static/img/legume-patate-douce.webp?v="));
    assert!(crops_html.contains("data-climate-select=\"mediterraneen\""));

    // Fruits directory (/fruits) with 46 species, Delachaux watercolor portraits & guild links
    let res = app
        .clone()
        .oneshot(Request::get("/fruits").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let fruits_html = body_text(res).await;
    assert!(fruits_html.contains("id=\"fruits-root\""));
    assert!(fruits_html.contains("id=\"fruit-pommier\""));
    assert!(fruits_html.contains("/static/img/fruit-pommier.webp?v="));
    assert!(fruits_html.contains("id=\"fruit-figuier\""));
    assert!(fruits_html.contains("/static/img/fruit-figuier.webp?v="));
    assert!(fruits_html.contains("id=\"fruit-citronnier\""));
    assert!(fruits_html.contains("id=\"fruit-asiminier\""));
    assert!(fruits_html.contains("id=\"fruit-chataignier\""));
    assert!(fruits_html.contains("id=\"fruit-pistachier\""));
    assert!(fruits_html.contains("id=\"fruit-canneberge\""));
    assert!(fruits_html.contains("href=\"#fruit-poirier\""));
    assert!(fruits_html.contains("id=\"fruits-data\""));
    assert!(fruits_html.contains("data-fruit-climate=\"mediterraneen\""));
    assert!(!fruits_html.contains("onclick="));

    // Animals directory (/animaux) with 54 species, Delachaux watercolor portraits & cohabitation links
    let res = app
        .clone()
        .oneshot(Request::get("/animaux").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let animals_html = body_text(res).await;
    assert!(animals_html.contains("id=\"animals-root\""));
    assert!(animals_html.contains("id=\"animal-poule-pondeuse\""));
    assert!(animals_html.contains("/static/img/animal-poule-pondeuse.webp?v="));
    assert!(animals_html.contains("id=\"animal-canard-coureur-indien\""));
    assert!(animals_html.contains("id=\"animal-oie-fermiere\""));
    assert!(animals_html.contains("id=\"animal-porc-plein-air\""));
    assert!(animals_html.contains("id=\"animal-carpe-tanche-etang\""));
    assert!(animals_html.contains("id=\"animal-herisson\""));
    assert!(animals_html.contains("/static/img/animal-herisson.webp?v="));
    assert!(animals_html.contains("id=\"animal-renard\""));
    assert!(animals_html.contains("/static/img/animal-renard.webp?v="));
    assert!(animals_html.contains("id=\"animal-chat\""));
    assert!(animals_html.contains("/static/img/animal-chat.webp?v="));
    assert!(animals_html.contains("id=\"animal-abeille-domestique\""));
    assert!(animals_html.contains("id=\"animal-cheval-de-trait\""));
    assert!(animals_html.contains("id=\"animal-tique-ixodes\""));
    assert!(animals_html.contains("id=\"animal-vipere-vs-couleuvre\""));
    assert!(animals_html.contains("href=\"#animal-canard-coureur-indien\""));
    assert!(animals_html.contains("id=\"animals-data\""));
    assert!(!animals_html.contains("onclick="));

    // Wild plants directory (/plantes-sauvages) with 51 species (incl. 12 toxiques & invasives)
    let res = app
        .clone()
        .oneshot(
            Request::get("/plantes-sauvages")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let wild_html = body_text(res).await;
    assert!(wild_html.contains("id=\"wild-plants-root\""));
    assert!(wild_html.contains("id=\"sauvage-ortie-dioique\""));
    assert!(wild_html.contains("/static/img/sauvage-ortie-dioique.webp?v="));
    assert!(wild_html.contains("id=\"sauvage-ail-des-ours\""));
    assert!(wild_html.contains("id=\"sauvage-amadouvier\""));
    assert!(wild_html.contains("id=\"sauvage-saule-osier\""));
    assert!(wild_html.contains("id=\"sauvage-grande-cigue\""));
    assert!(wild_html.contains("id=\"sauvage-datura-stramoine\""));
    assert!(wild_html.contains("id=\"sauvage-berce-du-caucase\""));
    assert!(wild_html.contains("id=\"sauvage-renouee-du-japon\""));
    assert!(wild_html.contains("data-category=\"toxiques-et-invasives\""));
    assert!(wild_html.contains("id=\"wild-plants-data\""));
    assert!(!wild_html.contains("onclick="));

    // Mushrooms directory (/champignons) with 28 species (incl. 8 deadly/toxic European species)
    let res = app
        .clone()
        .oneshot(Request::get("/champignons").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let mush_html = body_text(res).await;
    assert!(mush_html.contains("id=\"mushrooms-root\""));
    assert!(mush_html.contains("Atlas des 28 champignons"));
    assert!(mush_html.contains("id=\"champignon-cepe-de-bordeaux\""));
    assert!(mush_html.contains("/static/img/champignon-cepe-de-bordeaux.webp?v="));
    assert!(mush_html.contains("id=\"champignon-girolle\""));
    assert!(mush_html.contains("id=\"champignon-amanite-phalloide\""));
    assert!(mush_html.contains("id=\"champignon-gyromitre\""));
    assert!(mush_html.contains("id=\"champignon-galere-marginee\""));
    assert!(mush_html.contains("is-toxic-card"));
    assert!(mush_html.contains("id=\"mushrooms-data\""));
    assert!(mush_html.contains("/static/js/page-mushrooms.js?v="));
    assert!(!mush_html.contains("onclick="));

    // Trees directory (/arbres) with 30 useful trees, hedgerow & toxic/invasive species
    let res = app
        .clone()
        .oneshot(Request::get("/arbres").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let trees_html = body_text(res).await;
    assert!(trees_html.contains("id=\"trees-root\""));
    assert!(trees_html.contains("Atlas des 30 arbres utiles"));
    assert!(trees_html.contains("id=\"arbre-chene-pedoncule-sessile\""));
    assert!(trees_html.contains("/static/img/arbre-chene-pedoncule-sessile.webp?v="));
    assert!(trees_html.contains("id=\"arbre-robinier-faux-acacia\""));
    assert!(trees_html.contains("id=\"arbre-if-commun-toxique\""));
    assert!(trees_html.contains("id=\"trees-data\""));
    assert!(trees_html.contains("/static/js/page-trees.js?v="));
    assert!(!trees_html.contains("onclick="));

    // SOS Potager, Verger, Sol, Élevage, Conserves & Habitat diagnostic page (/diagnostic) with 90 cases across 9 categories
    let res = app
        .clone()
        .oneshot(Request::get("/diagnostic").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let diag_html = body_text(res).await;
    assert!(diag_html.contains("id=\"diagnostic-root\""));
    assert!(diag_html.contains("data-diag-cat=\"feuilles\""));
    assert!(diag_html.contains("data-diag-cat=\"verger\""));
    assert!(diag_html.contains("data-diag-cat=\"elevage\""));
    assert!(diag_html.contains("data-diag-cat=\"sol-compost\""));
    assert!(diag_html.contains("data-diag-cat=\"conserves-fermentations\""));
    assert!(diag_html.contains("data-diag-cat=\"habitat-energie-eau\""));
    assert!(diag_html.contains("id=\"cas-mildiou-tomate\""));
    assert!(diag_html.contains("id=\"cas-cloque-pecher\""));
    assert!(diag_html.contains("id=\"cas-punaise-verte-diabolique\""));
    assert!(diag_html.contains("id=\"cas-cladosporiose-serre\""));
    assert!(diag_html.contains("id=\"cas-sciarides-pepiniere\""));
    assert!(diag_html.contains("id=\"cas-poux-rouges-poulailler\""));
    assert!(diag_html.contains("id=\"cas-compost-anaerobie\""));
    assert!(diag_html.contains("id=\"cas-bocal-bombe-botulisme\""));
    assert!(diag_html.contains("id=\"cas-bistre-refoulement-poele\""));
    assert!(diag_html.contains("/static/img/serre-tunnel-aeration.webp?v="));
    assert!(diag_html.contains("id=\"cas-larve-coccinelle\""));
    assert!(!diag_html.contains("onclick="));

    // Printable Sheets: 36 sheets + dynamic Fiche 2 + single-sheet print buttons, no inline onclick
    let res = app
        .clone()
        .oneshot(Request::get("/fiches").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let sheets = body_text(res).await;
    assert!(sheets.contains("id=\"fiche-2\""));
    assert!(sheets.contains("Pomme de terre"));
    assert!(sheets.contains("Poireau"));
    assert!(sheets.contains("Oignon"));
    assert!(sheets.contains("id=\"fiche-4\""));
    assert!(sheets.contains("data-sheet-climate=\"continental\""));
    assert!(sheets.contains("id=\"fiche-12\""));
    assert!(sheets.contains("id=\"fiche-22\""));
    assert!(sheets.contains("data-print-sheet=\"fiche-22\""));
    assert!(sheets.contains("id=\"fiche-24\""));
    assert!(sheets.contains("data-print-sheet=\"fiche-24\""));
    assert!(sheets.contains("id=\"fiche-25\""));
    assert!(sheets.contains("id=\"fiche-30\""));
    assert!(sheets.contains("data-print-sheet=\"fiche-30\""));
    assert!(sheets.contains("id=\"fiche-31\""));
    assert!(sheets.contains("id=\"fiche-36\""));
    assert!(sheets.contains("data-print-sheet=\"fiche-36\""));
    assert!(sheets.contains("id=\"print-sheets-btn\""));
    assert!(!sheets.contains("onclick="));

    // Dashboard (/carnet): Bed Calculator + 4-Year Plot Planner + Seedbank + Orchard + Autonomy + Flashcards + JSON Export/Import
    let res = app
        .clone()
        .oneshot(Request::get("/carnet").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let carnet = body_text(res).await;
    assert!(carnet.contains("id=\"bed-calc-box\""));
    assert!(carnet.contains("id=\"plot-planner-section\""));
    assert!(carnet.contains("id=\"plot-planner-table\""));
    assert!(carnet.contains("id=\"seedbank-section\""));
    assert!(carnet.contains("id=\"orchard-section\""));
    assert!(carnet.contains("id=\"autonomy-section\""));
    assert!(carnet.contains("id=\"flashcards-section\""));
    assert!(carnet.contains("id=\"calc-crop-select\""));
    assert!(carnet.contains("id=\"export-carnet-btn\""));
    assert!(carnet.contains("id=\"import-carnet-input\""));
    assert!(carnet.contains("id=\"dashboard-crops-data\""));
    assert!(carnet.contains("id=\"dashboard-fruits-data\""));
    assert!(carnet.contains("id=\"dashboard-animals-data\""));
    assert!(carnet.contains("id=\"dashboard-wild-plants-data\""));
    assert!(carnet.contains("id=\"dashboard-mushrooms-data\""));
    assert!(carnet.contains("id=\"dashboard-trees-data\""));
    assert!(carnet.contains("id=\"dashboard-diagnostics-data\""));

    // SEO & search index & PWA endpoints
    let robots = app
        .clone()
        .oneshot(Request::get("/robots.txt").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(robots.status(), StatusCode::OK);
    assert!(body_text(robots)
        .await
        .contains("Sitemap: https://maraichage.johanbaskovec.fr/sitemap.xml"));

    let sitemap = app
        .clone()
        .oneshot(Request::get("/sitemap.xml").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(sitemap.status(), StatusCode::OK);
    let sm_xml = body_text(sitemap).await;
    assert!(sm_xml.contains("/cours/plan-potager-associations-vivaces"));
    assert!(sm_xml.contains("/cours/transformation-conservation-complete"));
    assert!(sm_xml.contains("/cours/faire-un-feu-et-rechauds"));
    assert!(sm_xml.contains("/cours/beurre-creme-fromages-maison"));
    assert!(sm_xml.contains("/cours/vannerie-osier-paniers-plessis"));
    assert!(sm_xml.contains("/cours/electronique-pratique-soudure-batteries-bms"));
    assert!(sm_xml.contains("/cours/securite-incendie-ramonage-old-inondations"));
    assert!(sm_xml.contains("/cours/maitrise-alliacees-pro"));
    assert!(sm_xml.contains("/cours/sante-familiale-soins-courants"));
    assert!(sm_xml.contains("/premiers-gestes"));
    assert!(sm_xml.contains("/bases-sciences"));
    assert!(sm_xml.contains("/examen"));
    assert!(sm_xml.contains("/legumes"));
    assert!(sm_xml.contains("/fruits"));
    assert!(sm_xml.contains("/animaux"));
    assert!(sm_xml.contains("/plantes-sauvages"));
    assert!(sm_xml.contains("/champignons"));
    assert!(sm_xml.contains("/arbres"));
    assert!(sm_xml.contains("/diagnostic"));

    let search = app
        .clone()
        .oneshot(
            Request::get("/search-index.json")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(search.status(), StatusCode::OK);
    let search_json: serde_json::Value = serde_json::from_str(&body_text(search).await).unwrap();
    let search_arr = search_json.as_array().unwrap();
    assert!(search_arr.len() >= 120);
    assert!(
        search_arr.iter().any(|x| x["kind"] == "diagnostic"),
        "search index should contain diagnostic entries"
    );
    assert!(
        search_arr.iter().any(|x| x["kind"] == "fruit"),
        "search index should contain fruit entries"
    );
    assert!(
        search_arr.iter().any(|x| x["kind"] == "animal"),
        "search index should contain animal entries"
    );
    assert!(
        search_arr.iter().any(|x| x["kind"] == "sauvage"),
        "search index should contain wild plant entries"
    );
    assert!(
        search_arr.iter().any(|x| x["kind"] == "champignon"),
        "search index should contain mushroom entries"
    );

    let manifest = app
        .clone()
        .oneshot(
            Request::get("/manifest.webmanifest")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(manifest.status(), StatusCode::OK);
    assert!(body_text(manifest)
        .await
        .contains("L'Atelier du Sol Vivant"));

    let sw = app
        .clone()
        .oneshot(Request::get("/sw.js").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(sw.status(), StatusCode::OK);
    assert_eq!(sw.headers().get("service-worker-allowed").unwrap(), "/");
    let sw_body = body_text(sw).await;
    assert!(sw_body.contains("\"/diagnostic\""));
    assert!(sw_body.contains("\"/champignons\""));
    assert!(sw_body.contains("\"/arbres\""));
    assert!(sw_body.contains("\"/premiers-gestes\""));

    // 404 page
    let res = app
        .clone()
        .oneshot(Request::get("/introuvable").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::NOT_FOUND);
    let nf = body_text(res).await;
    assert!(nf.contains("Cette planche est encore en jachère"));

    // Fingerprinted modular CSS bundle served immutable; unversioned CSS supports Strong + Weak ETag 304
    let versioned_css_url = asset_url("css/style.css");
    let v_css = app
        .clone()
        .oneshot(
            Request::get(&versioned_css_url)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(v_css.status(), StatusCode::OK);
    assert!(v_css
        .headers()
        .get(header::CACHE_CONTROL)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("immutable"));
    let css_body = body_text(v_css).await;
    assert!(css_body.contains(".site-header"));
    assert!(css_body.contains(".interactive-lab"));
    assert!(css_body.contains(".glossary-grid"));
    assert!(css_body.contains(".diag-card"));
    assert!(css_body.contains(".bed-calc-box"));

    let css_res = app
        .clone()
        .oneshot(
            Request::get("/static/css/style.css")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(css_res.status(), StatusCode::OK);
    let etag = css_res
        .headers()
        .get(header::ETAG)
        .expect("etag on style.css")
        .to_str()
        .unwrap()
        .to_string();

    for inm in [
        etag.clone(),
        format!("W/{etag}"),
        format!("\"other\", W/{etag}"),
    ] {
        let css_304 = app
            .clone()
            .oneshot(
                Request::get("/static/css/style.css")
                    .header(header::IF_NONE_MATCH, inm)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(css_304.status(), StatusCode::NOT_MODIFIED);
    }

    // WOFF2 font served immutable and NOT gzip-recompressed
    let font_res = app
        .clone()
        .oneshot(
            Request::get("/static/fonts/newsreader-normal-400-latin.woff2")
                .header(header::ACCEPT_ENCODING, "gzip")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(font_res.status(), StatusCode::OK);
    assert!(font_res.headers().get(header::CONTENT_ENCODING).is_none());
    assert!(font_res
        .headers()
        .get(header::CACHE_CONTROL)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("immutable"));

    // Favicon + ETag
    let fav_res = app
        .clone()
        .oneshot(Request::get("/favicon.ico").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(fav_res.status(), StatusCode::OK);
    let fav_etag = fav_res
        .headers()
        .get(header::ETAG)
        .unwrap()
        .to_str()
        .unwrap()
        .to_string();
    let fav_304 = app
        .clone()
        .oneshot(
            Request::get("/favicon.ico")
                .header(header::IF_NONE_MATCH, fav_etag)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(fav_304.status(), StatusCode::NOT_MODIFIED);

    // Capstone simulator page (/defi) with 4 scenarios
    let res = app
        .clone()
        .oneshot(Request::get("/defi").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let defi_html = body_text(res).await;
    assert!(defi_html.contains("4 scénarios"));
    assert!(defi_html.contains("Crise 15 j"));
    assert!(defi_html.contains("id=\"challenge-mount\""));
    assert!(defi_html.contains("/static/js/page-challenge.js?v="));
    assert!(!defi_html.contains("onclick="));

    // Science basics page (/bases-sciences, 16 plates), Premiers Gestes (/premiers-gestes, 20 gestes) & Grand Examen Final (/examen, 7 parcours)
    let sci_res = app
        .clone()
        .oneshot(Request::get("/bases-sciences").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(sci_res.status(), StatusCode::OK);
    let sci_html = body_text(sci_res).await;
    assert!(sci_html.contains("Bases de physique-chimie &amp; sciences du jardinier autonome"));
    assert!(sci_html.contains("Bases de chimie du sol"));
    assert!(sci_html.contains("/static/img/science-ions-charges.webp?v="));
    assert!(sci_html.contains("/static/img/science-echelle-ph.webp?v="));
    assert!(sci_html.contains("/static/img/science-humus-compost.webp?v="));
    assert!(sci_html.contains("/static/img/science-roche-silice.webp?v="));
    assert!(sci_html.contains("/static/img/science-molecules-plante.webp?v="));
    assert!(sci_html.contains("/static/img/science-capillarite-osmose.webp?v="));
    assert!(sci_html.contains("/static/img/schema-unites-jardinier.webp?v="));
    assert!(sci_html.contains("id=\"unites-conversions\""));
    assert!(sci_html.contains("id=\"cat-energie-habitat\""));
    assert!(sci_html.contains("/static/img/science-electricite-energie.webp?v="));
    assert!(sci_html.contains("/static/img/science-thermique-paroi.webp?v="));
    assert!(sci_html.contains("/static/img/science-calories-alimentation.webp?v="));
    assert!(sci_html.contains("/static/img/science-conservation-ph-aw.webp?v="));
    assert!(sci_html.contains("/static/img/science-biologie-cellule-microbes.webp?v="));
    assert!(sci_html.contains("/static/img/science-genetique-mendel.webp?v="));
    assert!(sci_html.contains("/static/img/science-cycles-carbone-azote.webp?v="));
    assert!(sci_html.contains("/static/img/science-mecanique-leviers-poulies.webp?v="));
    assert!(sci_html.contains("/static/img/science-hydraulique-pression-pertes.webp?v="));
    assert!(sci_html.contains("glossary-inline-term"));
    assert!(sci_html.contains("data-ref-slug=\"ion\""));
    assert!(sci_html.contains("data-ref-slug=\"mineral\""));
    assert!(
        sci_html.contains("data-ref-slug=\"ph-du-sol\"")
            || sci_html.contains("data-ref-slug=\"sol-acide\"")
    );
    assert!(sci_html.contains("data-ref-slug=\"dissolution\""));
    assert!(sci_html.contains("hydrogène"));
    assert!(!sci_html.contains("onclick="));
    let title_start = sci_html.find("<title>").expect("title");
    let title_end = sci_html.find("</title>").expect("title close");
    assert!(!sci_html[title_start..title_end].contains("glossary-inline-term"));

    let pg_res = app
        .clone()
        .oneshot(
            Request::get("/premiers-gestes")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(pg_res.status(), StatusCode::OK);
    let pg_html = body_text(pg_res).await;
    assert!(pg_html.contains("Les 20 gestes fondamentaux"));
    assert!(pg_html.contains("Volet I : Les 10 premiers gestes du potager"));
    assert!(pg_html.contains("Volet II : Les 10 gestes du verger"));
    assert!(pg_html.contains("/static/img/geste-semer-trois-modes.webp?v="));
    assert!(pg_html.contains("/static/img/geste-plomber-capillarite.webp?v="));
    assert!(pg_html.contains("/static/img/geste-eclaircir-ciseaux.webp?v="));
    assert!(pg_html.contains("/static/img/geste-repiquer-profondeur.webp?v="));
    assert!(pg_html.contains("/static/img/test-boule-sol-ressuye.webp?v="));
    assert!(pg_html.contains("/static/img/geste-sarcler-vs-biner.webp?v="));
    assert!(pg_html.contains("/static/img/geste-butter-butte.webp?v="));
    assert!(pg_html.contains("/static/img/geste-pincer-gourmand.webp?v="));
    assert!(pg_html.contains("/static/img/geste-terreau-semis-vs-universel.webp?v="));
    assert!(pg_html.contains("/static/img/geste-demarrer-petit-planches.webp?v="));
    assert!(pg_html.contains("/static/img/geste-coupe-bourgeon-exterieur.webp?v="));
    assert!(pg_html.contains("/static/img/geste-pralinage-racines.webp?v="));
    assert!(pg_html.contains("/static/img/geste-affutage-pierre-eau.webp?v="));
    assert!(pg_html.contains("/static/img/geste-battage-faux-enclumette.webp?v="));
    assert!(pg_html.contains("/static/img/geste-noeud-chaise-cabestan.webp?v="));
    assert!(pg_html.contains("/static/img/geste-scie-coupe-droite.webp?v="));
    assert!(pg_html.contains("/static/img/geste-vat-multimetre.webp?v="));
    assert!(pg_html.contains("/static/img/geste-percer-cheviller.webp?v="));
    assert!(pg_html.contains("/static/img/geste-etancheite-filasse-ptfe.webp?v="));
    assert!(pg_html.contains("/static/img/geste-port-charge-dos-droit.webp?v="));
    assert!(!pg_html.contains("onclick="));

    let exam_res = app
        .clone()
        .oneshot(Request::get("/examen").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(exam_res.status(), StatusCode::OK);
    let exam_html = body_text(exam_res).await;
    assert!(exam_html.contains("171 Chapitres"));
    assert!(exam_html.contains("7 Diplômes de Spécialité"));
    assert!(exam_html.contains("id=\"exam-mount\""));
    assert!(exam_html.contains("id=\"exam-bank-data\""));
    assert!(exam_html.contains("/static/js/page-examen.js?v="));
    assert!(!exam_html.contains("onclick="));

    // Every glossary entry (712+) uses one of the 4 canonical filter categories and has an initial letter
    assert!(
        catalog.glossary.len() >= 712,
        "expected >= 712 glossary entries, found {}",
        catalog.glossary.len()
    );
    for entry in &catalog.glossary {
        assert!(
            matches!(
                entry.category_key.as_str(),
                "sol" | "botanique" | "gestes" | "ecologie"
            ),
            "non-canonical glossary category '{}' on '{}'",
            entry.category_key,
            entry.slug
        );
        assert!(
            !entry.initial_letter.is_empty(),
            "glossary entry '{}' is missing initial_letter",
            entry.slug
        );
    }

    // Every crop explains why allies work and why certain neighbors should be avoided
    for crop in &catalog.crops {
        assert!(
            !crop.companions_reason.trim().is_empty(),
            "missing companions_reason on crop '{}'",
            crop.slug
        );
        assert!(
            !crop.avoid_reason.trim().is_empty(),
            "missing avoid_reason on crop '{}'",
            crop.slug
        );
    }

    // Every fruit entry (46 total) has valid portrait, plant/harvest months, rootstock, soil, and guild reasons
    assert_eq!(catalog.fruits.len(), 46, "expected 46 fruits in catalog");
    for fruit in &catalog.fruits {
        assert!(
            !fruit.image_url.is_empty(),
            "missing portrait on fruit '{}'",
            fruit.slug
        );
        assert!(
            !fruit.plant_months.is_empty(),
            "missing plant_months on fruit '{}'",
            fruit.slug
        );
        assert!(
            !fruit.harvest_months.is_empty(),
            "missing harvest_months on fruit '{}'",
            fruit.slug
        );
        assert!(
            !fruit.rootstock_form.trim().is_empty(),
            "missing rootstock_form on fruit '{}'",
            fruit.slug
        );
        assert!(
            !fruit.soil_need.trim().is_empty(),
            "missing soil_need on fruit '{}'",
            fruit.slug
        );
        assert!(
            !fruit.companions_reason.trim().is_empty(),
            "missing companions_reason on fruit '{}'",
            fruit.slug
        );
        assert!(
            !fruit.avoid_reason.trim().is_empty(),
            "missing avoid_reason on fruit '{}'",
            fruit.slug
        );
    }

    // Every animal entry (54 total) has valid portrait, active months, regulation, and resolved cohabitation links
    assert_eq!(catalog.animals.len(), 54, "expected 54 animals in catalog");
    for animal in &catalog.animals {
        assert!(
            !animal.image_url.is_empty(),
            "missing portrait on animal '{}'",
            animal.slug
        );
        assert!(
            !animal.active_months.is_empty(),
            "missing active_months on animal '{}'",
            animal.slug
        );
        assert!(
            !animal.regulation.trim().is_empty(),
            "missing regulation on animal '{}'",
            animal.slug
        );
        assert!(
            !animal.companions_reason.trim().is_empty(),
            "missing companions_reason on animal '{}'",
            animal.slug
        );
        assert!(
            !animal.avoid_reason.trim().is_empty(),
            "missing avoid_reason on animal '{}'",
            animal.slug
        );
    }

    // Verify no insects/animals remain in glossary and split terms exist separately
    let glossary_slugs: HashSet<&str> = catalog.glossary.iter().map(|g| g.slug.as_str()).collect();
    for moved in [
        "carabe",
        "coccinelle",
        "syrphe",
        "chrysope",
        "canard-coureur-indien",
        "limace",
        "puceron",
        "altise",
        "doryphore",
        "pieride",
        "taupin",
        "sciarides",
        "campagnol-terrestre",
        "frelon-asiatique",
        "varroa",
        "renard",
        "chat",
        "nematode",
        "mouche-carotte",
        "mineuse-poireau",
        "aleurode-noctuelle",
        "vers-aneciques",
    ] {
        assert!(
            !glossary_slugs.contains(moved),
            "animal/insect '{moved}' should have been moved out of glossary"
        );
    }
    for required_slug in [
        "godet",
        "caissette",
        "plaque-alveolee",
        "bar-pression",
        "micron",
        "amendement",
        "engrais",
        "engrais-organique",
        "agronomie",
        "permaculture",
        "agroecologie",
        "bechage",
        "pesticide",
        "guano",
        "sang-seche",
        "corne-broyee",
        "patentkali",
        "biocontrole",
        "maraichage",
        "bio-intensif",
        "inrae",
        "itab",
        "grab",
        "autogame",
        "allogame",
        "pollinisation",
        "pollen",
        "rameau",
        "plant",
        "semis",
        "pepiniere",
        "terreau",
        "terreau-special-semis",
        "terreau-plantation",
        "toile-de-jute",
        "geotextile",
        "composteur",
        "acide-oxalique",
        "glycoalcaloides",
        "vannerie",
        "produits-chimiques-de-synthese",
        "esprit-scientifique",
        "pedologie",
        "ligneux",
        "perlite",
        "pouzzolane",
        "bulbe",
        "race-rustique",
        "coryza",
        "meteorisation",
        "enterotoxemie",
        "coccidiose",
        "myxomatose",
        "vhd1",
        "vhd2",
        "collembole",
        "cloporte",
        "acarien",
        "matieres-carbonees",
        "sulfate",
        "chlorure",
        "calcium",
        "fer",
        "mineral",
        "quartz",
        "nutriments-mineraux",
        "phosphate",
        "sol-acide",
        "oxydes-fer-aluminium",
        "attraction-electrostatique",
        "adsorption",
        "fongicide",
        "bore",
        "zinc",
        "manganese",
        "terre-de-bruyere",
        "sol-calcaire",
        "nervure",
        "carbonate-de-calcium",
        "metalloide",
        "cadmium",
        "mercure",
        "arsenic",
        "reseau-trophique",
        "macrofaune",
        "mesofaune",
        "champignon-saprophyte",
        "mille-pattes",
        "polysaccharide",
        "mucilage",
        "protozoaire",
        "fongivore",
        "sarrasin",
        "hyphe",
        "arbuscule",
        "eau",
        "aromatique",
        "oocyste",
        "toxoplasmose",
        "dissolution",
        "ver-epige",
        "ver-endoge",
        "ver-anecique",
        "oomycete",
        "chignon-racinaire",
        "lixiviation",
        "moustique-tigre",
        "acide-lactique",
        "reserve-utile",
    ] {
        assert!(
            glossary_slugs.contains(required_slug),
            "expected glossary slug '{required_slug}'"
        );
    }

    // Verify /lexique-index.json serves all 6 entity kinds with recursively annotated HTML
    let res = app
        .clone()
        .oneshot(
            Request::get("/lexique-index.json")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let lex_body = body_text(res).await;
    let lex_json: serde_json::Value = serde_json::from_str(&lex_body).expect("valid lexicon JSON");
    let lex_map = lex_json.as_object().expect("lexicon map");
    for key in [
        "glossary:bio-intensif",
        "glossary:echinococcose-alveolaire",
        "glossary:fane",
        "crop:tomate",
        "crop:pomme-de-terre",
        "crop:aubergine",
        "crop:rhubarbe-vivaces",
        "fruit:fraisier",
        "animal:carabe-dore",
        "animal:limace",
        "wild_plant:stellaire-moyenne",
        "wild_plant:chenopode-blanc",
        "wild_plant:chiendent-rampant",
        "wild_plant:liseron-des-champs",
        "wild_plant:rumex-patience",
        "wild_plant:grande-cigue",
        "mushroom:cepe-de-bordeaux",
        "mushroom:amanite-phalloide",
    ] {
        assert!(lex_map.contains_key(key), "lexicon index missing '{key}'");
    }
    assert!(
        lex_map["glossary:bio-intensif"]["body_html"]
            .as_str()
            .unwrap()
            .contains("glossary-inline-term"),
        "glossary definitions should contain recursive inline links"
    );

    // Verify Chapter 1.1 links repeated occurrences, conjugated/plural forms, and plants/animals
    let ch1 = catalog
        .chapters_by_slug
        .get("bien-demarrer-sol-vivant")
        .expect("chapter 1.1");
    for needle in [
        "data-ref-kind=\"glossary\" data-ref-slug=\"agronomie\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"permaculture\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"agroecologie\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"bechage\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"engrais-organique\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"bio-intensif\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"inrae\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"itab\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"grab\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"occultation\">Occultez</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"semis\">Semez</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"terreau-special-semis\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"terreau-plantation\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"toile-de-jute\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"geotextile\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"composteur\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"acide-oxalique\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"glycoalcaloides\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"vannerie\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"produits-chimiques-de-synthese\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"esprit-scientifique\"",
        "data-ref-kind=\"glossary\" data-ref-slug=\"plant\">plants</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"bulbe\">bulbes</button>",
        "data-ref-kind=\"wild_plant\" data-ref-slug=\"stellaire-moyenne\"",
        "data-ref-kind=\"wild_plant\" data-ref-slug=\"chenopode-blanc\"",
        "data-ref-kind=\"wild_plant\" data-ref-slug=\"chiendent-rampant\"",
        "data-ref-kind=\"wild_plant\" data-ref-slug=\"liseron-des-champs\"",
        "data-ref-kind=\"wild_plant\" data-ref-slug=\"rumex-patience\"",
        "data-ref-kind=\"crop\" data-ref-slug=\"rhubarbe-vivaces\"",
        "data-ref-kind=\"crop\" data-ref-slug=\"pomme-de-terre\"",
        "data-ref-kind=\"crop\" data-ref-slug=\"tomate\"",
        "data-ref-kind=\"crop\" data-ref-slug=\"aubergine\"",
        "data-ref-kind=\"animal\" data-ref-slug=\"limace\"",
    ] {
        assert!(
            ch1.html_body.contains(needle),
            "Chapter 1.1 missing expected inline link: {needle}"
        );
    }
    assert!(
        ch1.html_body.matches("data-ref-slug=\"compost\"").count() >= 3,
        "repeated glossary terms should be linked multiple times in the same chapter"
    );
    assert!(
        ch1.html_body.contains("<figcaption>") && ch1.html_body.contains("glossary-inline-term"),
        "figure captions should receive inline glossary links"
    );
    let caption_start = ch1
        .html_body
        .find("<figcaption>")
        .expect("chapter 1.1 should contain a figure caption");
    let caption_end = ch1.html_body[caption_start..]
        .find("</figcaption>")
        .map(|i| caption_start + i)
        .expect("figure caption should close");
    assert!(
        ch1.html_body[caption_start..caption_end].contains("glossary-inline-term"),
        "image captions should expose clickable glossary terms"
    );

    let ch_basse_cour = catalog
        .chapters_by_slug
        .get("basse-cour-oeufs-et-viande")
        .expect("chapter 21.2");
    assert!(
        ch_basse_cour.html_body.contains(
            "data-ref-kind=\"glossary\" data-ref-slug=\"race-rustique\">race rustique</button>"
        ),
        "animal 'race rustique' should open the livestock definition, not plant hardiness"
    );
    assert!(
        ch_basse_cour.html_body.contains(
            "data-ref-kind=\"glossary\" data-ref-slug=\"race-rustique\">rustiques européennes</button>"
        ),
        "rustiques européennes should open the livestock definition"
    );
    assert!(
        !ch_basse_cour
            .html_body
            .contains("race <button type=\"button\" class=\"glossary-inline-term glossary-kind-glossary\" data-ref-kind=\"glossary\" data-ref-slug=\"rusticite\">rustique</button>"),
        "race rustique must not keep a nested plant-hardiness link on rustique"
    );

    let ch13 = catalog
        .chapters_by_slug
        .get("chimie-vie-du-sol")
        .expect("chapter 1.3");
    assert!(
        ch13.html_body
            .contains("data-ref-kind=\"glossary\" data-ref-slug=\"eau\">eau</button>"),
        "chapter 1.3 should link the short glossary word eau"
    );
    assert!(
        ch13.html_body.contains(
            "data-ref-kind=\"glossary\" data-ref-slug=\"aromatique\">aromatiques</button>"
        ),
        "chapter 1.3 should link aromatiques to the glossary"
    );
    let ch12 = catalog
        .chapters_by_slug
        .get("le-sol-vivant")
        .expect("chapter 1.2");
    assert!(
        ch12.mission_steps_html.iter().any(|step| {
            step.contains("data-ref-kind=\"glossary\" data-ref-slug=\"eau\">eau</button>")
        }),
        "field mission steps should link eau to the glossary"
    );

    let ch91 = catalog
        .chapters_by_slug
        .get("petits-fruits-et-vivaces")
        .expect("chapter 9.1");
    assert!(
        ch91.html_body.contains(
            "data-ref-kind=\"glossary\" data-ref-slug=\"aromatique\">aromatiques</button>"
        ),
        "chapter 9.1 should link aromatiques to the glossary"
    );
    assert!(
        ch91.summary.subtitle_html.contains(
            "data-ref-kind=\"glossary\" data-ref-slug=\"aromatique\">aromatiques</button>"
        ),
        "chapter 9.1 subtitle should link aromatiques to the glossary"
    );
    for needle in [
        "data-ref-slug=\"coryza\"",
        "data-ref-slug=\"meteorisation\"",
        "data-ref-slug=\"enterotoxemie\"",
        "data-ref-slug=\"coccidiose\"",
        "data-ref-slug=\"myxomatose\"",
        "data-ref-slug=\"vhd1\"",
        "data-ref-slug=\"vhd2\"",
    ] {
        assert!(
            ch_basse_cour.html_body.contains(needle),
            "Chapter 21.2 missing expected inline link: {needle}"
        );
    }

    // Every wild plant entry (51 total, incl. 12 toxiques & invasives) has valid portrait, harvest months, identification, lookalikes & safety warning
    assert_eq!(
        catalog.wild_plants.len(),
        51,
        "expected 51 wild plants in catalog"
    );
    let toxic_wild_count = catalog
        .wild_plants
        .iter()
        .filter(|w| w.category == "toxiques-et-invasives")
        .count();
    assert_eq!(
        toxic_wild_count, 12,
        "expected 12 toxiques-et-invasives wild plants"
    );
    for wp in &catalog.wild_plants {
        assert!(
            !wp.image_url.is_empty(),
            "missing portrait on wild plant '{}'",
            wp.slug
        );
        assert!(
            !wp.harvest_months.is_empty(),
            "missing harvest_months on wild plant '{}'",
            wp.slug
        );
        assert!(
            !wp.identification.trim().is_empty(),
            "missing identification on wild plant '{}'",
            wp.slug
        );
        assert!(
            !wp.toxic_lookalikes.is_empty(),
            "missing toxic_lookalikes on wild plant '{}'",
            wp.slug
        );
        assert!(
            !wp.safety_warning.trim().is_empty(),
            "missing safety_warning on wild plant '{}'",
            wp.slug
        );
    }

    // Every mushroom entry (28 total, incl. 8 deadly/toxic species) has valid portrait, season months, hymenium, spore color, identification & safety warning
    assert_eq!(
        catalog.mushrooms.len(),
        28,
        "expected 28 mushrooms in catalog"
    );
    let toxic_mush_count = catalog
        .mushrooms
        .iter()
        .filter(|m| m.edibility == "toxique-mortel")
        .count();
    assert_eq!(
        toxic_mush_count, 8,
        "expected 8 deadly/toxic mushrooms in catalog"
    );
    for m in &catalog.mushrooms {
        assert!(
            !m.image_url.is_empty(),
            "missing portrait on mushroom '{}'",
            m.slug
        );
        assert!(
            !m.season_months.is_empty(),
            "missing season_months on mushroom '{}'",
            m.slug
        );
        assert!(
            !m.hymenium.trim().is_empty(),
            "missing hymenium on mushroom '{}'",
            m.slug
        );
        assert!(
            !m.spore_color.trim().is_empty(),
            "missing spore_color on mushroom '{}'",
            m.slug
        );
        assert!(
            !m.identification.trim().is_empty(),
            "missing identification on mushroom '{}'",
            m.slug
        );
        assert!(
            !m.safety_warning.trim().is_empty(),
            "missing safety_warning on mushroom '{}'",
            m.slug
        );
    }

    // Every tree entry (30 total, incl. 2 toxic/invasive species) has valid portrait, durability, PCI, identification & safety warning
    assert_eq!(catalog.trees.len(), 30, "expected 30 trees in catalog");
    let toxic_tree_count = catalog
        .trees
        .iter()
        .filter(|t| t.category == "vigilance-toxique")
        .count();
    assert_eq!(
        toxic_tree_count, 2,
        "expected 2 toxic/invasive tree species in catalog"
    );
    for t in &catalog.trees {
        assert!(
            !t.image_url.is_empty(),
            "missing portrait on tree '{}'",
            t.slug
        );
        assert!(
            !t.durability_label.trim().is_empty(),
            "missing durability_label on tree '{}'",
            t.slug
        );
        assert!(
            !t.pci_label.trim().is_empty(),
            "missing pci_label on tree '{}'",
            t.slug
        );
        assert!(
            !t.identification.trim().is_empty(),
            "missing identification on tree '{}'",
            t.slug
        );
        assert!(
            !t.safety_warning.trim().is_empty(),
            "missing safety_warning on tree '{}'",
            t.slug
        );
    }

    // Every embedded WebP illustration (1421 total) is served AND referenced by the course (zero orphans)
    let all_webps = all_img_webp_files();
    assert_eq!(all_webps.len(), 1421, "expected 1421 botanical WebP plates");
    for img in &all_webps {
        assert!(
            catalog.referenced_images.contains(img),
            "orphaned WebP illustration not referenced anywhere: {img}"
        );
        let res = app
            .clone()
            .oneshot(
                Request::get(format!("/static/img/{img}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK, "image {img} missing");
        assert_eq!(
            res.headers().get(header::CONTENT_TYPE).unwrap(),
            "image/webp"
        );
    }

    // Shared helpers, print CSS, split page scripts, Module 9-11 widgets & PWA PNG icons served cleanly
    for path in [
        "css/print.css",
        "js/search.js",
        "js/agronomy-math.js",
        "js/page-agenda.js",
        "js/page-crops.js",
        "js/page-mushrooms.js",
        "js/page-trees.js",
        "js/page-diagnostic.js",
        "js/page-sheets.js",
        "js/page-carnet.js",
        "js/page-challenge.js",
        "js/widget-common.js",
        "js/widget-plan-potager.js",
        "js/widget-taille.js",
        "js/widget-maladies.js",
        "js/widget-abris.js",
        "js/widget-vivaces.js",
        "js/widget-mottes.js",
        "js/widget-mythes.js",
        "js/widget-graines.js",
        "js/widget-climat.js",
        "js/widget-cuve.js",
        "js/widget-conservation.js",
        "js/widget-imprevus.js",
        "js/widget-microferme.js",
        "js/widget-engrais-verts.js",
        "js/widget-compost-pro.js",
        "js/widget-sols-difficiles.js",
        "js/widget-solanacees.js",
        "js/widget-racines-alliacees.js",
        "js/widget-cucurb-brass.js",
        "js/widget-series-salades.js",
        "js/widget-hiver.js",
        "js/widget-serre.js",
        "js/widget-balcon.js",
        "js/widget-bouturage.js",
        "js/widget-semences-pro.js",
        "js/widget-agroforesterie.js",
        "js/widget-plan-culture.js",
        "js/widget-irrigation-pro.js",
        "js/widget-post-recolte.js",
        "js/widget-bilan-npk.js",
        "js/widget-economie.js",
        "icons/icon-192.png",
        "icons/icon-512.png",
        "icons/apple-touch-icon.png",
    ] {
        let res = app
            .clone()
            .oneshot(
                Request::get(format!("/static/{path}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK, "asset {path} missing");
    }

    // DefaultBodyLimit rejects payloads > 64 KiB
    let huge = "x".repeat(70 * 1024);
    let big_res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/sync")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(huge))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(big_res.status(), StatusCode::PAYLOAD_TOO_LARGE);

    // Health check
    let res = app
        .oneshot(Request::get("/healthz").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
}

#[tokio::test]
async fn auth_account_session_rotation_and_progress_sync_flow() {
    let app = test_app();

    // Unauthenticated protected endpoints return 401
    for (method, path, payload) in [
        ("POST", "/api/v1/account/profile", r#"{"display_name":"X"}"#),
        (
            "POST",
            "/api/v1/chapters/le-sol-vivant/read",
            r#"{"completed":true}"#,
        ),
        (
            "POST",
            "/api/v1/exercises/test-bocal/complete",
            r#"{"details":{}}"#,
        ),
        ("POST", "/api/v1/sync", r#"{}"#),
        ("POST", "/api/v1/garden/profile", r#"{}"#),
    ] {
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method(method)
                    .uri(path)
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(payload))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED, "{path} should 401");
        assert_eq!(
            res.headers().get(header::CACHE_CONTROL).unwrap(),
            "no-store"
        );
    }

    // Register user with anonymous localStorage progress + garden_profile
    let register_body = serde_json::json!({
        "username": "camille_bio",
        "display_name": "Camille",
        "password": "motdepassesupersecret",
        "local_progress": {
            "read_chapters": ["le-sol-vivant"],
            "completed_exercises": ["test-bocal"],
            "quizzes": [
                {
                    "chapter_slug": "le-sol-vivant",
                    "score": 3,
                    "best_score": 5,
                    "total": 5,
                    "missed_ids": ["sol-q3", "bogus-id"]
                }
            ]
        },
        "garden_profile": {
            "soil_type": "argileux",
            "climate_zone": "oceanique",
            "bed_count": 6,
            "bed_length_m": 5.0,
            "notes": "Exposition sud-est"
        }
    });

    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(register_body.to_string()))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::CREATED);
    let set_cookie = res
        .headers()
        .get(header::SET_COOKIE)
        .expect("session cookie set")
        .to_str()
        .unwrap()
        .to_string();
    let cookie_pair = set_cookie.split(';').next().unwrap().to_string();
    let reg_json: serde_json::Value = serde_json::from_str(&body_text(res).await).unwrap();
    assert_eq!(reg_json["synced"], true);
    assert_eq!(
        reg_json["progress"]["quizzes"]["le-sol-vivant"]["best_score"],
        5
    );
    assert_eq!(
        reg_json["progress"]["quizzes"]["le-sol-vivant"]["last_missed_ids"],
        serde_json::json!(["sol-q3"])
    );

    // Verify garden_profile passed at registration was persisted
    let gp_res = app
        .clone()
        .oneshot(
            Request::get("/api/v1/garden/profile")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(gp_res.status(), StatusCode::OK);
    let gp_json: serde_json::Value = serde_json::from_str(&body_text(gp_res).await).unwrap();
    assert_eq!(gp_json["profile"]["soil_type"], "argileux");
    assert_eq!(gp_json["profile"]["climate_zone"], "oceanique");
    assert_eq!(gp_json["profile"]["bed_count"], 6);
    assert_eq!(gp_json["profile"]["notes"], "Exposition sud-est");

    // Duplicate username returns 409 Conflict
    let dup_res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    r#"{"username":"camille_bio","password":"motdepassesupersecret"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(dup_res.status(), StatusCode::CONFLICT);

    // Authenticated home page smart resume CTA points to next unread chapter (1.1) + toolbox strip
    let home_res = app
        .clone()
        .oneshot(
            Request::get("/")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let home_html = body_text(home_res).await;
    assert!(home_html.contains("Reprendre : Chapitre 1.1"));
    assert!(home_html.contains("toolbox-strip"));
    assert!(home_html.contains("href=\"/diagnostic\""));

    // Mark chapter 2.1 as read, complete exercise, submit quiz, and sync improved offline score
    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/chapters/les-six-outils-manuels/read")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(r#"{"completed":true}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/exercises/atelier-maladies/complete")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(r#"{"details":{"score":6,"total":6}}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/quizzes/les-six-outils-manuels/attempt")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(
                    r#"{"score":3,"total":5,"missed_ids":["outils-q1"]}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    // /api/v1/sync improves existing server best_score (3 -> 5) instead of silently dropping it
    let sync_res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/sync")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(
                    r#"{"quizzes":[{"chapter_slug":"les-six-outils-manuels","score":5,"best_score":5,"total":5,"missed_ids":[]}]}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(sync_res.status(), StatusCode::OK);
    let sync_json: serde_json::Value = serde_json::from_str(&body_text(sync_res).await).unwrap();
    assert_eq!(
        sync_json["progress"]["quizzes"]["les-six-outils-manuels"]["best_score"],
        5
    );

    // Update display name
    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/account/profile")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(r#"{"display_name":"Camille Jardin"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    // Save and reload personal garden profile ("Mon Potager")
    let gp_res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/garden/profile")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(
                    r#"{"soil_type":"argileux","climate_zone":"oceanique","bed_count":6,"bed_length_m":5.0,"notes":"4 planches Nord-Sud"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(gp_res.status(), StatusCode::OK);
    let gp_json: serde_json::Value = serde_json::from_str(&body_text(gp_res).await).unwrap();
    assert_eq!(gp_json["profile"]["soil_type"], "argileux");
    assert_eq!(gp_json["profile"]["climate_zone"], "oceanique");
    assert_eq!(gp_json["profile"]["bed_count"], 6);

    let gp_get = app
        .clone()
        .oneshot(
            Request::get("/api/v1/garden/profile")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(gp_get.status(), StatusCode::OK);
    let gp_get_json: serde_json::Value = serde_json::from_str(&body_text(gp_get).await).unwrap();
    assert_eq!(gp_get_json["profile"]["notes"], "4 planches Nord-Sud");

    // Dashboard reflects updated name, 2 / 26 published chapters, Mon Potager, and Révision express
    let res = app
        .clone()
        .oneshot(
            Request::get("/carnet")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let dash = body_text(res).await;
    assert!(dash.contains("Bonjour Camille Jardin"));
    assert!(dash.contains("Atelier pratique"));
    assert!(dash.contains("2 / 171"));
    assert!(dash.contains("5 / 5"));
    assert!(dash.contains("Mon Potager"));
    assert!(dash.contains("id=\"revision-bank\""));
    assert!(dash.contains("oceanique"));

    // Change password revokes old session token AND issues a new working session cookie
    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/account/password")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(
                    r#"{"current_password":"motdepassesupersecret","new_password":"nouveaumotdepasse123"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let rotated_cookie = res
        .headers()
        .get(header::SET_COOKIE)
        .expect("rotated session cookie")
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string();
    assert_ne!(rotated_cookie, cookie_pair);

    // Old cookie is now revoked
    let old_me = app
        .clone()
        .oneshot(
            Request::get("/api/v1/auth/me")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let old_me_json: serde_json::Value = serde_json::from_str(&body_text(old_me).await).unwrap();
    assert_eq!(old_me_json["authenticated"], false);

    // Logout revokes rotated cookie
    let logout_res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/logout")
                .header(header::COOKIE, &rotated_cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(logout_res.status(), StatusCode::OK);

    // Valid login with new password works
    let login_res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/login")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    r#"{"username":"camille_bio","password":"nouveaumotdepasse123"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(login_res.status(), StatusCode::OK);
    let fresh_cookie = login_res
        .headers()
        .get(header::SET_COOKIE)
        .unwrap()
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string();

    // Wrong password on delete_account returns 401
    let bad_del = app
        .clone()
        .oneshot(
            Request::delete("/api/v1/account")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &fresh_cookie)
                .body(Body::from(r#"{"password":"mauvaismotdepasse"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad_del.status(), StatusCode::UNAUTHORIZED);

    // Delete account with new password succeeds
    let res = app
        .clone()
        .oneshot(
            Request::delete("/api/v1/account")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &fresh_cookie)
                .body(Body::from(r#"{"password":"nouveaumotdepasse123"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    // Session is now invalid
    let res = app
        .oneshot(
            Request::get("/api/v1/auth/me")
                .header(header::COOKIE, &fresh_cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let me: serde_json::Value = serde_json::from_str(&body_text(res).await).unwrap();
    assert_eq!(me["authenticated"], false);
}

#[tokio::test]
async fn csrf_guard_and_secure_host_cookie() {
    let app = test_app_with_options(AuthRateLimiter::default(), true);

    // Cross-subdomain (same-site) POST is blocked by CSRF guard
    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/logout")
                .header("sec-fetch-site", "same-site")
                .header(header::HOST, "maraichage.johanbaskovec.fr")
                .header(header::ORIGIN, "https://videos.johanbaskovec.fr")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::FORBIDDEN);

    // Cross-site Origin mismatch is blocked
    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/logout")
                .header(header::HOST, "maraichage.johanbaskovec.fr")
                .header(header::ORIGIN, "https://evil.example")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::FORBIDDEN);

    // Same-origin register succeeds and emits __Host- Secure HttpOnly SameSite=Lax cookie
    let res = app
        .oneshot(
            Request::post("/api/v1/auth/register")
                .header(header::HOST, "maraichage.johanbaskovec.fr")
                .header(header::ORIGIN, "https://maraichage.johanbaskovec.fr")
                .header("sec-fetch-site", "same-origin")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    r#"{"username":"secure_user","password":"motdepassesupersecret"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::CREATED);
    let set_cookie = res
        .headers()
        .get(header::SET_COOKIE)
        .unwrap()
        .to_str()
        .unwrap();
    assert!(set_cookie.starts_with("__Host-maraichage_session="));
    assert!(set_cookie.contains("HttpOnly"));
    assert!(set_cookie.contains("Secure"));
    assert!(set_cookie.contains("SameSite=Lax"));
}

#[tokio::test]
async fn auth_rate_limiter_blocks_burst_and_groups_ipv6_64() {
    let app = test_app_with_options(AuthRateLimiter::new(2, Duration::from_secs(60)), false);

    // Two different IPv6 addresses in the SAME /64 share the rate-limit bucket
    let ips = [
        "2001:db8:abcd:1234::1",
        "2001:db8:abcd:1234::2",
        "2001:db8:abcd:1234::3",
    ];
    for (attempt, ip) in ips.iter().enumerate() {
        let res = app
            .clone()
            .oneshot(
                Request::post("/api/v1/auth/login")
                    .header(header::CONTENT_TYPE, "application/json")
                    .header("x-real-ip", *ip)
                    .body(Body::from(
                        r#"{"username":"ghost","password":"wrongpassword"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        if attempt < 2 {
            assert_eq!(res.status(), StatusCode::UNAUTHORIZED);
        } else {
            assert_eq!(res.status(), StatusCode::TOO_MANY_REQUESTS);
        }
    }

    // Password change endpoint is also rate-limited
    for attempt in 0..3 {
        let res = app
            .clone()
            .oneshot(
                Request::post("/api/v1/account/password")
                    .header(header::CONTENT_TYPE, "application/json")
                    .header("x-real-ip", "203.0.113.99")
                    .body(Body::from(
                        r#"{"current_password":"a","new_password":"bbbbbbbb"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        if attempt < 2 {
            assert_eq!(res.status(), StatusCode::UNAUTHORIZED);
        } else {
            assert_eq!(res.status(), StatusCode::TOO_MANY_REQUESTS);
        }
    }
}

#[tokio::test]
async fn agenda_progress_server_quiz_srs_and_garden_logs_flow() {
    let app = test_app();

    // 1. /ce-mois agenda page renders with 12 months and climate controls
    let ag = app
        .clone()
        .oneshot(Request::get("/ce-mois").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(ag.status(), StatusCode::OK);
    let ag_html = body_text(ag).await;
    assert!(ag_html.contains("id=\"agenda-root\""));
    assert!(ag_html.contains("data-agenda-month=\"4\""));
    assert!(ag_html.contains("id=\"agenda-calendar-data\""));
    assert!(ag_html.contains("id=\"agenda-export-ics-btn\""));

    // 2. Unauthenticated /api/v1/progress returns 401
    let unauth_prog = app
        .clone()
        .oneshot(
            Request::get("/api/v1/progress")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(unauth_prog.status(), StatusCode::UNAUTHORIZED);

    // 3. Register a user with initial local garden log
    let reg = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    serde_json::json!({
                        "username": "jardinier_v3",
                        "display_name": "Camille",
                        "password": "motdepasse-securise-123",
                        "garden_logs": [{
                            "log_date": "2026-04-10",
                            "bed_number": 2,
                            "crop_slug": "carotte",
                            "action_kind": "semis",
                            "note": "Semis Touchon après faux-semis"
                        }]
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let cookie = reg
        .headers()
        .get(header::SET_COOKIE)
        .expect("session cookie")
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string();

    // 4. Authoritative server-side quiz grading (/api/v1/quizzes/petits-fruits-et-vivaces/submit)
    // Intentionally miss viv-q2 to test SRS resolution afterward
    let submit = app
        .clone()
        .oneshot(
            Request::post("/api/v1/quizzes/petits-fruits-et-vivaces/submit")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie)
                .body(Body::from(
                    serde_json::json!({
                        "answers": {
                            "viv-q1": 0,
                            "viv-q2": 0,
                            "viv-q3": false,
                            "viv-q4": 1,
                            "viv-q5": [0, 1, 2, 3]
                        }
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(submit.status(), StatusCode::OK);
    let sub_json: serde_json::Value = serde_json::from_str(&body_text(submit).await).unwrap();
    assert_eq!(sub_json["score"], 4);
    assert_eq!(sub_json["total"], 5);
    assert_eq!(sub_json["missed_ids"], serde_json::json!(["viv-q2"]));

    // 5. GET /api/v1/progress returns recorded progress (used by JSON backup)
    let prog = app
        .clone()
        .oneshot(
            Request::get("/api/v1/progress")
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(prog.status(), StatusCode::OK);
    let prog_json: serde_json::Value = serde_json::from_str(&body_text(prog).await).unwrap();
    assert_eq!(
        prog_json["progress"]["quizzes"]["petits-fruits-et-vivaces"]["best_score"],
        4
    );

    // 6. SRS Express Review resolution marks viv-q2 mastered and clears it from /carnet missed review cards
    let rev = app
        .clone()
        .oneshot(
            Request::post("/api/v1/revision/answer")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie)
                .body(Body::from(
                    serde_json::json!({
                        "chapter_slug": "petits-fruits-et-vivaces",
                        "question_id": "viv-q2",
                        "correct": true
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(rev.status(), StatusCode::OK);
    let rev_json: serde_json::Value = serde_json::from_str(&body_text(rev).await).unwrap();
    assert_eq!(rev_json["item"]["status"], "mastered");
    assert_eq!(rev_json["item"]["streak"], 1);

    let dash = app
        .clone()
        .oneshot(
            Request::get("/carnet")
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(dash.status(), StatusCode::OK);
    let dash_html = body_text(dash).await;
    assert!(dash_html.contains("Aucune erreur en attente de révision"));

    // 7. Garden Logs CRUD (list merged log, create new log, delete log)
    let logs_res = app
        .clone()
        .oneshot(
            Request::get("/api/v1/garden/logs")
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(logs_res.status(), StatusCode::OK);
    let logs_json: serde_json::Value = serde_json::from_str(&body_text(logs_res).await).unwrap();
    assert_eq!(logs_json["logs"].as_array().unwrap().len(), 1);
    assert_eq!(logs_json["logs"][0]["crop_slug"], "carotte");

    let create_log = app
        .clone()
        .oneshot(
            Request::post("/api/v1/garden/logs")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie)
                .body(Body::from(
                    serde_json::json!({
                        "log_date": "2026-06-15",
                        "bed_number": 1,
                        "crop_slug": "fraise",
                        "action_kind": "recolte",
                        "note": "600 g de Gariguette bien sucrées"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(create_log.status(), StatusCode::CREATED);
    let created_json: serde_json::Value =
        serde_json::from_str(&body_text(create_log).await).unwrap();
    let log_id = created_json["log"]["id"].as_i64().unwrap();

    let del_log = app
        .clone()
        .oneshot(
            Request::delete(format!("/api/v1/garden/logs/{log_id}"))
                .header(header::COOKIE, &cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(del_log.status(), StatusCode::OK);
    let del_json: serde_json::Value = serde_json::from_str(&body_text(del_log).await).unwrap();
    assert_eq!(del_json["deleted"], true);
}

#[tokio::test]
async fn recovery_code_missions_and_challenge_flow() {
    let app = test_app();

    // 1. Register returns a 16-char Crockford recovery code (XXXX-XXXX-XXXX-XXXX)
    let reg = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    serde_json::json!({
                        "username": "louise_sol",
                        "display_name": "Louise",
                        "password": "initialpassword123"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let cookie = reg
        .headers()
        .get(header::SET_COOKIE)
        .expect("session cookie")
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string();
    let reg_json: serde_json::Value = serde_json::from_str(&body_text(reg).await).unwrap();
    let initial_code = reg_json["recovery_code"]
        .as_str()
        .expect("recovery_code returned on register")
        .to_string();
    assert_eq!(initial_code.len(), 19); // XXXX-XXXX-XXXX-XXXX

    // 2. Regenerate recovery code when logged in (rotates code so old code stops working)
    let regen = app
        .clone()
        .oneshot(
            Request::post("/api/v1/account/recovery-code")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie)
                .body(Body::from(
                    serde_json::json!({ "current_password": "initialpassword123" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(regen.status(), StatusCode::OK);
    let regen_json: serde_json::Value = serde_json::from_str(&body_text(regen).await).unwrap();
    let rotated_code = regen_json["recovery_code"].as_str().unwrap().to_string();
    assert_ne!(rotated_code, initial_code);

    // 3. Old code is rejected by /api/v1/auth/recover
    let bad_recover = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/recover")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    serde_json::json!({
                        "username": "louise_sol",
                        "recovery_code": initial_code,
                        "new_password": "nouveaumotdepasse456"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad_recover.status(), StatusCode::UNAUTHORIZED);

    // 4. Current recovery code resets password, signs user in, and issues a fresh one-time code
    let ok_recover = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/recover")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    serde_json::json!({
                        "username": "louise_sol",
                        "recovery_code": rotated_code,
                        "new_password": "nouveaumotdepasse456"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(ok_recover.status(), StatusCode::OK);
    let new_cookie = ok_recover
        .headers()
        .get(header::SET_COOKIE)
        .expect("new session cookie after recovery")
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string();
    let rec_json: serde_json::Value = serde_json::from_str(&body_text(ok_recover).await).unwrap();
    let fresh_code = rec_json["recovery_code"].as_str().unwrap();
    assert_ne!(fresh_code, rotated_code);

    // 5. Login succeeds with the new password
    let login = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/login")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    serde_json::json!({
                        "username": "louise_sol",
                        "password": "nouveaumotdepasse456"
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(login.status(), StatusCode::OK);

    // 6. Toggle 15-min Field Mission on Chapter 10.3 & verify persisted on chapter page + dashboard
    let mis = app
        .clone()
        .oneshot(
            Request::post("/api/v1/chapters/autonomie-eau-biodiversite/mission")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &new_cookie)
                .body(Body::from(r#"{"completed":true}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(mis.status(), StatusCode::OK);
    let mis_json: serde_json::Value = serde_json::from_str(&body_text(mis).await).unwrap();
    assert_eq!(
        mis_json["progress"]["completed_missions"],
        serde_json::json!(["autonomie-eau-biodiversite"])
    );

    let ch_html = body_text(
        app.clone()
            .oneshot(
                Request::get("/cours/autonomie-eau-biodiversite")
                    .header(header::COOKIE, &new_cookie)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap(),
    )
    .await;
    assert!(ch_html.contains("✓ Mission accomplie"));

    // 7. Record a 12-month challenge run & verify badge/score reflected on /carnet
    let chall = app
        .clone()
        .oneshot(
            Request::post("/api/v1/challenge/score")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &new_cookie)
                .body(Body::from(
                    serde_json::json!({
                        "score": 89,
                        "harvest_kg": 48.5,
                        "soil_health": 92
                    })
                    .to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(chall.status(), StatusCode::OK);
    let chall_json: serde_json::Value = serde_json::from_str(&body_text(chall).await).unwrap();
    assert_eq!(chall_json["challenge"]["best_score"], 89);
    assert_eq!(chall_json["challenge"]["runs"], 1);

    let dash_html = body_text(
        app.oneshot(
            Request::get("/carnet")
                .header(header::COOKIE, &new_cookie)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap(),
    )
    .await;
    assert!(dash_html.contains("1 / 171"));
    assert!(dash_html.contains("89 / 100"));
}

#[test]
fn chapter_cross_references_match_real_chapter_numbers() {
    let catalog = CourseCatalog::load().expect("load embedded course");
    let mut checked = 0usize;

    for (src_slug, page) in &catalog.chapters_by_slug {
        let html = page.html_body.as_str();
        let mut rest = html;
        while let Some(pos) = rest.find("<a href=\"/cours/") {
            let after_prefix = &rest[pos + "<a href=\"/cours/".len()..];
            let Some(quote_end) = after_prefix.find('"') else {
                break;
            };
            let target_slug = &after_prefix[..quote_end];
            let Some(target) = catalog.chapters_by_slug.get(target_slug) else {
                panic!("Broken chapter link /cours/{target_slug} inside {src_slug}");
            };

            let after_tag = &after_prefix[quote_end..];
            let Some(label_start) = after_tag.find('>') else {
                break;
            };
            let after_gt = &after_tag[label_start + 1..];
            let Some(label_end) = after_gt.find("</a>") else {
                break;
            };
            let label = &after_gt[..label_end];

            // Extract any `X.Y` chapter number mentioned inside the link text.
            let bytes = label.as_bytes();
            let mut i = 0;
            while i < bytes.len() {
                if bytes[i].is_ascii_digit() {
                    let start = i;
                    while i < bytes.len() && bytes[i].is_ascii_digit() {
                        i += 1;
                    }
                    if i < bytes.len()
                        && bytes[i] == b'.'
                        && i + 1 < bytes.len()
                        && bytes[i + 1].is_ascii_digit()
                    {
                        i += 1;
                        while i < bytes.len() && bytes[i].is_ascii_digit() {
                            i += 1;
                        }
                        let cited = &label[start..i];
                        assert_eq!(
                            cited, target.summary.number,
                            "Mismatched chapter reference in {src_slug}: label '{label}' cites {cited}, but /cours/{target_slug} is chapter {}",
                            target.summary.number
                        );
                        checked += 1;
                    }
                } else {
                    i += 1;
                }
            }

            rest = &after_gt[label_end + 4..];
        }
    }

    assert!(
        checked >= 30,
        "Expected to validate at least 30 numbered chapter cross-references, got {checked}"
    );

    // Every TOML catalog entry citing a chapter_slug must cite its exact live chapter_number.
    let check_catalog_ref = |kind: &str, id: &str, slug: &str, num: &str| {
        let Some(target) = catalog.chapters_by_slug.get(slug) else {
            panic!("Unknown chapter_slug '{slug}' in {kind} '{id}'");
        };
        assert_eq!(
            num, target.summary.number,
            "Stale chapter_number in {kind} '{id}': cites '{num}', but /cours/{slug} is '{}'",
            target.summary.number
        );
    };
    for e in &catalog.glossary {
        check_catalog_ref("glossary", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.crops {
        check_catalog_ref("crops", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.fruits {
        check_catalog_ref("fruits", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.animals {
        check_catalog_ref("animals", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.wild_plants {
        check_catalog_ref("wild_plants", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.mushrooms {
        check_catalog_ref("mushrooms", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.trees {
        check_catalog_ref("trees", &e.slug, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.diagnostics_cases {
        check_catalog_ref("diagnostics", &e.id, &e.chapter_slug, &e.chapter_number);
    }
    for e in &catalog.calendar_months {
        check_catalog_ref("calendar", &e.name, &e.chapter_slug, &e.chapter_number);
    }

    // Chapter widgets are loaded via <script type="module" src="..."> and must self-mount
    // (never export an uncalled `export function init(...)` that leaves the mount point blank).
    let js_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("static/js");
    for entry in std::fs::read_dir(&js_dir).expect("read static/js") {
        let path = entry.expect("dir entry").path();
        let Some(name) = path.file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        if name.starts_with("widget-") && name.ends_with(".js") {
            let src = std::fs::read_to_string(&path).expect("read widget js");
            assert!(
                !src.contains("export function init(") && !src.contains("export default function"),
                "Widget {name} exports an uncalled init function instead of self-mounting on load"
            );
        }
    }
}

#[test]
fn sync_preserves_all_mastered_questions_without_truncation() {
    let catalog = CourseCatalog::load().expect("load embedded course");
    let db = Db::open_in_memory().expect("in-memory sqlite");
    let user = db
        .create_user("sync_srs_user", "Sync SRS", "hash", "rec_hash")
        .expect("create user");

    let mut all_keys = Vec::new();
    for (slug, page) in &catalog.chapters_by_slug {
        if let Some(quiz) = &page.quiz {
            for q in &quiz.questions {
                all_keys.push(format!("{slug}::{}", q.id()));
            }
        }
    }
    assert!(
        all_keys.len() > 200,
        "Expected > 200 total quiz questions, got {}",
        all_keys.len()
    );

    let payload = maraichage::db::SyncPayload {
        mastered_questions: all_keys.clone(),
        ..Default::default()
    };
    db.merge_local_progress(user.id, &payload, &catalog)
        .expect("merge local progress");

    let progress = db.get_user_progress(user.id).expect("get progress");
    assert_eq!(
        progress.mastered_questions.len(),
        all_keys.len(),
        "All mastered questions must sync without being truncated at 128"
    );
}

#[tokio::test]
async fn early_chapters_load_multiple_interactive_workshops() {
    let app = test_app();

    let home = body_text(
        app.clone()
            .oneshot(Request::get("/").body(Body::empty()).unwrap())
            .await
            .unwrap(),
    )
    .await;
    assert!(home.contains("2 ateliers interactifs"));

    let extra_widgets: &[(&str, &str, &str)] = &[
        ("chimie-vie-du-sol", "atelier-cah-ph", "widget-cah-ph.js"),
        (
            "comment-pousse-une-plante",
            "atelier-carences-feuilles",
            "widget-carences-feuilles.js",
        ),
        (
            "observer-son-terrain",
            "atelier-microclimats",
            "widget-microclimats.js",
        ),
        (
            "les-six-outils-manuels",
            "atelier-budget-outils",
            "widget-budget-outils.js",
        ),
        (
            "tracer-une-planche",
            "atelier-occultation",
            "widget-occultation.js",
        ),
        (
            "lire-un-sachet-et-semer",
            "atelier-profondeur-semis",
            "widget-profondeur-semis.js",
        ),
        (
            "semis-en-godets",
            "atelier-profondeur-repiquage",
            "widget-profondeur-repiquage.js",
        ),
        (
            "grandes-familles-legumes",
            "atelier-tri-familles",
            "widget-tri-familles.js",
        ),
        (
            "plan-potager-associations-vivaces",
            "atelier-bacs-profondeur",
            "widget-bacs-profondeur.js",
        ),
        (
            "pailler-et-arroser",
            "atelier-paillis-cn",
            "widget-paillis-cn.js",
        ),
    ];

    for (slug, widget_id, script_file) in extra_widgets {
        let res = app
            .clone()
            .oneshot(
                Request::get(format!("/cours/{slug}"))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let html = body_text(res).await;
        assert!(
            html.contains(&format!("data-widget=\"{widget_id}\"")),
            "Missing widget {widget_id} in /cours/{slug}"
        );
        assert!(
            html.contains(&format!("/static/js/{script_file}?v=")),
            "Missing script {script_file} in /cours/{slug}"
        );
    }
}

#[tokio::test]
async fn new_directory_pages_cycles_nav_and_companion_matrix() {
    let app = test_app();

    // Home page: 3-cycle structure + grouped dropdown nav links
    let home = body_text(
        app.clone()
            .oneshot(Request::get("/").body(Body::empty()).unwrap())
            .await
            .unwrap(),
    )
    .await;
    assert!(home.contains("data-cycle-filter=\"1\""));
    assert!(home.contains("data-cycle-filter=\"2\""));
    assert!(home.contains("data-cycle-filter=\"3\""));
    assert!(home.contains("data-cycle-filter=\"4\""));
    assert!(home.contains("data-cycle-filter=\"5\""));
    assert!(home.contains("data-cycle-filter=\"6\""));
    assert!(home.contains("data-cycle-filter=\"7\""));
    assert!(home.contains("data-profile-filter=\"debutant\""));
    assert!(home.contains("class=\"nav-dropdown"));
    assert!(home.contains("href=\"/ateliers\""));
    assert!(home.contains("href=\"/plantes-sauvages\""));
    assert!(home.contains("href=\"/champignons\""));
    assert!(home.contains("href=\"/arbres\""));
    assert!(home.contains("href=\"/ressources\""));

    // /ateliers directory lists all 180 interactive workshops with jump links
    let ateliers_res = app
        .clone()
        .oneshot(Request::get("/ateliers").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(ateliers_res.status(), StatusCode::OK);
    let ateliers_html = body_text(ateliers_res).await;
    assert!(ateliers_html.contains("Les 180 ateliers"));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-demarrage\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-autopsie-semis\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-plants-recolte\""));
    assert!(ateliers_html.contains("data-exercise-id=\"test-bocal\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-cah-ph\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-mecanisation\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-savonnerie\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-vannerie\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-verger-choix\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-bilan-calorique\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-electricite-dc\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-premiers-secours\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-tresorerie-bfr\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-electronique-bms\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-incendie-old\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-alliacees-pro\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-outillage-pro\""));
    assert!(ateliers_html.contains("data-exercise-id=\"atelier-soins-courants\""));
    assert!(ateliers_html.contains("data-atelier-theme=\"verger\""));
    assert!(ateliers_html.contains("data-atelier-theme=\"autonomie\""));
    assert!(ateliers_html.contains("data-atelier-theme=\"habitat\""));
    assert!(ateliers_html.contains("/static/js/page-ateliers.js?v="));

    // /ressources bibliography & field networks page
    let res_page = app
        .clone()
        .oneshot(Request::get("/ressources").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res_page.status(), StatusCode::OK);
    let res_html = body_text(res_page).await;
    assert!(res_html.contains("Bibliographie &amp; ressources de référence"));
    assert!(res_html.contains("Eliot Coleman"));
    assert!(res_html.contains("INRAE"));
    assert!(res_html.contains("RENETA"));

    // /legumes includes the interactive companion planting matrix
    let crops_html = body_text(
        app.clone()
            .oneshot(Request::get("/legumes").body(Body::empty()).unwrap())
            .await
            .unwrap(),
    )
    .await;
    assert!(crops_html.contains("id=\"companion-matrix\""));
    assert!(crops_html.contains("id=\"comp-select-1\""));
    assert!(crops_html.contains("data-comp-preset=\"mais-doux,haricot-vert,courge-potimarron\""));

    // Sitemap & Service Worker include /ateliers, /champignons, /arbres and /ressources
    let sitemap = body_text(
        app.clone()
            .oneshot(Request::get("/sitemap.xml").body(Body::empty()).unwrap())
            .await
            .unwrap(),
    )
    .await;
    assert!(sitemap.contains("/ateliers</loc>"));
    assert!(sitemap.contains("/champignons</loc>"));
    assert!(sitemap.contains("/arbres</loc>"));
    assert!(sitemap.contains("/ressources</loc>"));

    let sw = body_text(
        app.oneshot(Request::get("/sw.js").body(Body::empty()).unwrap())
            .await
            .unwrap(),
    )
    .await;
    assert!(sw.contains("\"/ateliers\""));
    assert!(sw.contains("\"/champignons\""));
    assert!(sw.contains("\"/arbres\""));
    assert!(sw.contains("\"/ressources\""));
}

#[tokio::test]
async fn audit_regression_patch_profile_rate_limit_logout_and_tables() {
    // 1. Chapter Markdown tables are wrapped in scrollable .dash-table-wrap containers
    let app = test_app();
    let ch_html = body_text(
        app.clone()
            .oneshot(
                Request::get("/cours/calendrier-premiere-saison")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap(),
    )
    .await;
    assert!(
        ch_html.contains("<div class=\"dash-table-wrap\"><table>"),
        "Chapter Markdown tables should be wrapped in .dash-table-wrap"
    );

    // 2. Partial POST /api/v1/garden/profile preserves omitted server-stored fields
    let reg = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/register")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    r#"{"username":"patch_tester","display_name":"Patch","password":"Password123!"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(reg.status(), StatusCode::CREATED);
    let cookie = reg
        .headers()
        .get(header::SET_COOKIE)
        .unwrap()
        .to_str()
        .unwrap()
        .split(';')
        .next()
        .unwrap()
        .to_string();

    let save_full = app
        .clone()
        .oneshot(
            Request::post("/api/v1/garden/profile")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie)
                .body(Body::from(
                    r#"{"soil_type":"argileux","climate_zone":"continental","bed_count":6,"bed_length_m":8.5,"notes":"Terrain en pente"}"#,
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(save_full.status(), StatusCode::OK);

    // Now send a 1-field patch (simulating an unhydrated device changing only climate_zone)
    let save_patch = app
        .clone()
        .oneshot(
            Request::post("/api/v1/garden/profile")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie)
                .body(Body::from(r#"{"climate_zone":"mediterraneen"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(save_patch.status(), StatusCode::OK);
    let patched_json: serde_json::Value =
        serde_json::from_str(&body_text(save_patch).await).unwrap();
    assert_eq!(patched_json["profile"]["climate_zone"], "mediterraneen");
    assert_eq!(patched_json["profile"]["soil_type"], "argileux");
    assert_eq!(patched_json["profile"]["bed_count"], 6);
    assert_eq!(patched_json["profile"]["bed_length_m"], 8.5);
    assert_eq!(patched_json["profile"]["notes"], "Terrain en pente");

    // 3. Rate limiter uses rightmost X-Forwarded-For IP (spoofing leftmost IP cannot bypass)
    let strict_app = test_app_with_options(AuthRateLimiter::new(2, Duration::from_secs(60)), true);
    for i in 0..2 {
        let res = strict_app
            .clone()
            .oneshot(
                Request::post("/api/v1/auth/login")
                    .header(header::CONTENT_TYPE, "application/json")
                    .header("x-forwarded-for", format!("198.51.100.{i}, 203.0.113.42"))
                    .body(Body::from(r#"{"username":"nobody","password":"wrong"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);
    }
    let blocked = strict_app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/login")
                .header(header::CONTENT_TYPE, "application/json")
                .header("x-forwarded-for", "198.51.100.99, 203.0.113.42")
                .body(Body::from(r#"{"username":"nobody","password":"wrong"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(blocked.status(), StatusCode::TOO_MANY_REQUESTS);

    // 4. Logout with secure_cookie=true expires both __Host- and legacy maraichage_session cookies
    let logout_res = strict_app
        .oneshot(
            Request::post("/api/v1/auth/logout")
                .header(header::HOST, "maraichage.johanbaskovec.fr")
                .header(header::ORIGIN, "https://maraichage.johanbaskovec.fr")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(logout_res.status(), StatusCode::OK);
    let set_cookies: Vec<String> = logout_res
        .headers()
        .get_all(header::SET_COOKIE)
        .iter()
        .map(|v| v.to_str().unwrap_or("").to_string())
        .collect();
    assert!(
        set_cookies
            .iter()
            .any(|c| c.starts_with("__Host-maraichage_session=;")),
        "missing __Host- logout cookie: {set_cookies:?}"
    );
    assert!(
        set_cookies
            .iter()
            .any(|c| c.starts_with("maraichage_session=;")),
        "missing legacy logout cookie: {set_cookies:?}"
    );
}

#[tokio::test]
async fn course_integrity_quiz_ids_glossary_aliases_and_bases_sciences_chrome() {
    let catalog = CourseCatalog::load().expect("load embedded course");

    // 1. Every quiz question ID across all 150 chapters must be globally unique
    let mut seen_qids = std::collections::HashMap::<&str, &str>::new();
    for ch in catalog.chapters_by_slug.values() {
        if let Some(quiz) = &ch.quiz {
            for q in &quiz.questions {
                if let Some(prev_slug) = seen_qids.insert(q.id(), ch.summary.slug.as_str()) {
                    panic!(
                        "Duplicate quiz question ID '{}' in chapters '{}' and '{}'",
                        q.id(),
                        prev_slug,
                        ch.summary.slug
                    );
                }
            }
        }
    }
    assert!(seen_qids.len() >= 840, "expected >= 840 unique quiz IDs");

    // 2. No two glossary entries may collide on the same normalized base term or alias
    let normalize = |raw: &str| -> String {
        raw.trim()
            .to_lowercase()
            .replace(['à', 'â', 'ä'], "a")
            .replace(['é', 'è', 'ê', 'ë'], "e")
            .replace(['î', 'ï'], "i")
            .replace(['ô', 'ö'], "o")
            .replace(['ù', 'û', 'ü'], "u")
            .replace('ç', "c")
            .replace('œ', "oe")
    };
    let mut seen_aliases = std::collections::HashMap::<String, &str>::new();
    for entry in &catalog.glossary {
        let base = entry.term.split('(').next().unwrap_or(&entry.term);
        let mut keys = vec![normalize(base)];
        for alias in &entry.aliases {
            keys.push(normalize(alias));
        }
        keys.sort();
        keys.dedup();
        for key in keys {
            if let Some(prev_slug) = seen_aliases.insert(key.clone(), entry.slug.as_str()) {
                if prev_slug != entry.slug {
                    panic!(
                        "Glossary alias collision on '{key}' between '{prev_slug}' and '{}'",
                        entry.slug
                    );
                }
            }
        }
    }

    // 3. /bases-sciences must annotate prose without injecting glossary buttons into header/nav/footer
    let app = test_app();
    let res = app
        .clone()
        .oneshot(Request::get("/bases-sciences").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let html = body_text(res).await;
    if let (Some(h_start), Some(h_end)) = (html.find("<header"), html.find("</header>")) {
        assert!(
            !html[h_start..h_end].contains("glossary-inline-term"),
            "/bases-sciences header must not receive inline glossary buttons"
        );
    }
    if let (Some(f_start), Some(f_end)) = (html.find("<footer"), html.find("</footer>")) {
        assert!(
            !html[f_start..f_end].contains("glossary-inline-term"),
            "/bases-sciences footer must not receive inline glossary buttons"
        );
    }
}

#[tokio::test]
async fn audit_regression_36_modules_ateliers_diagrams_arbres_and_no_stale_counts() {
    let catalog = CourseCatalog::load().expect("load embedded course");

    // 1. All 156 diagrams must have unique "Schéma X.Y..." prefixes (no duplicate numbering)
    let mut seen_prefixes = std::collections::HashMap::<String, &str>::new();
    for plate in maraichage::diagrams::all_diagrams() {
        let prefix = plate
            .caption
            .split('—')
            .next()
            .unwrap_or(plate.caption)
            .trim()
            .to_string();
        assert!(
            prefix.starts_with("Schéma "),
            "Diagram '{}' caption must start with 'Schéma ': {}",
            plate.id,
            plate.caption
        );
        if let Some(prev_id) = seen_prefixes.insert(prefix.clone(), plate.id) {
            panic!(
                "Duplicate diagram prefix '{}' shared by '{}' and '{}'",
                prefix, prev_id, plate.id
            );
        }
    }
    assert_eq!(
        seen_prefixes.len(),
        maraichage::diagrams::all_diagrams().len()
    );

    // 2. /arbres returns 200 OK with all 30 trees and coherent durability wording
    let app = test_app();
    let arbres_res = app
        .clone()
        .oneshot(Request::get("/arbres").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(arbres_res.status(), StatusCode::OK);
    let arbres_html = body_text(arbres_res).await;
    assert_eq!(catalog.trees.len(), 30, "expected 30 trees in trees.toml");
    for tree in &catalog.trees {
        assert!(
            arbres_html.contains(&format!("id=\"arbre-{}\"", tree.slug)),
            "/arbres missing tree card for {}",
            tree.slug
        );
    }

    // 3. /ateliers maps all 36 modules to their proper theme buckets (no M28-36 stuck in "pro")
    let ateliers_res = app
        .clone()
        .oneshot(Request::get("/ateliers").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(ateliers_res.status(), StatusCode::OK);
    let ateliers_html = body_text(ateliers_res).await;
    assert_eq!(catalog.modules.len(), 36, "expected 36 modules");
    for (exercise_id, expected_theme) in [
        ("test-bocal", "sol"),
        ("atelier-banque-semences", "semis"),
        ("atelier-cartographie-ign", "eau"),
        ("atelier-brassicacees-pro", "plan"),
        ("atelier-faune-defense", "verger"),
        ("atelier-conduite-rucher", "animaux"),
        ("atelier-budget-transition", "pro"),
        ("atelier-peintures-vitrerie", "autonomie"),
        ("atelier-soins-courants", "habitat"),
        ("atelier-bilan-autonomie", "autonomie"),
    ] {
        let marker = format!("data-exercise-id=\"{exercise_id}\"");
        let pos = ateliers_html
            .find(&marker)
            .unwrap_or_else(|| panic!("/ateliers missing workshop card for {exercise_id}"));
        let snippet = &ateliers_html[pos..(pos + 160).min(ateliers_html.len())];
        assert!(
            snippet.contains(&format!("data-theme=\"{expected_theme}\"")),
            "workshop {exercise_id} expected data-theme=\"{expected_theme}\", got: {snippet}"
        );
    }

    // 4. Key rendered pages contain zero stale pre-refonte counts
    for path in [
        "/",
        "/ateliers",
        "/arbres",
        "/carnet",
        "/fiches",
        "/examen",
        "/ressources",
        "/bases-sciences",
    ] {
        let res = app
            .clone()
            .oneshot(Request::get(path).body(Body::empty()).unwrap())
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK, "page {path} failed");
        let html = body_text(res).await;
        for stale in [
            "150 chapitres",
            "32 modules",
            "30 fiches",
            "159 ateliers",
            "600 termes",
        ] {
            assert!(
                !html.contains(stale),
                "page {path} still contains stale count '{stale}'"
            );
        }
    }
}

#[tokio::test]
async fn glossary_completeness_171_chapters_new_entries_and_fixed_aliases() {
    let catalog = CourseCatalog::load().expect("load embedded course");

    // 1. Every single published chapter (171/171) is referenced by at least one glossary entry
    let covered_chapters: HashSet<&str> = catalog
        .glossary
        .iter()
        .map(|g| g.chapter_slug.as_str())
        .collect();
    for slug in &catalog.published_order {
        assert!(
            covered_chapters.contains(slug.as_str()),
            "chapter '{slug}' has zero glossary entries"
        );
    }

    // 2. Key newly added entries exist in glossary and lexicon index
    let glossary_slugs: HashSet<&str> = catalog.glossary.iter().map(|g| g.slug.as_str()).collect();
    for slug in [
        "atome-molecule",
        "dioxyde-de-carbone-co2",
        "dioxygene-o2",
        "npk-formule-engrais",
        "cuivre",
        "plomb",
        "monoxyde-de-carbone-co",
        "cellule-vegetale",
        "dioique-hermaphrodite",
        "parasitoide",
        "pehd-per-pvc-epdm",
        "cuve-ibc",
        "hmt-pertes-de-charge",
        "filasse-ptfe-plomberie",
        "vat-multimetre-condensateur",
        "amm-eaj",
        "anses-ars-dgccrf-fredon",
        "phytohemagglutinine-lectines",
        "toilettes-seches-tlb",
        "marmite-norvegienne-four-solaire",
        "kombucha-scoby-kefir",
        "chambre-froide-coolbot",
        "barometre-pression-cumulonimbus",
        "epi-masques-ffp",
        "solarisation",
        "motobineuse",
        "plu-dp-pc-abf-dtu",
        "servitude-mitoyennete-tour-echelle",
        "gfa-gaec-earl-sci-scic",
        "amexa-rfa-tva-wwoofing",
        "tipburn-collerette-chou",
        "pourriture-blanche-alliacees",
    ] {
        assert!(
            glossary_slugs.contains(slug),
            "missing newly added glossary slug '{slug}'"
        );
    }

    // 3. Fixed aliases and new terms link inline cleanly (case-sensitive acronyms never collide)
    let sample = "<p>Le botulisme, la kaolinite, 80 % HR, les saprotrophes, le plomb (Pb), le cuivre (Cu), le PEHD, le CO et le CO₂, la HMT, la VAT, l'AMM et l'EAJ, les chloroplastes, la pluie et le PLUi.</p>";
    let annotated = catalog.lexicon_matcher.annotate_html(sample, None);
    for expected in [
        "data-ref-kind=\"glossary\" data-ref-slug=\"botulisme\">botulisme</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"kaolinite\">kaolinite</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"hygrometrie\">HR</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"champignon-saprophyte\">saprotrophes</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"plomb\">plomb</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"plomb\">Pb</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"cuivre\">cuivre</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"cuivre\">Cu</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"pehd-per-pvc-epdm\">PEHD</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"monoxyde-de-carbone-co\">CO</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"dioxyde-de-carbone-co2\">CO₂</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"hmt-pertes-de-charge\">HMT</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"vat-multimetre-condensateur\">VAT</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"amm-eaj\">AMM</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"amm-eaj\">EAJ</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"cellule-vegetale\">chloroplastes</button>",
        "data-ref-kind=\"glossary\" data-ref-slug=\"plu-dp-pc-abf-dtu\">PLUi</button>",
    ] {
        assert!(
            annotated.contains(expected),
            "expected inline glossary link '{expected}' in: {annotated}"
        );
    }
    assert!(
        !annotated.contains("data-ref-slug=\"plu-dp-pc-abf-dtu\">pluie</button>"),
        "PLUi must stay case-sensitive and never match 'pluie'"
    );
}
