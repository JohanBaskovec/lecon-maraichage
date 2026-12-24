use axum::extract::Path;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use rust_embed::Embed;

#[derive(Embed)]
#[folder = "static/"]
pub struct StaticAssets;

/// Serves embedded static assets (CSS, JS, WebP illustrations) directly from the binary.
pub async fn serve_static(Path(path): Path<String>, req_headers: HeaderMap) -> Response {
    let clean = path.trim_start_matches('/');
    match StaticAssets::get(clean) {
        Some(content) => {
            let hash = content.metadata.sha256_hash();
            let etag = format!(
                "\"{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}\"",
                hash[0], hash[1], hash[2], hash[3], hash[4], hash[5], hash[6], hash[7]
            );
            let cache_control = if clean.ends_with(".webp") || clean.ends_with(".woff2") {
                "public, max-age=2592000, immutable"
            } else {
                "public, no-cache"
            };

            if req_headers
                .get(header::IF_NONE_MATCH)
                .and_then(|v| v.to_str().ok())
                .is_some_and(|v| v == etag)
            {
                let mut resp = Response::new(axum::body::Body::empty());
                *resp.status_mut() = StatusCode::NOT_MODIFIED;
                if let Ok(et) = HeaderValue::from_str(&etag) {
                    resp.headers_mut().insert(header::ETAG, et);
                }
                resp.headers_mut().insert(
                    header::CACHE_CONTROL,
                    HeaderValue::from_static(cache_control),
                );
                return resp;
            }

            let mime = mime_guess::from_path(clean).first_or_octet_stream();
            let mut resp = Response::new(axum::body::Body::from(content.data.into_owned()));
            *resp.status_mut() = StatusCode::OK;
            let headers = resp.headers_mut();
            if let Ok(ct) = HeaderValue::from_str(mime.as_ref()) {
                headers.insert(header::CONTENT_TYPE, ct);
            }
            if let Ok(et) = HeaderValue::from_str(&etag) {
                headers.insert(header::ETAG, et);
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
