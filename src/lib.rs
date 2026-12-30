pub mod assets;
pub mod auth;
pub mod config;
pub mod content;
pub mod db;
pub mod diagrams;
pub mod routes;

use axum::extract::Request;
use axum::http::{header, HeaderValue, Method, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, post};
use axum::Router;
use config::Config;
use content::CourseCatalog;
use db::Db;
use std::collections::{HashMap, VecDeque};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tower_http::compression::predicate::{NotForContentType, Predicate, SizeAbove};
use tower_http::compression::CompressionLayer;
use tower_http::trace::TraceLayer;

const MAX_RATE_BUCKETS: usize = 4096;

/// Bounded in-memory sliding-window rate limiter for sensitive auth/account endpoints.
#[derive(Clone)]
pub struct AuthRateLimiter {
    max_requests: usize,
    window: Duration,
    buckets: Arc<Mutex<HashMap<String, VecDeque<Instant>>>>,
}

impl Default for AuthRateLimiter {
    fn default() -> Self {
        Self::new(20, Duration::from_secs(300))
    }
}

impl AuthRateLimiter {
    pub fn new(max_requests: usize, window: Duration) -> Self {
        Self {
            max_requests,
            window,
            buckets: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub fn check(&self, key: &str) -> bool {
        let now = Instant::now();
        // Fail-closed if the mutex is ever poisoned.
        let Ok(mut map) = self.buckets.lock() else {
            return false;
        };
        if map.len() >= MAX_RATE_BUCKETS && !map.contains_key(key) {
            let window = self.window;
            map.retain(|_, q| {
                q.back()
                    .map(|t| now.duration_since(*t) < window)
                    .unwrap_or(false)
            });
            // If still at capacity under an IP flood, evict the oldest active key to stay strictly bounded.
            if map.len() >= MAX_RATE_BUCKETS {
                if let Some(oldest_key) = map
                    .iter()
                    .min_by_key(|(_, q)| q.back().copied())
                    .map(|(k, _)| k.clone())
                {
                    map.remove(&oldest_key);
                }
            }
        }
        let queue = map.entry(key.to_string()).or_default();
        while let Some(&front) = queue.front() {
            if now.duration_since(front) >= self.window {
                queue.pop_front();
            } else {
                break;
            }
        }
        if queue.len() >= self.max_requests {
            return false;
        }
        queue.push_back(now);
        true
    }
}

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<Config>,
    pub db: Db,
    pub catalog: Arc<CourseCatalog>,
    pub auth_limiter: AuthRateLimiter,
}

/// Rejects cross-site and cross-subdomain state-changing browser requests (`Sec-Fetch-Site` / `Origin`).
async fn csrf_guard(req: Request, next: Next) -> Response {
    if !matches!(*req.method(), Method::GET | Method::HEAD | Method::OPTIONS) {
        let headers = req.headers();
        if let Some(sfs) = headers
            .get("sec-fetch-site")
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
        {
            if !sfs.eq_ignore_ascii_case("same-origin") && !sfs.eq_ignore_ascii_case("none") {
                return (
                    StatusCode::FORBIDDEN,
                    axum::Json(serde_json::json!({
                        "error": "Requête bloquée par la protection CSRF (origine non autorisée)."
                    })),
                )
                    .into_response();
            }
        }
        if let Some(origin) = headers
            .get(header::ORIGIN)
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
        {
            let host = headers
                .get(header::HOST)
                .and_then(|v| v.to_str().ok())
                .map(str::trim)
                .unwrap_or("");
            let expected_https = format!("https://{host}");
            let expected_http = format!("http://{host}");
            if host.is_empty()
                || (!origin.eq_ignore_ascii_case(&expected_https)
                    && !origin.eq_ignore_ascii_case(&expected_http))
            {
                return (
                    StatusCode::FORBIDDEN,
                    axum::Json(serde_json::json!({
                        "error": "Origine HTTP non autorisée."
                    })),
                )
                    .into_response();
            }
        }
    }
    next.run(req).await
}

/// Attaches defense-in-depth security headers and safe Cache-Control/Vary defaults.
async fn security_headers(req: Request, next: Next) -> Response {
    let is_api = req.uri().path().starts_with("/api/");
    let mut resp = next.run(req).await;
    let headers = resp.headers_mut();

    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("strict-origin-when-cross-origin"),
    );
    let csp_val = {
        static CSP: std::sync::OnceLock<HeaderValue> = std::sync::OnceLock::new();
        CSP.get_or_init(|| {
            let hash = crate::assets::import_map_csp_hash();
            let policy = format!(
                "default-src 'self'; script-src 'self' {hash}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
            );
            HeaderValue::from_str(&policy).expect("valid CSP header")
        })
        .clone()
    };
    headers.insert(header::CONTENT_SECURITY_POLICY, csp_val);

    if is_api {
        headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    } else if !headers.contains_key(header::CACHE_CONTROL) {
        let is_html = headers
            .get(header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok())
            .is_some_and(|ct| ct.starts_with("text/html"));
        if is_html {
            headers.insert(
                header::CACHE_CONTROL,
                HeaderValue::from_static("private, no-cache"),
            );
            headers.append(header::VARY, HeaderValue::from_static("Cookie"));
        }
    }

    resp
}

pub fn build_router(state: AppState) -> Router {
    let compression_predicate = SizeAbove::new(256)
        .and(NotForContentType::IMAGES)
        .and(NotForContentType::const_new("font/woff2"));

    Router::new()
        // HTML pages
        .route("/", get(routes::pages::index))
        .route("/cours/{slug}", get(routes::pages::chapter))
        .route("/ce-mois", get(routes::pages::agenda))
        .route("/glossaire", get(routes::pages::glossary))
        .route("/legumes", get(routes::pages::crops))
        .route("/fruits", get(routes::pages::fruits))
        .route("/animaux", get(routes::pages::animals))
        .route("/plantes-sauvages", get(routes::pages::wild_plants))
        .route("/champignons", get(routes::pages::mushrooms))
        .route("/arbres", get(routes::pages::trees))
        .route("/diagnostic", get(routes::pages::diagnostic))
        .route("/fiches", get(routes::pages::sheets))
        .route("/bases-sciences", get(routes::pages::bases_sciences))
        .route("/premiers-gestes", get(routes::pages::premiers_gestes))
        .route("/defi", get(routes::pages::challenge))
        .route("/examen", get(routes::pages::exam))
        .route("/ateliers", get(routes::pages::ateliers))
        .route("/ressources", get(routes::pages::ressources))
        .route("/carnet", get(routes::pages::dashboard))
        .route("/compte", get(routes::pages::auth_page))
        // SEO, search index & PWA
        .route("/robots.txt", get(routes::pages::robots_txt))
        .route("/sitemap.xml", get(routes::pages::sitemap_xml))
        .route("/search-index.json", get(routes::pages::search_index))
        .route("/lexique-index.json", get(routes::pages::lexicon_index))
        .route("/manifest.webmanifest", get(assets::serve_manifest))
        .route("/sw.js", get(assets::serve_sw))
        // Health check
        .route("/healthz", get(routes::api::healthz))
        // JSON API
        .route("/api/v1/auth/register", post(routes::api::register))
        .route("/api/v1/auth/login", post(routes::api::login))
        .route("/api/v1/auth/recover", post(routes::api::recover_account))
        .route("/api/v1/auth/logout", post(routes::api::logout))
        .route("/api/v1/auth/me", get(routes::api::me))
        .route("/api/v1/progress", get(routes::api::get_progress))
        .route("/api/v1/account/profile", post(routes::api::update_profile))
        .route(
            "/api/v1/account/password",
            post(routes::api::change_password),
        )
        .route(
            "/api/v1/account/recovery-code",
            post(routes::api::regenerate_recovery_code),
        )
        .route("/api/v1/account", delete(routes::api::delete_account))
        .route(
            "/api/v1/chapters/{slug}/read",
            post(routes::api::set_chapter_read),
        )
        .route(
            "/api/v1/chapters/{slug}/mission",
            post(routes::api::set_mission_completed),
        )
        .route(
            "/api/v1/quizzes/{slug}/attempt",
            post(routes::api::submit_quiz_attempt),
        )
        .route(
            "/api/v1/quizzes/{slug}/submit",
            post(routes::api::grade_quiz_submission),
        )
        .route(
            "/api/v1/revision/answer",
            post(routes::api::record_revision_answer),
        )
        .route(
            "/api/v1/exercises/{id}/complete",
            post(routes::api::complete_exercise),
        )
        .route(
            "/api/v1/challenge/score",
            post(routes::api::record_challenge_run),
        )
        .route("/api/v1/sync", post(routes::api::sync_progress))
        .route(
            "/api/v1/garden/profile",
            get(routes::api::get_garden_profile).post(routes::api::save_garden_profile),
        )
        .route(
            "/api/v1/garden/logs",
            get(routes::api::list_garden_logs).post(routes::api::create_garden_log),
        )
        .route(
            "/api/v1/garden/logs/{id}",
            delete(routes::api::delete_garden_log),
        )
        // Embedded static assets (CSS, JS, WebP illustrations, WOFF2 fonts, PNG icons)
        .route("/favicon.ico", get(assets::serve_favicon))
        .route("/static/{*path}", get(assets::serve_static))
        .fallback(routes::pages::not_found)
        .layer(axum::extract::DefaultBodyLimit::max(64 * 1024))
        .layer(middleware::from_fn(csrf_guard))
        .layer(middleware::from_fn(security_headers))
        .layer(CompressionLayer::new().compress_when(compression_predicate))
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
