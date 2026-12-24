pub mod assets;
pub mod auth;
pub mod config;
pub mod content;
pub mod db;
pub mod diagrams;
pub mod routes;

use axum::routing::{delete, get, post};
use axum::Router;
use config::Config;
use content::CourseCatalog;
use db::Db;
use std::collections::{HashMap, VecDeque};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tower_http::compression::CompressionLayer;
use tower_http::trace::TraceLayer;

/// Simple in-memory sliding-window rate limiter for auth endpoints.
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
        let Ok(mut map) = self.buckets.lock() else {
            return true;
        };
        // Periodically prune stale IP keys so memory stays bounded.
        if map.len() > 4096 {
            let window = self.window;
            map.retain(|_, q| {
                q.back()
                    .map(|t| now.duration_since(*t) < window)
                    .unwrap_or(false)
            });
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

pub fn build_router(state: AppState) -> Router {
    Router::new()
        // HTML pages
        .route("/", get(routes::pages::index))
        .route("/cours/{slug}", get(routes::pages::chapter))
        .route("/glossaire", get(routes::pages::glossary))
        .route("/fiches", get(routes::pages::sheets))
        .route("/carnet", get(routes::pages::dashboard))
        .route("/compte", get(routes::pages::auth_page))
        // Health check
        .route("/healthz", get(routes::api::healthz))
        // JSON API
        .route("/api/v1/auth/register", post(routes::api::register))
        .route("/api/v1/auth/login", post(routes::api::login))
        .route("/api/v1/auth/logout", post(routes::api::logout))
        .route("/api/v1/auth/me", get(routes::api::me))
        .route("/api/v1/account/profile", post(routes::api::update_profile))
        .route(
            "/api/v1/account/password",
            post(routes::api::change_password),
        )
        .route("/api/v1/account", delete(routes::api::delete_account))
        .route(
            "/api/v1/chapters/{slug}/read",
            post(routes::api::set_chapter_read),
        )
        .route(
            "/api/v1/quizzes/{slug}/attempt",
            post(routes::api::submit_quiz_attempt),
        )
        .route(
            "/api/v1/exercises/{id}/complete",
            post(routes::api::complete_exercise),
        )
        .route("/api/v1/sync", post(routes::api::sync_progress))
        // Embedded static assets (CSS, JS, WebP illustrations, WOFF2 fonts)
        .route("/favicon.ico", get(assets::serve_favicon))
        .route("/static/{*path}", get(assets::serve_static))
        .fallback(routes::pages::not_found)
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
