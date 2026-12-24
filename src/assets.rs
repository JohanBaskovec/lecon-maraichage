use axum::extract::Path;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use rust_embed::Embed;

#[derive(Embed)]
#[folder = "static/"]
pub struct StaticAssets;

fn etag_from_hash(hash: &[u8; 32]) -> String {
    format!(
        "\"{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}\"",
        hash[0], hash[1], hash[2], hash[3], hash[4], hash[5], hash[6], hash[7]
    )
}

/// RFC 9110 weak comparison for `If-None-Match` (handles `W/"..."`, comma lists, and `*`).
fn if_none_match_matches(req_headers: &HeaderMap, etag: &str) -> bool {
    let Some(raw) = req_headers
        .get(header::IF_NONE_MATCH)
        .and_then(|v| v.to_str().ok())
    else {
        return false;
    };
    let clean_target = etag.trim().strip_prefix("W/").unwrap_or(etag.trim());
    for part in raw.split(',') {
        let token = part.trim();
        if token == "*" {
            return true;
        }
        let clean = token.strip_prefix("W/").unwrap_or(token);
        if clean == clean_target {
            return true;
        }
    }
    false
}

/// Parses exact pixel `(width, height)` from an embedded WebP file header (VP8X, VP8, VP8L).
pub fn webp_dimensions(filename: &str) -> Option<(u32, u32)> {
    let key = format!("img/{}", filename.trim_start_matches('/'));
    let file = StaticAssets::get(&key)?;
    parse_webp_dimensions(&file.data)
}

fn parse_webp_dimensions(data: &[u8]) -> Option<(u32, u32)> {
    if data.len() < 30 || &data[0..4] != b"RIFF" || &data[8..12] != b"WEBP" {
        return None;
    }
    match &data[12..16] {
        b"VP8X" => {
            if data.len() < 30 {
                return None;
            }
            let w = 1 + (data[24] as u32 | ((data[25] as u32) << 8) | ((data[26] as u32) << 16));
            let h = 1 + (data[27] as u32 | ((data[28] as u32) << 8) | ((data[29] as u32) << 16));
            Some((w, h))
        }
        b"VP8 " => {
            if data.len() < 30 || &data[23..26] != b"\x9d\x01\x2a" {
                return None;
            }
            let w = (u16::from_le_bytes([data[26], data[27]]) & 0x3FFF) as u32;
            let h = (u16::from_le_bytes([data[28], data[29]]) & 0x3FFF) as u32;
            Some((w, h))
        }
        b"VP8L" => {
            if data.len() < 25 || data[20] != 0x2f {
                return None;
            }
            let bits = u32::from_le_bytes([data[21], data[22], data[23], data[24]]);
            let w = (bits & 0x3FFF) + 1;
            let h = ((bits >> 14) & 0x3FFF) + 1;
            Some((w, h))
        }
        _ => None,
    }
}

/// Serves embedded static assets (CSS, JS, WebP illustrations, WOFF2 fonts) directly from the binary.
pub async fn serve_static(Path(path): Path<String>, req_headers: HeaderMap) -> Response {
    let clean = path.trim_start_matches('/');
    match StaticAssets::get(clean) {
        Some(content) => {
            let etag = etag_from_hash(&content.metadata.sha256_hash());
            let cache_control = if clean.ends_with(".woff2") {
                "public, max-age=31536000, immutable"
            } else if clean.ends_with(".webp") {
                "public, max-age=604800, stale-while-revalidate=2592000"
            } else {
                "public, no-cache"
            };

            if if_none_match_matches(&req_headers, &etag) {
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
            let mut resp = Response::new(axum::body::Body::from(content.data));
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

pub async fn serve_favicon(req_headers: HeaderMap) -> Response {
    match StaticAssets::get("favicon.svg") {
        Some(content) => {
            let etag = etag_from_hash(&content.metadata.sha256_hash());
            if if_none_match_matches(&req_headers, &etag) {
                let mut resp = Response::new(axum::body::Body::empty());
                *resp.status_mut() = StatusCode::NOT_MODIFIED;
                if let Ok(et) = HeaderValue::from_str(&etag) {
                    resp.headers_mut().insert(header::ETAG, et);
                }
                resp.headers_mut().insert(
                    header::CACHE_CONTROL,
                    HeaderValue::from_static("public, max-age=604800"),
                );
                return resp;
            }
            let mut resp = Response::new(axum::body::Body::from(content.data));
            *resp.status_mut() = StatusCode::OK;
            resp.headers_mut().insert(
                header::CONTENT_TYPE,
                HeaderValue::from_static("image/svg+xml"),
            );
            if let Ok(et) = HeaderValue::from_str(&etag) {
                resp.headers_mut().insert(header::ETAG, et);
            }
            resp.headers_mut().insert(
                header::CACHE_CONTROL,
                HeaderValue::from_static("public, max-age=604800"),
            );
            resp
        }
        None => StatusCode::NO_CONTENT.into_response(),
    }
}
