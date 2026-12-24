use axum::extract::{Path, Query};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use rust_embed::Embed;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::sync::OnceLock;

#[derive(Embed)]
#[folder = "static/"]
pub struct StaticAssets;

#[derive(Deserialize, Default)]
pub struct AssetQuery {
    #[serde(default)]
    pub v: Option<String>,
}

fn short_hash(hash: &[u8; 32]) -> String {
    format!(
        "{:02x}{:02x}{:02x}{:02x}",
        hash[0], hash[1], hash[2], hash[3]
    )
}

fn etag_from_hash(hash: &[u8; 32]) -> String {
    format!(
        "\"{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}\"",
        hash[0], hash[1], hash[2], hash[3], hash[4], hash[5], hash[6], hash[7]
    )
}

/// Returns `/static/<path>?v=<8hex>` for cache-busted immutable asset loading.
pub fn asset_url(path: &str) -> String {
    let clean = path.trim_start_matches('/');
    match StaticAssets::get(clean) {
        Some(file) => {
            let v = short_hash(&file.metadata.sha256_hash());
            format!("/static/{clean}?v={v}")
        }
        None => format!("/static/{clean}"),
    }
}

pub fn asset_exists(path: &str) -> bool {
    StaticAssets::get(path.trim_start_matches('/')).is_some()
}

pub fn all_img_webp_files() -> Vec<String> {
    let mut out: Vec<String> = StaticAssets::iter()
        .filter_map(|p| {
            let s = p.as_ref();
            if s.starts_with("img/") && s.ends_with(".webp") {
                Some(s.trim_start_matches("img/").to_string())
            } else {
                None
            }
        })
        .collect();
    out.sort();
    out
}

/// Stable build fingerprint combining all embedded static asset hashes (used by Service Worker).
pub fn assets_build_version() -> &'static str {
    static VERSION: OnceLock<String> = OnceLock::new();
    VERSION
        .get_or_init(|| {
            let mut hasher = Sha256::new();
            let mut keys: Vec<String> = StaticAssets::iter().map(|k| k.to_string()).collect();
            keys.sort();
            for k in keys {
                if let Some(f) = StaticAssets::get(&k) {
                    hasher.update(k.as_bytes());
                    hasher.update(f.metadata.sha256_hash());
                }
            }
            let digest = hasher.finalize();
            format!(
                "v{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}",
                digest[0], digest[1], digest[2], digest[3], digest[4], digest[5]
            )
        })
        .as_str()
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
pub async fn serve_static(
    Path(path): Path<String>,
    Query(query): Query<AssetQuery>,
    req_headers: HeaderMap,
) -> Response {
    let clean = path.trim_start_matches('/');
    match StaticAssets::get(clean) {
        Some(content) => {
            let hash = content.metadata.sha256_hash();
            let etag = etag_from_hash(&hash);
            let fingerprint = short_hash(&hash);
            let has_matching_version = query.v.as_deref() == Some(fingerprint.as_str());

            let cache_control = if clean.ends_with(".woff2") || has_matching_version {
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

/// Web App Manifest for lightweight offline PWA installation on mobile at the garden.
pub async fn serve_manifest() -> Response {
    let manifest = serde_json::json!({
        "name": "L'Atelier du Sol Vivant",
        "short_name": "Sol Vivant",
        "description": "Cours complet de maraîchage biologique à la main, fiches mémo, répertoire de légumes et ateliers pratiques.",
        "start_url": "/",
        "scope": "/",
        "display": "standalone",
        "background_color": "#FAF7F0",
        "theme_color": "#2F5938",
        "lang": "fr",
        "icons": [
            {
                "src": "/static/favicon.svg",
                "sizes": "any",
                "type": "image/svg+xml",
                "purpose": "any"
            }
        ]
    });
    let body = serde_json::to_string_pretty(&manifest).unwrap_or_else(|_| "{}".into());
    let mut resp = Response::new(axum::body::Body::from(body));
    *resp.status_mut() = StatusCode::OK;
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/manifest+json; charset=utf-8"),
    );
    resp.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("public, max-age=86400"),
    );
    resp
}

/// Lightweight Service Worker served from root `/` to cache memo sheets, glossary, crops, and visited chapters offline.
pub async fn serve_sw() -> Response {
    let version = assets_build_version();
    let precache = serde_json::to_string(&[
        "/",
        "/fiches",
        "/glossaire",
        "/legumes",
        &asset_url("css/fonts.css"),
        &asset_url("css/style.css"),
        &asset_url("css/print.css"),
        "/static/js/app.js",
        "/static/js/features.js",
        "/static/favicon.svg",
    ])
    .unwrap_or_else(|_| "[]".into());

    let sw_js = format!(
        r#"const CACHE_NAME = "maraichage-{version}";
const PRECACHE_URLS = {precache};

self.addEventListener("install", (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {{}})
  );
  self.skipWaiting();
}});

self.addEventListener("activate", (event) => {{
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("maraichage-") && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
}});

self.addEventListener("fetch", (event) => {{
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/compte" || url.pathname === "/carnet") {{
    return;
  }}

  if (url.pathname.startsWith("/static/")) {{
    event.respondWith(
      caches.match(req).then((cached) => {{
        if (cached) return cached;
        return fetch(req).then((resp) => {{
          if (resp.ok) {{
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {{}});
          }}
          return resp;
        }});
      }})
    );
    return;
  }}

  if (req.mode === "navigate") {{
    event.respondWith(
      fetch(req)
        .then((resp) => {{
          if (resp.ok && resp.headers.get("content-type")?.includes("text/html")) {{
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {{}});
          }}
          return resp;
        }})
        .catch(() => caches.match(req).then((c) => c || caches.match("/")))
    );
  }}
}});
"#
    );

    let mut resp = Response::new(axum::body::Body::from(sw_js));
    *resp.status_mut() = StatusCode::OK;
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/javascript; charset=utf-8"),
    );
    resp.headers_mut()
        .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));
    resp.headers_mut().insert(
        header::HeaderName::from_static("service-worker-allowed"),
        HeaderValue::from_static("/"),
    );
    resp
}
