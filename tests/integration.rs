use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use http_body_util::BodyExt;
use maraichage::config::Config;
use maraichage::content::CourseCatalog;
use maraichage::db::Db;
use maraichage::{build_router, AppState, AuthRateLimiter};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;
use tower::ServiceExt;

fn test_app() -> axum::Router {
    test_app_with_limiter(AuthRateLimiter::default())
}

fn test_app_with_limiter(auth_limiter: AuthRateLimiter) -> axum::Router {
    let config = Config {
        bind_addr: "127.0.0.1:0".parse().unwrap(),
        db_path: PathBuf::from(":memory:"),
        secure_cookie: false,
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
async fn pages_and_static_assets_render() {
    let app = test_app();

    // Home page: self-hosted fonts (no Google Fonts), OG meta, cover thumbnails, all 13 chapters
    let res = app
        .clone()
        .oneshot(Request::get("/").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let html = body_text(res).await;
    assert!(html.contains("L'Atelier du Sol Vivant"));
    assert!(html.contains("/static/css/fonts.css"));
    assert!(!html.contains("fonts.googleapis.com"));
    assert!(html.contains("og:image"));
    assert!(html.contains("chapter-thumb"));
    assert!(html.contains("13 chapitres complets publiés sur 13"));

    // All 13 published chapters with their unique widget, SVG, plate, and per-chapter script loading
    let chapters: &[(&str, &str, &str, &str, &str)] = &[
        (
            "le-sol-vivant",
            "test-bocal",
            "svg-beche-title",
            "vers-de-terre-familles.webp",
            "widget-bocal.js",
        ),
        (
            "comment-pousse-une-plante",
            "croissance-plante",
            "svg-photo-title",
            "anatomie-plante-haricot.webp",
            "widget-plante.js",
        ),
        (
            "observer-son-terrain",
            "boussole-terrain",
            "svg-vent-title",
            "course-soleil-potager.webp",
            "widget-boussole.js",
        ),
        (
            "les-six-outils-manuels",
            "outils-gestes",
            "svg-posture-title",
            "sarcloir-fil-blanc.webp",
            "widget-outils.js",
        ),
        (
            "affuter-et-entretenir",
            "atelier-entretien",
            "svg-aff-title",
            "affutage-lime-sarcloir.webp",
            "widget-entretien.js",
        ),
        (
            "tracer-une-planche",
            "atelier-compost",
            "svg-occ-title",
            "planche-permanente-coupe.webp",
            "widget-compost.js",
        ),
        (
            "faux-semis",
            "simulateur-faux-semis",
            "svg-faux-title",
            "faux-semis-trois-etapes.webp",
            "widget-faux-semis.js",
        ),
        (
            "lire-un-sachet-et-semer",
            "sachet-graines",
            "svg-semis-title",
            "graines-comparaison-taille.webp",
            "widget-sachet.js",
        ),
        (
            "semis-en-godets",
            "atelier-godets",
            "svg-godet-title",
            "plant-trapu-vs-file.webp",
            "widget-godets.js",
        ),
        (
            "grandes-familles-legumes",
            "simulateur-rotation",
            "svg-rot-title",
            "familles-botaniques-planche.webp",
            "widget-rotation.js",
        ),
        (
            "pailler-et-arroser",
            "simulateur-arrosage",
            "svg-paillis-title",
            "quatre-paillis-planche.webp",
            "widget-arrosage.js",
        ),
        (
            "auxiliaires-et-prevention",
            "ami-ou-ravageur",
            "svg-eq-title",
            "auxiliaires-potager-planche.webp",
            "widget-auxiliaires.js",
        ),
        (
            "calendrier-premiere-saison",
            "planificateur-saison",
            "svg-cal-title",
            "quatre-saisons-recoltes.webp",
            "widget-saison.js",
        ),
    ];

    for (slug, widget_id, svg_id, plate, script_name) in chapters {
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
        assert!(html.contains(svg_id), "chapter {slug} missing SVG {svg_id}");
        assert!(html.contains(plate), "chapter {slug} missing plate {plate}");
        assert!(
            html.contains(&format!("/static/js/{script_name}")),
            "chapter {slug} missing script {script_name}"
        );
        assert!(
            !html.contains("<pre><code>"),
            "chapter {slug} rendered stray <pre><code>"
        );
        assert!(html.contains("id=\"quiz-data\""));
        assert!(html.contains("reading-progress-bar"));
    }

    // Glossary & Printable Sheets & 404
    let res = app
        .clone()
        .oneshot(Request::get("/glossaire").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let gloss = body_text(res).await;
    assert!(gloss.contains("Glossaire du maraîcher bio"));
    assert!(gloss.contains("Complexe argilo-humique"));

    let res = app
        .clone()
        .oneshot(Request::get("/fiches").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let sheets = body_text(res).await;
    assert!(sheets.contains("Fiches mémo du potager manuel"));
    assert!(sheets.contains("window.print()"));

    let res = app
        .clone()
        .oneshot(Request::get("/introuvable").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::NOT_FOUND);
    let nf = body_text(res).await;
    assert!(nf.contains("Cette planche est encore en jachère"));

    // ETag + 304 on CSS and immutable self-hosted WOFF2 font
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
    let css_304 = app
        .clone()
        .oneshot(
            Request::get("/static/css/style.css")
                .header(header::IF_NONE_MATCH, etag)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(css_304.status(), StatusCode::NOT_MODIFIED);

    let font_res = app
        .clone()
        .oneshot(
            Request::get("/static/fonts/newsreader-normal-400-latin.woff2")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(font_res.status(), StatusCode::OK);
    assert!(font_res
        .headers()
        .get(header::CACHE_CONTROL)
        .unwrap()
        .to_str()
        .unwrap()
        .contains("immutable"));

    // Favicon
    let res = app
        .clone()
        .oneshot(Request::get("/favicon.ico").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    // Embedded WebP illustrations (48 plates)
    for img in [
        "hero-potager.webp",
        "sol-vivant-coupe.webp",
        "test-bocal-sol.webp",
        "grelinette-ergonomie.webp",
        "six-outils-planche.webp",
        "vers-de-terre-familles.webp",
        "reseau-mycorhizes.webp",
        "anatomie-plante-haricot.webp",
        "germination-graine-haricot.webp",
        "sarcloir-fil-blanc.webp",
        "entretien-outils-huile.webp",
        "course-soleil-potager.webp",
        "poche-gel-pente.webp",
        "planche-permanente-coupe.webp",
        "tas-compost-couches.webp",
        "graines-comparaison-taille.webp",
        "semis-ligne-sillon.webp",
        "test-boule-main.webp",
        "croute-vs-grumeaux.webp",
        "feuille-stomates-micro.webp",
        "carences-feuilles-comparaison.webp",
        "recuperateur-eau-pluie.webp",
        "plantoir-repiquage-poireau.webp",
        "arrosoir-pomme-haut.webp",
        "occultation-carton-paille.webp",
        "eclaircissage-carottes.webp",
        "betterave-glomerule-levee.webp",
        "familles-botaniques-planche.webp",
        "engrais-verts-phacelie-trefle.webp",
        "association-trois-soeurs.webp",
        "quatre-paillis-planche.webp",
        "arrosage-racines-profondes.webp",
        "arrosage-pied-tomate.webp",
        "auxiliaires-potager-planche.webp",
        "ravageurs-potager-planche.webp",
        "filet-anti-insectes-arceaux.webp",
        "quatre-saisons-recoltes.webp",
        "succession-planche-annee.webp",
        "conservation-legumes-garde.webp",
        "affutage-lime-sarcloir.webp",
        "seau-sable-huile-outils.webp",
        "manche-frene-huile-lin.webp",
        "banque-graines-sol-coupe.webp",
        "faux-semis-trois-etapes.webp",
        "adventices-bioindicatrices.webp",
        "semis-godets-terreau.webp",
        "plant-trapu-vs-file.webp",
        "endurcissage-repiquage-motte.webp",
    ] {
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

    // Health check
    let res = app
        .oneshot(Request::get("/healthz").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
}

#[tokio::test]
async fn auth_account_management_and_progress_flow() {
    let app = test_app();

    // Register user with anonymous localStorage progress imported automatically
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
                    "score": 4,
                    "total": 5,
                    "missed_ids": ["sol-q3"]
                }
            ]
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

    // Authenticated home page smart resume CTA points to next unread chapter (1.2)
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
    assert!(home_html.contains("Reprendre : Chapitre 1.2"));

    // Authenticated chapter 1.1 hydrates completed exercises server-side
    let ch1_res = app
        .clone()
        .oneshot(
            Request::get("/cours/le-sol-vivant")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let ch1_html = body_text(ch1_res).await;
    assert!(ch1_html.contains("test-bocal"));

    // Mark chapter 2.1 as read & submit perfect quiz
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
            Request::post("/api/v1/quizzes/les-six-outils-manuels/attempt")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::from(r#"{"score":5,"total":5,"missed_ids":[]}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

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

    // Dashboard reflects updated name and 2 / 13 published chapters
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
    assert!(dash.contains("2 / 13"));
    assert!(dash.contains("5 / 5"));
    assert!(dash.contains("travailler une terre argileuse juste après une grosse pluie"));

    // Change password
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

    // Delete account with new password
    let res = app
        .clone()
        .oneshot(
            Request::delete("/api/v1/account")
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::COOKIE, &cookie_pair)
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
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let me: serde_json::Value = serde_json::from_str(&body_text(res).await).unwrap();
    assert_eq!(me["authenticated"], false);
}

#[tokio::test]
async fn auth_rate_limiter_blocks_burst() {
    let app = test_app_with_limiter(AuthRateLimiter::new(2, Duration::from_secs(60)));
    for attempt in 0..3 {
        let res = app
            .clone()
            .oneshot(
                Request::post("/api/v1/auth/login")
                    .header(header::CONTENT_TYPE, "application/json")
                    .header("x-real-ip", "203.0.113.42")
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
}
