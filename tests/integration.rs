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

    // Home page: self-hosted fonts, canonical, JSON-LD, PWA manifest, security headers, 17 chapters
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
    assert!(html.contains("17 chapitres complets"));

    // All 17 published chapters with their unique widget, SVG, plate, script, inline glossary tooltips, and image dimensions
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
            "plan-potager-associations-vivaces",
            "plan-potager",
            "svg-strates-title",
            "plan-potager-strates.webp",
            "widget-plan-potager.js",
        ),
        (
            "pailler-et-arroser",
            "simulateur-arrosage",
            "svg-paillis-title",
            "quatre-paillis-planche.webp",
            "widget-arrosage.js",
        ),
        (
            "tuteurage-taille-irrigation",
            "atelier-taille",
            "svg-taille-title",
            "tuteurage-taille-tomate.webp",
            "widget-taille.js",
        ),
        (
            "auxiliaires-et-prevention",
            "ami-ou-ravageur",
            "svg-eq-title",
            "auxiliaires-potager-planche.webp",
            "widget-auxiliaires.js",
        ),
        (
            "maladies-et-diagnostics",
            "atelier-maladies",
            "svg-tri-title",
            "maladies-feuilles-diagnostic.webp",
            "widget-maladies.js",
        ),
        (
            "calendrier-premiere-saison",
            "planificateur-saison",
            "svg-cal-title",
            "quatre-saisons-recoltes.webp",
            "widget-saison.js",
        ),
        (
            "quatre-saisons-et-graines",
            "simulateur-abris",
            "svg-abri-title",
            "abris-saison-froide.webp",
            "widget-abris.js",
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

    // Glossary & crops integrity loaded from TOML
    let catalog = CourseCatalog::load().expect("catalog");
    assert!(catalog.glossary.len() >= 53);
    assert_eq!(catalog.crops.len(), 16);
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
    assert!(gloss.contains("id=\"terme-rhizome\""));

    // Crops directory (/legumes)
    let res = app
        .clone()
        .oneshot(Request::get("/legumes").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let crops_html = body_text(res).await;
    assert!(crops_html.contains("id=\"legume-carotte\""));
    assert!(crops_html.contains("id=\"legume-pomme-de-terre\""));
    assert!(crops_html.contains("data-climate-select=\"mediterraneen\""));

    // SOS Potager diagnostic page (/diagnostic)
    let res = app
        .clone()
        .oneshot(Request::get("/diagnostic").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let diag_html = body_text(res).await;
    assert!(diag_html.contains("id=\"diagnostic-root\""));
    assert!(diag_html.contains("data-diag-cat=\"feuilles\""));
    assert!(diag_html.contains("id=\"cas-mildiou-tomate\""));
    assert!(diag_html.contains("id=\"cas-cul-noir-tomate\""));
    assert!(diag_html.contains("id=\"cas-larve-coccinelle\""));
    assert!(!diag_html.contains("onclick="));

    // Printable Sheets: 6 sheets + dynamic Fiche 2 (all 16 crops) + climate switcher, no inline onclick for strict CSP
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
    assert!(sheets.contains("id=\"fiche-6\""));
    assert!(sheets.contains("id=\"print-sheets-btn\""));
    assert!(!sheets.contains("onclick="));

    // Dashboard (/carnet): Bed Calculator + JSON Export/Import bar
    let res = app
        .clone()
        .oneshot(Request::get("/carnet").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let carnet = body_text(res).await;
    assert!(carnet.contains("id=\"bed-calc-box\""));
    assert!(carnet.contains("id=\"calc-crop-select\""));
    assert!(carnet.contains("id=\"export-carnet-btn\""));
    assert!(carnet.contains("id=\"import-carnet-input\""));
    assert!(carnet.contains("id=\"dashboard-crops-data\""));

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
    assert!(sm_xml.contains("/legumes"));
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
    assert!(body_text(sw).await.contains("\"/diagnostic\""));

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

    // Every embedded WebP illustration (60 total) is served AND referenced by the course (zero orphans)
    let all_webps = all_img_webp_files();
    assert_eq!(all_webps.len(), 60, "expected 60 botanical WebP plates");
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

    // Shared helpers, print CSS & new widget scripts served cleanly
    for path in [
        "css/print.css",
        "js/features.js",
        "js/widget-common.js",
        "js/widget-plan-potager.js",
        "js/widget-taille.js",
        "js/widget-maladies.js",
        "js/widget-abris.js",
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

    // Authenticated home page smart resume CTA points to next unread chapter (1.2) + toolbox strip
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

    // Dashboard reflects updated name, 2 / 17 published chapters, Mon Potager, and Révision express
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
    assert!(dash.contains("2 / 17"));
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
