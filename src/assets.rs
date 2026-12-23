use axum::extract::Path;
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use rust_embed::Embed;

#[derive(Embed)]
#[folder = "static/"]
pub struct StaticAssets;

/// Serves embedded static assets (CSS, JS, WebP illustrations) directly from the binary.
pub async fn serve_static(Path(path): Path<String>) -> Response {
    let clean = path.trim_start_matches('/');
    match StaticAssets::get(clean) {
        Some(content) => {
            let mime = mime_guess::from_path(clean).first_or_octet_stream();
            let cache_control = if clean.ends_with(".webp") {
                "public, max-age=2592000, immutable"
            } else {
                "public, max-age=3600"
            };

            let mut resp = Response::new(axum::body::Body::from(content.data.into_owned()));
            *resp.status_mut() = StatusCode::OK;
            let headers = resp.headers_mut();
            if let Ok(ct) = HeaderValue::from_str(mime.as_ref()) {
                headers.insert(header::CONTENT_TYPE, ct);
            }
            headers.insert(
                header::CACHE_CONTROL,
                HeaderValue::from_static(cache_control),
            );
            resp
        }
        None => (StatusCode::NOT_FOUND, "Ressource introuvable").into_response(),
    }
}

pub async fn serve_favicon() -> Response {
    match StaticAssets::get("favicon.svg") {
        Some(content) => (
            StatusCode::OK,
            [
                (header::CONTENT_TYPE, "image/svg+xml"),
                (header::CACHE_CONTROL, "public, max-age=604800"),
            ],
            content.data.into_owned(),
        )
            .into_response(),
        None => StatusCode::NO_CONTENT.into_response(),
    }
}
