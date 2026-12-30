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

struct StyleBundle {
    bytes: Vec<u8>,
    sha256: [u8; 32],
}

/// Concatenates modular `static/css/parts/*.css` files in sorted order once into a single
/// cached stylesheet served at `/static/css/style.css` (1 HTTP request, zero bundler needed).
fn style_bundle() -> &'static StyleBundle {
    static BUNDLE: OnceLock<StyleBundle> = OnceLock::new();
    BUNDLE.get_or_init(|| {
        let mut part_keys: Vec<String> = StaticAssets::iter()
            .filter_map(|p| {
                let s = p.as_ref();
                if s.starts_with("css/parts/") && s.ends_with(".css") {
                    Some(s.to_string())
                } else {
                    None
                }
            })
            .collect();
        part_keys.sort();

        let mut bytes = Vec::new();
        for key in part_keys {
            if let Some(f) = StaticAssets::get(&key) {
                bytes.extend_from_slice(&f.data);
                if !bytes.ends_with(b"\n") {
                    bytes.push(b'\n');
                }
            }
        }
        let mut hasher = Sha256::new();
        hasher.update(&bytes);
        let digest = hasher.finalize();
        let mut sha256 = [0u8; 32];
        sha256.copy_from_slice(&digest);
        StyleBundle { bytes, sha256 }
    })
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
    if clean == "css/style.css" {
        let v = short_hash(&style_bundle().sha256);
        return format!("/static/css/style.css?v={v}");
    }
    match StaticAssets::get(clean) {
        Some(file) => {
            let v = short_hash(&file.metadata.sha256_hash());
            format!("/static/{clean}?v={v}")
        }
        None => format!("/static/{clean}"),
    }
}

pub fn asset_exists(path: &str) -> bool {
    let clean = path.trim_start_matches('/');
    clean == "css/style.css" || StaticAssets::get(clean).is_some()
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
    if data.len() < 20 || &data[0..4] != b"RIFF" || &data[8..12] != b"WEBP" {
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

fn build_asset_response(
    bytes: std::borrow::Cow<'static, [u8]>,
    hash: &[u8; 32],
    mime: &str,
    cache_control: &'static str,
    req_headers: &HeaderMap,
) -> Response {
    let etag = etag_from_hash(hash);
    if if_none_match_matches(req_headers, &etag) {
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

    let body = match bytes {
        std::borrow::Cow::Borrowed(slice) => axum::body::Body::from(slice),
        std::borrow::Cow::Owned(vec) => axum::body::Body::from(vec),
    };
    let mut resp = Response::new(body);
    *resp.status_mut() = StatusCode::OK;
    let headers = resp.headers_mut();
    if let Ok(ct) = HeaderValue::from_str(mime) {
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

/// Serves embedded static assets (CSS, JS, WebP illustrations, WOFF2 fonts) directly from the binary.
pub async fn serve_static(
    Path(path): Path<String>,
    Query(query): Query<AssetQuery>,
    req_headers: HeaderMap,
) -> Response {
    let clean = path.trim_start_matches('/');
    if clean == "css/style.css" {
        let bundle = style_bundle();
        let fingerprint = short_hash(&bundle.sha256);
        let cache_control = if query.v.as_deref() == Some(fingerprint.as_str()) {
            "public, max-age=31536000, immutable"
        } else {
            "public, no-cache"
        };
        return build_asset_response(
            std::borrow::Cow::Borrowed(bundle.bytes.as_slice()),
            &bundle.sha256,
            "text/css; charset=utf-8",
            cache_control,
            &req_headers,
        );
    }

    match StaticAssets::get(clean) {
        Some(content) => {
            let hash = content.metadata.sha256_hash();
            let fingerprint = short_hash(&hash);
            let has_matching_version = query.v.as_deref() == Some(fingerprint.as_str());

            let cache_control = if clean.ends_with(".woff2") || has_matching_version {
                "public, max-age=31536000, immutable"
            } else if clean.ends_with(".webp") {
                "public, max-age=604800, stale-while-revalidate=2592000"
            } else {
                "public, no-cache"
            };

            let mime = mime_guess::from_path(clean).first_or_octet_stream();
            build_asset_response(
                content.data,
                &hash,
                mime.as_ref(),
                cache_control,
                &req_headers,
            )
        }
        None => (StatusCode::NOT_FOUND, "Ressource introuvable").into_response(),
    }
}

pub async fn serve_favicon(req_headers: HeaderMap) -> Response {
    match StaticAssets::get("favicon.svg") {
        Some(content) => {
            let hash = content.metadata.sha256_hash();
            build_asset_response(
                content.data,
                &hash,
                "image/svg+xml",
                "public, max-age=604800",
                &req_headers,
            )
        }
        None => StatusCode::NO_CONTENT.into_response(),
    }
}

/// Standard RFC 4648 base64 encoder for 32-byte SHA-256 digests (used for CSP script-src hashes).
fn base64_encode(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = *chunk.get(1).unwrap_or(&0) as u32;
        let b2 = *chunk.get(2).unwrap_or(&0) as u32;
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 0x3F) as usize] as char);
        out.push(TABLE[((n >> 12) & 0x3F) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((n >> 6) & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(n & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

struct ImportMapData {
    json: String,
    csp_hash: String,
}

fn import_map_data() -> &'static ImportMapData {
    static MAP: OnceLock<ImportMapData> = OnceLock::new();
    MAP.get_or_init(|| {
        let mut js_keys: Vec<String> = StaticAssets::iter()
            .filter_map(|p| {
                let s = p.as_ref();
                if s.starts_with("js/") && s.ends_with(".js") {
                    Some(s.to_string())
                } else {
                    None
                }
            })
            .collect();
        js_keys.sort();

        let mut imports = serde_json::Map::new();
        for key in js_keys {
            let unversioned = format!("/static/{key}");
            let versioned = asset_url(&key);
            imports.insert(unversioned, serde_json::Value::String(versioned));
        }

        let json = serde_json::json!({ "imports": imports }).to_string();
        let mut hasher = Sha256::new();
        hasher.update(json.as_bytes());
        let digest = hasher.finalize();
        let csp_hash = format!("'sha256-{}'", base64_encode(&digest));
        ImportMapData { json, csp_hash }
    })
}

/// JSON payload for `<script type="importmap">` so every ES module import gets immutable cache busting.
pub fn import_map_json() -> &'static str {
    import_map_data().json.as_str()
}

/// `'sha256-...'` CSP token matching the exact inline `<script type="importmap">` content.
pub fn import_map_csp_hash() -> &'static str {
    import_map_data().csp_hash.as_str()
}

/// Web App Manifest for lightweight offline PWA installation on mobile at the garden.
pub async fn serve_manifest() -> Response {
    let manifest = serde_json::json!({
        "name": "L'Atelier du Sol Vivant",
        "short_name": "Sol Vivant",
        "description": "Cours complet de maraîchage biologique à la main, agenda mensuel, fiches mémo, répertoire de légumes, diagnostic SOS et ateliers pratiques.",
        "start_url": "/",
        "scope": "/",
        "display": "standalone",
        "background_color": "#FAF7F0",
        "theme_color": "#2F5938",
        "lang": "fr",
        "icons": [
            {
                "src": "/static/icons/icon-192.png",
                "sizes": "192x192",
                "type": "image/png",
                "purpose": "any maskable"
            },
            {
                "src": "/static/icons/icon-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any maskable"
            },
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

/// Lightweight Service Worker served from root `/` to cache memo sheets, glossary, crops, agenda, diagnostic, search index, and visited chapters offline.
pub async fn serve_sw() -> Response {
    let version = assets_build_version();
    let precache_urls: Vec<String> = vec![
        "/".into(),
        "/ce-mois".into(),
        "/fiches".into(),
        "/glossaire".into(),
        "/legumes".into(),
        "/fruits".into(),
        "/animaux".into(),
        "/plantes-sauvages".into(),
        "/champignons".into(),
        "/arbres".into(),
        "/diagnostic".into(),
        "/bases-sciences".into(),
        "/premiers-gestes".into(),
        "/defi".into(),
        "/examen".into(),
        "/ateliers".into(),
        "/ressources".into(),
        "/search-index.json".into(),
        "/lexique-index.json".into(),
        asset_url("css/fonts.css"),
        asset_url("css/style.css"),
        asset_url("css/print.css"),
        asset_url("js/app.js"),
        asset_url("js/search.js"),
        asset_url("js/agronomy-math.js"),
        "/static/favicon.svg".into(),
        "/static/icons/icon-192.png".into(),
    ];
    let precache = serde_json::to_string(&precache_urls).unwrap_or_else(|_| "[]".into());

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
    ).then(() => self.clients.claim())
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

  if (url.pathname === "/search-index.json" || url.pathname === "/lexique-index.json") {{
    event.respondWith(
      fetch(req)
        .then((resp) => {{
          if (resp.ok) {{
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {{}});
          }}
          return resp;
        }})
        .catch(() => caches.match(req))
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
