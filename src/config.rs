use std::env;
use std::net::SocketAddr;
use std::path::PathBuf;

/// Runtime configuration loaded from environment variables.
#[derive(Debug, Clone)]
pub struct Config {
    pub bind_addr: SocketAddr,
    pub db_path: PathBuf,
    pub secure_cookie: bool,
    pub site_origin: String,
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        let bind_raw = env::var("BIND")
            .or_else(|_| env::var("MARAICHAGE_BIND"))
            .unwrap_or_else(|_| "127.0.0.1:3006".into());
        let bind_addr: SocketAddr = bind_raw
            .parse()
            .map_err(|e| format!("BIND invalide ({bind_raw}): {e}"))?;

        let db_raw = env::var("DATABASE_URL")
            .or_else(|_| env::var("MARAICHAGE_DB"))
            .unwrap_or_else(|_| "data/maraichage.db".into());
        let db_clean = db_raw.strip_prefix("sqlite://").unwrap_or(&db_raw);
        let db_path = PathBuf::from(db_clean);

        // Fail-closed: Secure cookies default to true; set MARAICHAGE_SECURE_COOKIE=false for local HTTP dev.
        let secure_cookie = match env::var("MARAICHAGE_SECURE_COOKIE") {
            Ok(v) => !matches!(v.to_ascii_lowercase().as_str(), "0" | "false" | "no"),
            Err(_) => true,
        };

        let site_origin = env::var("MARAICHAGE_ORIGIN")
            .unwrap_or_else(|_| "https://maraichage.johanbaskovec.fr".into())
            .trim_end_matches('/')
            .to_string();

        Ok(Self {
            bind_addr,
            db_path,
            secure_cookie,
            site_origin,
        })
    }
}
