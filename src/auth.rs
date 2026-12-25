use crate::db::{Db, User};
use argon2::password_hash::rand_core::OsRng;
use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::Argon2;
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use rand::RngCore;
use sha2::{Digest, Sha256};
use std::sync::OnceLock;
use time::Duration;
use tokio::sync::Semaphore;

pub const SESSION_COOKIE_NAME: &str = "maraichage_session";
pub const HOST_SESSION_COOKIE_NAME: &str = "__Host-maraichage_session";

/// Caps concurrent Argon2id allocations (~19 MiB each) so MemoryMax=256M is never breached.
static ARGON2_SEMAPHORE: Semaphore = Semaphore::const_new(3);

/// Lazily initialized valid Argon2id hash used for constant-time login when a username does not exist.
static DUMMY_PASSWORD_HASH: OnceLock<String> = OnceLock::new();

fn dummy_hash() -> &'static str {
    DUMMY_PASSWORD_HASH
        .get_or_init(|| {
            let salt = SaltString::generate(&mut OsRng);
            Argon2::default()
                .hash_password(b"dummy-timing-equalizer-password", &salt)
                .map(|h| h.to_string())
                .unwrap_or_else(|_| {
                    "$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA".into()
                })
        })
        .as_str()
}

pub fn session_cookie_name(secure: bool) -> &'static str {
    if secure {
        HOST_SESSION_COOKIE_NAME
    } else {
        SESSION_COOKIE_NAME
    }
}

pub fn validate_username(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.len() < 3 || trimmed.len() > 32 {
        return Err("Le nom d'utilisateur doit contenir entre 3 et 32 caractères.".into());
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Err(
            "Utilisez uniquement des lettres sans accent, chiffres, tirets (-) ou underscores (_)."
                .into(),
        );
    }
    Ok(trimmed.to_ascii_lowercase())
}

pub fn validate_password(password: &str) -> Result<(), String> {
    let char_count = password.chars().count();
    if char_count < 8 {
        return Err("Le mot de passe doit contenir au moins 8 caractères.".into());
    }
    if char_count > 128 || password.len() > 256 {
        return Err("Le mot de passe est trop long (128 caractères maximum).".into());
    }
    Ok(())
}

pub async fn hash_password(password: String) -> Result<String, String> {
    let _permit = ARGON2_SEMAPHORE
        .acquire()
        .await
        .map_err(|e| format!("Erreur de concurrence Argon2: {e}"))?;
    tokio::task::spawn_blocking(move || {
        let salt = SaltString::generate(&mut OsRng);
        Argon2::default()
            .hash_password(password.as_bytes(), &salt)
            .map(|h| h.to_string())
            .map_err(|e| format!("Erreur de hachage: {e}"))
    })
    .await
    .map_err(|e| e.to_string())?
}

pub async fn verify_password(password: String, password_hash: String) -> bool {
    let Ok(_permit) = ARGON2_SEMAPHORE.acquire().await else {
        return false;
    };
    tokio::task::spawn_blocking(move || {
        let Ok(parsed) = PasswordHash::new(&password_hash) else {
            return false;
        };
        Argon2::default()
            .verify_password(password.as_bytes(), &parsed)
            .is_ok()
    })
    .await
    .unwrap_or(false)
}

/// Runs a dummy Argon2 verification to prevent username-enumeration timing oracles.
pub async fn verify_dummy_password(password: String) {
    let hash = dummy_hash().to_string();
    let _ = verify_password(password, hash).await;
}

pub fn generate_session_token() -> String {
    let mut bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut bytes);
    hex::encode(bytes)
}

/// Generates a human-readable, printable 80-bit recovery code (`XXXX-XXXX-XXXX-XXXX`)
/// using an unambiguous 32-character alphabet (no 0/O/1/I).
pub fn generate_recovery_code() -> String {
    const ALPHABET: &[u8; 32] = b"23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let mut bytes = [0u8; 16];
    rand::thread_rng().fill_bytes(&mut bytes);
    let mut out = String::with_capacity(19);
    for (i, b) in bytes.iter().enumerate() {
        if i > 0 && i % 4 == 0 {
            out.push('-');
        }
        out.push(ALPHABET[(b & 31) as usize] as char);
    }
    out
}

/// Normalizes a user-supplied recovery code (strips spaces/hyphens and uppercases).
pub fn normalize_recovery_code(raw: &str) -> String {
    raw.chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| c.to_ascii_uppercase())
        .collect()
}

pub fn hash_session_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn build_session_cookie(token: String, secure: bool) -> Cookie<'static> {
    Cookie::build((session_cookie_name(secure), token))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(secure)
        .max_age(Duration::days(30))
        .build()
}

pub fn build_logout_cookie(secure: bool) -> Cookie<'static> {
    Cookie::build((session_cookie_name(secure), ""))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .secure(secure)
        .max_age(Duration::ZERO)
        .build()
}

/// Clears the active session cookie and, when `secure` is enabled, also expires
/// the legacy non-prefixed `maraichage_session` cookie read as fallback.
pub fn add_logout_cookies(jar: CookieJar, secure: bool) -> CookieJar {
    let jar = jar.add(build_logout_cookie(secure));
    if secure {
        let legacy = Cookie::build((SESSION_COOKIE_NAME, ""))
            .path("/")
            .http_only(true)
            .same_site(SameSite::Lax)
            .secure(true)
            .max_age(Duration::ZERO)
            .build();
        jar.add(legacy)
    } else {
        jar
    }
}

pub fn extract_session_token(jar: &CookieJar, secure: bool) -> Option<&str> {
    let name = session_cookie_name(secure);
    jar.get(name)
        .or_else(|| {
            if secure {
                jar.get(SESSION_COOKIE_NAME)
            } else {
                None
            }
        })
        .map(|c| c.value())
        .filter(|v| v.len() >= 32)
}

pub async fn current_user(jar: &CookieJar, db: &Db, secure: bool) -> Option<User> {
    let token = extract_session_token(jar, secure)?;
    let token_hash = hash_session_token(token);
    match db.find_user_by_session_async(token_hash).await {
        Ok(u) => u,
        Err(e) => {
            tracing::error!("Erreur lecture session SQLite: {e}");
            None
        }
    }
}
