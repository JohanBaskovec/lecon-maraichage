pub mod assets;
pub mod auth;
pub mod config;
pub mod content;
pub mod db;
pub mod diagrams;
pub mod routes;

use axum::routing::{get, post};
use axum::Router;
use config::Config;
use content::CourseCatalog;
use db::Db;
use std::sync::Arc;
use tower_http::compression::CompressionLayer;
use tower_http::trace::TraceLayer;

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<Config>,
    pub db: Db,
    pub catalog: Arc<CourseCatalog>,
}

pub fn build_router(state: AppState) -> Router {
    Router::new()
        // HTML pages
        .route("/", get(routes::pages::index))
        .route("/cours/{slug}", get(routes::pages::chapter))
        .route("/carnet", get(routes::pages::dashboard))
        .route("/compte", get(routes::pages::auth_page))
        // Health check
        .route("/healthz", get(routes::api::healthz))
        // JSON API
        .route("/api/v1/auth/register", post(routes::api::register))
        .route("/api/v1/auth/login", post(routes::api::login))
        .route("/api/v1/auth/logout", post(routes::api::logout))
        .route("/api/v1/auth/me", get(routes::api::me))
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
        // Embedded static assets (CSS, JS, WebP illustrations)
        .route("/favicon.ico", get(assets::serve_favicon))
        .route("/static/{*path}", get(assets::serve_static))
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
