use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use http_body_util::BodyExt;
use maraichage::config::Config;
use maraichage::content::CourseCatalog;
use maraichage::db::Db;
use maraichage::{build_router, AppState};
use std::path::PathBuf;
use std::sync::Arc;
use tower::ServiceExt;

fn test_app() -> axum::Router {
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
    })
}

async fn body_text(res: axum::response::Response) -> String {
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    String::from_utf8_lossy(&bytes).to_string()
}

#[tokio::test]
async fn pages_and_static_assets_render() {
    let app = test_app();

    // Home page
    let res = app
        .clone()
        .oneshot(Request::get("/").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let html = body_text(res).await;
    assert!(html.contains("L'Atelier du Sol Vivant"));
    assert!(html.contains("Le sol est vivant"));
    assert!(html.contains("Les 6 outils indispensables"));

    // Chapter 1.1 page with both SVGs + widget + quiz
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/le-sol-vivant")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch1 = body_text(res).await;
    assert!(ch1.contains("data-widget=\"test-bocal\""));
    assert!(ch1.contains("svg-beche-title"));
    assert!(ch1.contains("svg-cah-title"));
    assert!(ch1.contains("vers-de-terre-familles.webp"));
    assert!(ch1.contains("reseau-mycorhizes.webp"));
    assert!(ch1.contains("<rect x=\"10\""));
    assert!(!ch1.contains("<pre><code>"));
    assert!(ch1.contains("id=\"quiz-data\""));

    // Chapter 1.2 page (plant & seed biology)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/comment-pousse-une-plante")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch1b = body_text(res).await;
    assert!(ch1b.contains("data-widget=\"croissance-plante\""));
    assert!(ch1b.contains("svg-photo-title"));
    assert!(ch1b.contains("svg-graine-title"));
    assert!(ch1b.contains("anatomie-plante-haricot.webp"));
    assert!(ch1b.contains("germination-graine-haricot.webp"));
    assert!(!ch1b.contains("<pre><code>"));
    assert!(ch1b.contains("id=\"quiz-data\""));

    // Chapter 1.3 page (terrain & microclimates)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/observer-son-terrain")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch1c = body_text(res).await;
    assert!(ch1c.contains("data-widget=\"boussole-terrain\""));
    assert!(ch1c.contains("svg-vent-title"));
    assert!(ch1c.contains("course-soleil-potager.webp"));
    assert!(ch1c.contains("poche-gel-pente.webp"));
    assert!(!ch1c.contains("<pre><code>"));

    // Chapter 2.1 page
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/les-six-outils-manuels")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch2 = body_text(res).await;
    assert!(ch2.contains("data-widget=\"outils-gestes\""));
    assert!(ch2.contains("svg-posture-title"));
    assert!(ch2.contains("sarcloir-fil-blanc.webp"));
    assert!(ch2.contains("entretien-outils-huile.webp"));
    assert!(ch2.contains("<rect x=\"10\""));
    assert!(!ch2.contains("<pre><code>"));

    // Chapter 3.1 page (permanent beds & compost)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/tracer-une-planche")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch3 = body_text(res).await;
    assert!(ch3.contains("data-widget=\"atelier-compost\""));
    assert!(ch3.contains("svg-occ-title"));
    assert!(ch3.contains("planche-permanente-coupe.webp"));
    assert!(ch3.contains("tas-compost-couches.webp"));
    assert!(!ch3.contains("<pre><code>"));

    // Chapter 4.1 page (direct sowing)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/lire-un-sachet-et-semer")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch4 = body_text(res).await;
    assert!(ch4.contains("data-widget=\"sachet-graines\""));
    assert!(ch4.contains("svg-semis-title"));
    assert!(ch4.contains("graines-comparaison-taille.webp"));
    assert!(ch4.contains("semis-ligne-sillon.webp"));
    assert!(!ch4.contains("<pre><code>"));

    // Chapter 5.1 page (botanical families & rotations)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/grandes-familles-legumes")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch5 = body_text(res).await;
    assert!(ch5.contains("data-widget=\"simulateur-rotation\""));
    assert!(ch5.contains("svg-rot-title"));
    assert!(ch5.contains("familles-botaniques-planche.webp"));
    assert!(ch5.contains("engrais-verts-phacelie-trefle.webp"));
    assert!(ch5.contains("association-trois-soeurs.webp"));
    assert!(!ch5.contains("<pre><code>"));
    assert!(ch5.contains("id=\"quiz-data\""));

    // Chapter 6.1 page (mulching & smart watering)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/pailler-et-arroser")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch6 = body_text(res).await;
    assert!(ch6.contains("data-widget=\"simulateur-arrosage\""));
    assert!(ch6.contains("svg-paillis-title"));
    assert!(ch6.contains("quatre-paillis-planche.webp"));
    assert!(ch6.contains("arrosage-racines-profondes.webp"));
    assert!(ch6.contains("arrosage-pied-tomate.webp"));
    assert!(!ch6.contains("<pre><code>"));
    assert!(ch6.contains("id=\"quiz-data\""));

    // Chapter 7.1 page (beneficial insects & prevention)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/auxiliaires-et-prevention")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch7 = body_text(res).await;
    assert!(ch7.contains("data-widget=\"ami-ou-ravageur\""));
    assert!(ch7.contains("svg-eq-title"));
    assert!(ch7.contains("auxiliaires-potager-planche.webp"));
    assert!(ch7.contains("ravageurs-potager-planche.webp"));
    assert!(ch7.contains("filet-anti-insectes-arceaux.webp"));
    assert!(!ch7.contains("<pre><code>"));
    assert!(ch7.contains("id=\"quiz-data\""));

    // Chapter 8.1 page (first-year calendar & storage)
    let res = app
        .clone()
        .oneshot(
            Request::get("/cours/calendrier-premiere-saison")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    let ch8 = body_text(res).await;
    assert!(ch8.contains("data-widget=\"planificateur-saison\""));
    assert!(ch8.contains("svg-cal-title"));
    assert!(ch8.contains("quatre-saisons-recoltes.webp"));
    assert!(ch8.contains("succession-planche-annee.webp"));
    assert!(ch8.contains("conservation-legumes-garde.webp"));
    assert!(!ch8.contains("<pre><code>"));
    assert!(ch8.contains("id=\"quiz-data\""));

    // Favicon
    let res = app
        .clone()
        .oneshot(Request::get("/favicon.ico").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    // Embedded WebP illustrations (39 plates)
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
async fn auth_and_progress_flow_with_local_sync() {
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

    let payload: serde_json::Value = serde_json::from_str(&body_text(res).await).unwrap();
    assert_eq!(payload["user"]["username"], "camille_bio");
    assert_eq!(payload["progress"]["read_chapters"][0], "le-sol-vivant");
    assert_eq!(payload["progress"]["completed_exercises"][0], "test-bocal");
    assert_eq!(
        payload["progress"]["quizzes"]["le-sol-vivant"]["best_score"],
        4
    );

    // Mark chapter 2.1 as read while authenticated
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

    // Submit a quiz attempt on chapter 2.1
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

    // Dashboard renders server-side progress and missed question from chapter 1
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
    assert!(dash.contains("Bonjour Camille"));
    assert!(dash.contains("2 / 10"));
    assert!(dash.contains("5 / 5"));
    assert!(dash.contains("travailler une terre argileuse juste après une grosse pluie"));

    // Logout clears session
    let res = app
        .clone()
        .oneshot(
            Request::post("/api/v1/auth/logout")
                .header(header::COOKIE, &cookie_pair)
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    // Old session cookie is no longer authenticated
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
