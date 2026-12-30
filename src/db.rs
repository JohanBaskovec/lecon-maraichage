use crate::content::CourseCatalog;
use rusqlite::{params, Connection, OpenFlags, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use time::format_description::well_known::Rfc3339;
use time::{Duration, OffsetDateTime};

#[derive(Clone)]
pub struct Db {
    conn: Arc<Mutex<Connection>>,
    read_conns: Arc<Vec<Arc<Mutex<Connection>>>>,
    read_idx: Arc<AtomicUsize>,
}

#[derive(Debug)]
pub enum CreateUserError {
    UsernameTaken,
    Db(String),
}

#[derive(Debug, Clone, Serialize)]
pub struct User {
    pub id: i64,
    pub username: String,
    pub display_name: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct QuizSummary {
    pub chapter_slug: String,
    pub best_score: i64,
    pub total: i64,
    pub attempts: i64,
    pub last_score: i64,
    pub last_missed_ids: Vec<String>,
    pub last_attempt_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SrsItem {
    pub chapter_slug: String,
    pub question_id: String,
    pub status: String,
    pub streak: i64,
    pub next_review_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChallengeSummary {
    pub best_score: i64,
    pub best_harvest_kg: f64,
    pub best_soil_health: i64,
    pub runs: i64,
    pub updated_at: String,
}

impl ChallengeSummary {
    pub fn badge(&self) -> &'static str {
        if self.best_score >= 85 {
            "Maître du Sol Vivant"
        } else if self.best_score >= 70 {
            "Maraîcher Autonome"
        } else if self.best_score >= 55 {
            "Apprenti Prometteur"
        } else {
            "Première Saison d'Apprentissage"
        }
    }
}

#[derive(Debug, Clone, Default, Serialize)]
pub struct UserProgress {
    pub read_chapters: Vec<String>,
    pub completed_exercises: Vec<String>,
    pub completed_missions: Vec<String>,
    pub quizzes: HashMap<String, QuizSummary>,
    pub mastered_questions: Vec<String>,
    pub srs_items: Vec<SrsItem>,
    pub challenge_best: Option<ChallengeSummary>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SyncQuizEntry {
    pub chapter_slug: String,
    pub score: i64,
    #[serde(default)]
    pub best_score: Option<i64>,
    pub total: i64,
    #[serde(default)]
    pub missed_ids: Vec<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct GardenProfile {
    #[serde(default)]
    pub soil_type: String,
    #[serde(default)]
    pub climate_zone: String,
    #[serde(default)]
    pub bed_count: i64,
    #[serde(default)]
    pub bed_length_m: f64,
    #[serde(default)]
    pub rotation_grid_json: String,
    #[serde(default)]
    pub season_plan_json: String,
    #[serde(default)]
    pub garden_plan_json: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub updated_at: String,
}

/// Partial patch payload for `POST /api/v1/garden/profile` so omitted fields
/// never overwrite existing server-stored values on unhydrated devices.
#[derive(Debug, Clone, Default, Deserialize)]
pub struct GardenProfilePatch {
    #[serde(default)]
    pub soil_type: Option<String>,
    #[serde(default)]
    pub climate_zone: Option<String>,
    #[serde(default)]
    pub bed_count: Option<i64>,
    #[serde(default)]
    pub bed_length_m: Option<f64>,
    #[serde(default)]
    pub rotation_grid_json: Option<String>,
    #[serde(default)]
    pub season_plan_json: Option<String>,
    #[serde(default)]
    pub garden_plan_json: Option<String>,
    #[serde(default)]
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GardenLog {
    pub id: i64,
    pub log_date: String,
    pub bed_number: i64,
    pub crop_slug: String,
    pub action_kind: String,
    pub note: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct CreateGardenLog {
    #[serde(default)]
    pub log_date: String,
    #[serde(default)]
    pub bed_number: i64,
    #[serde(default)]
    pub crop_slug: String,
    #[serde(default)]
    pub action_kind: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct SyncPayload {
    #[serde(default)]
    pub read_chapters: Vec<String>,
    #[serde(default)]
    pub completed_exercises: Vec<String>,
    #[serde(default)]
    pub completed_missions: Vec<String>,
    #[serde(default)]
    pub quizzes: Vec<SyncQuizEntry>,
    #[serde(default)]
    pub mastered_questions: Vec<String>,
}

pub fn now_iso() -> String {
    OffsetDateTime::now_utc()
        .replace_nanosecond(0)
        .unwrap_or_else(|_| OffsetDateTime::now_utc())
        .format(&Rfc3339)
        .unwrap_or_else(|_| "2026-01-01T00:00:00Z".into())
}

const MAX_SYNC_ITEMS: usize = 512;
const MAX_SYNC_MASTERED_QUESTIONS: usize = 1024;
const MAX_DETAILS_JSON_BYTES: usize = 512;
const MAX_QUIZ_ATTEMPTS_PER_CHAPTER: i64 = 100;
const MAX_PROFILE_JSON_BYTES: usize = 4096;
const MAX_PROFILE_NOTES_BYTES: usize = 2048;
const MAX_GARDEN_LOGS_PER_USER: i64 = 500;
const READ_POOL_SIZE: usize = 3;

impl Db {
    pub fn open(path: &Path) -> Result<Self, String> {
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)
                    .map_err(|e| format!("Impossible de créer {}: {e}", parent.display()))?;
            }
        }
        let write_conn = Connection::open(path)
            .map_err(|e| format!("Impossible d'ouvrir SQLite {}: {e}", path.display()))?;
        let conn = Arc::new(Mutex::new(write_conn));
        let mut db = Self {
            conn: conn.clone(),
            read_conns: Arc::new(vec![conn]),
            read_idx: Arc::new(AtomicUsize::new(0)),
        };
        db.init()?;

        // In WAL mode, dedicate lightweight read-only connections so concurrent GETs never block on POST writes.
        let mut readers = Vec::with_capacity(READ_POOL_SIZE);
        for _ in 0..READ_POOL_SIZE {
            if let Ok(rconn) = Connection::open_with_flags(
                path,
                OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
            ) {
                let _ = rconn.execute_batch("PRAGMA busy_timeout = 5000; PRAGMA query_only = ON;");
                readers.push(Arc::new(Mutex::new(rconn)));
            }
        }
        if !readers.is_empty() {
            db.read_conns = Arc::new(readers);
        }
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self, String> {
        let conn = Connection::open_in_memory()
            .map_err(|e| format!("Impossible d'ouvrir SQLite en mémoire: {e}"))?;
        let shared = Arc::new(Mutex::new(conn));
        let db = Self {
            conn: shared.clone(),
            read_conns: Arc::new(vec![shared]),
            read_idx: Arc::new(AtomicUsize::new(0)),
        };
        db.init()?;
        Ok(db)
    }

    fn read_conn(&self) -> &Arc<Mutex<Connection>> {
        let idx = self.read_idx.fetch_add(1, Ordering::Relaxed) % self.read_conns.len();
        &self.read_conns[idx]
    }

    fn init(&self) -> Result<(), String> {
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA foreign_keys = ON;
            PRAGMA busy_timeout = 5000;
            ",
        )
        .map_err(|e| format!("Erreur de configuration SQLite: {e}"))?;

        let current_version: i64 = conn
            .query_row("PRAGMA user_version", [], |row| row.get(0))
            .map_err(|e| format!("Erreur lecture user_version SQLite: {e}"))?;

        if current_version < 1 {
            let tx = conn.transaction().map_err(|e| e.to_string())?;
            tx.execute_batch(
                "
                CREATE TABLE IF NOT EXISTS users (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    display_name  TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at    TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash    TEXT PRIMARY KEY,
                    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    created_at    TEXT NOT NULL,
                    expires_at    TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
                CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

                CREATE TABLE IF NOT EXISTS chapter_progress (
                    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    chapter_slug  TEXT NOT NULL,
                    completed     INTEGER NOT NULL DEFAULT 0,
                    updated_at    TEXT NOT NULL,
                    PRIMARY KEY (user_id, chapter_slug)
                );

                CREATE TABLE IF NOT EXISTS quiz_attempts (
                    id              INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    chapter_slug    TEXT NOT NULL,
                    score           INTEGER NOT NULL,
                    total           INTEGER NOT NULL,
                    missed_ids_json TEXT NOT NULL,
                    created_at      TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_chapter
                    ON quiz_attempts(user_id, chapter_slug);

                CREATE TABLE IF NOT EXISTS exercise_completions (
                    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    exercise_id   TEXT NOT NULL,
                    details_json  TEXT NOT NULL DEFAULT '{}',
                    completed_at  TEXT NOT NULL,
                    PRIMARY KEY (user_id, exercise_id)
                );

                PRAGMA user_version = 1;
                ",
            )
            .map_err(|e| format!("Erreur migration SQLite v1: {e}"))?;
            tx.commit().map_err(|e| e.to_string())?;
        }

        if current_version < 2 {
            let tx = conn.transaction().map_err(|e| e.to_string())?;
            tx.execute_batch(
                "
                CREATE TABLE IF NOT EXISTS user_garden_profiles (
                    user_id            INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    soil_type          TEXT NOT NULL DEFAULT '',
                    climate_zone       TEXT NOT NULL DEFAULT 'tempere',
                    bed_count          INTEGER NOT NULL DEFAULT 4,
                    bed_length_m       REAL NOT NULL DEFAULT 4.0,
                    rotation_grid_json TEXT NOT NULL DEFAULT '',
                    season_plan_json   TEXT NOT NULL DEFAULT '',
                    garden_plan_json   TEXT NOT NULL DEFAULT '',
                    notes              TEXT NOT NULL DEFAULT '',
                    updated_at         TEXT NOT NULL
                );

                PRAGMA user_version = 2;
                ",
            )
            .map_err(|e| format!("Erreur migration SQLite v2: {e}"))?;
            tx.commit().map_err(|e| e.to_string())?;
        }

        if current_version < 3 {
            let tx = conn.transaction().map_err(|e| e.to_string())?;
            tx.execute_batch(
                "
                CREATE TABLE IF NOT EXISTS garden_logs (
                    id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    log_date    TEXT NOT NULL,
                    bed_number  INTEGER NOT NULL DEFAULT 1,
                    crop_slug   TEXT NOT NULL DEFAULT '',
                    action_kind TEXT NOT NULL DEFAULT 'observation',
                    note        TEXT NOT NULL DEFAULT '',
                    created_at  TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_garden_logs_user_date
                    ON garden_logs(user_id, log_date DESC, id DESC);

                CREATE TABLE IF NOT EXISTS revision_mastery (
                    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    chapter_slug   TEXT NOT NULL,
                    question_id    TEXT NOT NULL,
                    status         TEXT NOT NULL DEFAULT 'review',
                    streak         INTEGER NOT NULL DEFAULT 0,
                    next_review_at TEXT NOT NULL,
                    updated_at     TEXT NOT NULL,
                    PRIMARY KEY (user_id, chapter_slug, question_id)
                );

                PRAGMA user_version = 3;
                ",
            )
            .map_err(|e| format!("Erreur migration SQLite v3: {e}"))?;
            tx.commit().map_err(|e| e.to_string())?;
        }

        if current_version < 4 {
            let tx = conn.transaction().map_err(|e| e.to_string())?;
            tx.execute_batch(
                "
                ALTER TABLE users ADD COLUMN recovery_code_hash TEXT NOT NULL DEFAULT '';

                CREATE TABLE IF NOT EXISTS completed_missions (
                    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    chapter_slug TEXT NOT NULL,
                    completed_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, chapter_slug)
                );

                CREATE TABLE IF NOT EXISTS challenge_scores (
                    user_id          INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    best_score       INTEGER NOT NULL DEFAULT 0,
                    best_harvest_kg  REAL NOT NULL DEFAULT 0.0,
                    best_soil_health INTEGER NOT NULL DEFAULT 0,
                    runs             INTEGER NOT NULL DEFAULT 0,
                    updated_at       TEXT NOT NULL
                );

                PRAGMA user_version = 4;
                ",
            )
            .map_err(|e| format!("Erreur migration SQLite v4: {e}"))?;
            tx.commit().map_err(|e| e.to_string())?;
        }

        Ok(())
    }

    async fn run<T, F>(&self, f: F) -> Result<T, String>
    where
        T: Send + 'static,
        F: FnOnce(&Self) -> Result<T, String> + Send + 'static,
    {
        let db = self.clone();
        tokio::task::spawn_blocking(move || f(&db))
            .await
            .map_err(|e| format!("Erreur tâche SQLite: {e}"))?
    }

    pub fn health_check(&self) -> Result<(), String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;
        let ok: i64 = conn
            .query_row("SELECT 1", [], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        if ok == 1 {
            Ok(())
        } else {
            Err("unexpected health check result".into())
        }
    }

    pub async fn health_check_async(&self) -> Result<(), String> {
        self.run(|db| db.health_check()).await
    }

    pub fn create_user(
        &self,
        username: &str,
        display_name: &str,
        password_hash: &str,
        recovery_code_hash: &str,
    ) -> Result<User, CreateUserError> {
        let conn = self
            .conn
            .lock()
            .map_err(|e| CreateUserError::Db(e.to_string()))?;
        let created_at = now_iso();
        conn.execute(
            "INSERT INTO users (username, display_name, password_hash, recovery_code_hash, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![username, display_name, password_hash, recovery_code_hash, created_at],
        )
        .map_err(|e| {
            if let rusqlite::Error::SqliteFailure(err, _) = &e {
                if err.extended_code == rusqlite::ffi::SQLITE_CONSTRAINT_UNIQUE {
                    return CreateUserError::UsernameTaken;
                }
            }
            CreateUserError::Db(e.to_string())
        })?;
        let id = conn.last_insert_rowid();
        Ok(User {
            id,
            username: username.to_string(),
            display_name: display_name.to_string(),
            created_at,
        })
    }

    pub async fn create_user_async(
        &self,
        username: String,
        display_name: String,
        password_hash: String,
        recovery_code_hash: String,
    ) -> Result<User, CreateUserError> {
        let db = self.clone();
        tokio::task::spawn_blocking(move || {
            db.create_user(
                &username,
                &display_name,
                &password_hash,
                &recovery_code_hash,
            )
        })
        .await
        .map_err(|e| CreateUserError::Db(e.to_string()))?
    }

    pub fn find_user_for_recovery(&self, username: &str) -> Result<Option<(User, String)>, String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;
        conn.query_row(
            "SELECT id, username, display_name, created_at, recovery_code_hash
             FROM users WHERE username = ?1",
            params![username],
            |row| {
                Ok((
                    User {
                        id: row.get(0)?,
                        username: row.get(1)?,
                        display_name: row.get(2)?,
                        created_at: row.get(3)?,
                    },
                    row.get(4)?,
                ))
            },
        )
        .optional()
        .map_err(|e| e.to_string())
    }

    pub async fn find_user_for_recovery_async(
        &self,
        username: String,
    ) -> Result<Option<(User, String)>, String> {
        self.run(move |db| db.find_user_for_recovery(&username))
            .await
    }

    pub fn update_recovery_code_hash(
        &self,
        user_id: i64,
        recovery_code_hash: &str,
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "UPDATE users SET recovery_code_hash = ?1 WHERE id = ?2",
            params![recovery_code_hash, user_id],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn update_recovery_code_hash_async(
        &self,
        user_id: i64,
        recovery_code_hash: String,
    ) -> Result<(), String> {
        self.run(move |db| db.update_recovery_code_hash(user_id, &recovery_code_hash))
            .await
    }

    /// Atomically updates password + rotates one-time recovery code + revokes all prior sessions + creates one fresh session.
    pub fn reset_password_with_recovery(
        &self,
        user_id: i64,
        new_password_hash: &str,
        new_recovery_hash: &str,
        new_token_hash: &str,
    ) -> Result<(), String> {
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "UPDATE users SET password_hash = ?1, recovery_code_hash = ?2 WHERE id = ?3",
            params![new_password_hash, new_recovery_hash, user_id],
        )
        .map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM sessions WHERE user_id = ?1", params![user_id])
            .map_err(|e| e.to_string())?;
        let now = OffsetDateTime::now_utc()
            .replace_nanosecond(0)
            .unwrap_or_else(|_| OffsetDateTime::now_utc());
        let created_at = now.format(&Rfc3339).map_err(|e| e.to_string())?;
        let expires_at = (now + Duration::days(30))
            .format(&Rfc3339)
            .map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![new_token_hash, user_id, created_at, expires_at],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn reset_password_with_recovery_async(
        &self,
        user_id: i64,
        new_password_hash: String,
        new_recovery_hash: String,
        new_token_hash: String,
    ) -> Result<(), String> {
        self.run(move |db| {
            db.reset_password_with_recovery(
                user_id,
                &new_password_hash,
                &new_recovery_hash,
                &new_token_hash,
            )
        })
        .await
    }

    pub fn find_user_for_login(&self, username: &str) -> Result<Option<(User, String)>, String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;
        conn.query_row(
            "SELECT id, username, display_name, created_at, password_hash
             FROM users WHERE username = ?1",
            params![username],
            |row| {
                Ok((
                    User {
                        id: row.get(0)?,
                        username: row.get(1)?,
                        display_name: row.get(2)?,
                        created_at: row.get(3)?,
                    },
                    row.get(4)?,
                ))
            },
        )
        .optional()
        .map_err(|e| e.to_string())
    }

    pub async fn find_user_for_login_async(
        &self,
        username: String,
    ) -> Result<Option<(User, String)>, String> {
        self.run(move |db| db.find_user_for_login(&username)).await
    }

    pub fn create_session(&self, token_hash: &str, user_id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = OffsetDateTime::now_utc()
            .replace_nanosecond(0)
            .unwrap_or_else(|_| OffsetDateTime::now_utc());
        let created_at = now.format(&Rfc3339).map_err(|e| e.to_string())?;
        let expires_at = (now + Duration::days(30))
            .format(&Rfc3339)
            .map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![token_hash, user_id, created_at, expires_at],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn create_session_async(
        &self,
        token_hash: String,
        user_id: i64,
    ) -> Result<(), String> {
        self.run(move |db| db.create_session(&token_hash, user_id))
            .await
    }

    pub fn find_user_by_session(&self, token_hash: &str) -> Result<Option<User>, String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        let user = conn
            .query_row(
                "SELECT u.id, u.username, u.display_name, u.created_at
                 FROM sessions s
                 JOIN users u ON u.id = s.user_id
                 WHERE s.token_hash = ?1 AND s.expires_at > ?2",
                params![token_hash, now],
                |row| {
                    Ok(User {
                        id: row.get(0)?,
                        username: row.get(1)?,
                        display_name: row.get(2)?,
                        created_at: row.get(3)?,
                    })
                },
            )
            .optional()
            .map_err(|e| e.to_string())?;
        Ok(user)
    }

    pub async fn find_user_by_session_async(
        &self,
        token_hash: String,
    ) -> Result<Option<User>, String> {
        self.run(move |db| db.find_user_by_session(&token_hash))
            .await
    }

    pub fn delete_session(&self, token_hash: &str) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "DELETE FROM sessions WHERE token_hash = ?1",
            params![token_hash],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn delete_session_async(&self, token_hash: String) -> Result<(), String> {
        self.run(move |db| db.delete_session(&token_hash)).await
    }

    pub fn delete_all_user_sessions(&self, user_id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM sessions WHERE user_id = ?1", params![user_id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn cleanup_expired_sessions(&self) -> Result<usize, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?1", params![now])
            .map_err(|e| e.to_string())
    }

    pub async fn cleanup_expired_sessions_async(&self) -> Result<usize, String> {
        self.run(|db| db.cleanup_expired_sessions()).await
    }

    pub fn get_password_hash(&self, user_id: i64) -> Result<Option<String>, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.query_row(
            "SELECT password_hash FROM users WHERE id = ?1",
            params![user_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|e| e.to_string())
    }

    pub async fn get_password_hash_async(&self, user_id: i64) -> Result<Option<String>, String> {
        self.run(move |db| db.get_password_hash(user_id)).await
    }

    pub fn update_display_name(&self, user_id: i64, display_name: &str) -> Result<User, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "UPDATE users SET display_name = ?1 WHERE id = ?2",
            params![display_name, user_id],
        )
        .map_err(|e| e.to_string())?;
        conn.query_row(
            "SELECT id, username, display_name, created_at FROM users WHERE id = ?1",
            params![user_id],
            |row| {
                Ok(User {
                    id: row.get(0)?,
                    username: row.get(1)?,
                    display_name: row.get(2)?,
                    created_at: row.get(3)?,
                })
            },
        )
        .map_err(|e| e.to_string())
    }

    pub async fn update_display_name_async(
        &self,
        user_id: i64,
        display_name: String,
    ) -> Result<User, String> {
        self.run(move |db| db.update_display_name(user_id, &display_name))
            .await
    }

    /// Updates password hash, revokes all prior sessions, and creates one fresh replacement session atomically.
    pub fn rotate_password_and_sessions(
        &self,
        user_id: i64,
        password_hash: &str,
        new_token_hash: &str,
    ) -> Result<(), String> {
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "UPDATE users SET password_hash = ?1 WHERE id = ?2",
            params![password_hash, user_id],
        )
        .map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM sessions WHERE user_id = ?1", params![user_id])
            .map_err(|e| e.to_string())?;
        let now = OffsetDateTime::now_utc()
            .replace_nanosecond(0)
            .unwrap_or_else(|_| OffsetDateTime::now_utc());
        let created_at = now.format(&Rfc3339).map_err(|e| e.to_string())?;
        let expires_at = (now + Duration::days(30))
            .format(&Rfc3339)
            .map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![new_token_hash, user_id, created_at, expires_at],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn rotate_password_and_sessions_async(
        &self,
        user_id: i64,
        password_hash: String,
        new_token_hash: String,
    ) -> Result<(), String> {
        self.run(move |db| {
            db.rotate_password_and_sessions(user_id, &password_hash, &new_token_hash)
        })
        .await
    }

    pub fn delete_user(&self, user_id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM users WHERE id = ?1", params![user_id])
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn delete_user_async(&self, user_id: i64) -> Result<(), String> {
        self.run(move |db| db.delete_user(user_id)).await
    }

    pub fn set_chapter_read(
        &self,
        user_id: i64,
        chapter_slug: &str,
        completed: bool,
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        conn.execute(
            "INSERT INTO chapter_progress (user_id, chapter_slug, completed, updated_at)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(user_id, chapter_slug)
             DO UPDATE SET completed = excluded.completed, updated_at = excluded.updated_at",
            params![user_id, chapter_slug, if completed { 1 } else { 0 }, now],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn set_chapter_read_async(
        &self,
        user_id: i64,
        chapter_slug: String,
        completed: bool,
    ) -> Result<(), String> {
        self.run(move |db| db.set_chapter_read(user_id, &chapter_slug, completed))
            .await
    }

    pub fn record_quiz_attempt(
        &self,
        user_id: i64,
        chapter_slug: &str,
        score: i64,
        total: i64,
        missed_ids: &[String],
    ) -> Result<(), String> {
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        let now = now_iso();
        let missed_json = serde_json::to_string(missed_ids).unwrap_or_else(|_| "[]".into());
        tx.execute(
            "INSERT INTO quiz_attempts (user_id, chapter_slug, score, total, missed_ids_json, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![user_id, chapter_slug, score, total, missed_json, now],
        )
        .map_err(|e| e.to_string())?;

        // Keep storage bounded while preserving the best-scoring row and recent attempts.
        let count: i64 = tx
            .query_row(
                "SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ?1 AND chapter_slug = ?2",
                params![user_id, chapter_slug],
                |r| r.get(0),
            )
            .unwrap_or(0);
        if count > MAX_QUIZ_ATTEMPTS_PER_CHAPTER {
            tx.execute(
                "DELETE FROM quiz_attempts
                 WHERE user_id = ?1 AND chapter_slug = ?2
                   AND id NOT IN (
                     SELECT id FROM quiz_attempts
                     WHERE user_id = ?1 AND chapter_slug = ?2
                     ORDER BY id DESC LIMIT ?3
                   )
                   AND id != (
                     SELECT id FROM quiz_attempts
                     WHERE user_id = ?1 AND chapter_slug = ?2
                     ORDER BY score DESC, id DESC LIMIT 1
                   )",
                params![user_id, chapter_slug, MAX_QUIZ_ATTEMPTS_PER_CHAPTER - 1],
            )
            .map_err(|e| e.to_string())?;
        }
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn record_quiz_attempt_async(
        &self,
        user_id: i64,
        chapter_slug: String,
        score: i64,
        total: i64,
        missed_ids: Vec<String>,
    ) -> Result<(), String> {
        self.run(move |db| {
            db.record_quiz_attempt(user_id, &chapter_slug, score, total, &missed_ids)
        })
        .await
    }

    pub fn record_exercise_completion(
        &self,
        user_id: i64,
        exercise_id: &str,
        details: &serde_json::Value,
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        let raw_json = serde_json::to_string(details).unwrap_or_else(|_| "{}".into());
        let details_json = if raw_json.len() <= MAX_DETAILS_JSON_BYTES {
            raw_json
        } else {
            "{}".into()
        };
        conn.execute(
            "INSERT INTO exercise_completions (user_id, exercise_id, details_json, completed_at)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(user_id, exercise_id)
             DO UPDATE SET details_json = excluded.details_json, completed_at = excluded.completed_at",
            params![user_id, exercise_id, details_json, now],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn record_exercise_completion_async(
        &self,
        user_id: i64,
        exercise_id: String,
        details: serde_json::Value,
    ) -> Result<(), String> {
        self.run(move |db| db.record_exercise_completion(user_id, &exercise_id, &details))
            .await
    }

    /// Atomically validates and merges anonymous localStorage progress into the authenticated user's database records.
    pub fn merge_local_progress(
        &self,
        user_id: i64,
        payload: &SyncPayload,
        catalog: &CourseCatalog,
    ) -> Result<(), String> {
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        let now = now_iso();

        for slug in payload.read_chapters.iter().take(MAX_SYNC_ITEMS) {
            if catalog.valid_chapters.contains(slug) {
                tx.execute(
                    "INSERT INTO chapter_progress (user_id, chapter_slug, completed, updated_at)
                     VALUES (?1, ?2, 1, ?3)
                     ON CONFLICT(user_id, chapter_slug)
                     DO UPDATE SET completed = 1, updated_at = excluded.updated_at",
                    params![user_id, slug, now],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        for ex_id in payload.completed_exercises.iter().take(MAX_SYNC_ITEMS) {
            if catalog.valid_exercises.contains(ex_id) {
                tx.execute(
                    "INSERT OR IGNORE INTO exercise_completions (user_id, exercise_id, details_json, completed_at)
                     VALUES (?1, ?2, '{}', ?3)",
                    params![user_id, ex_id, now],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        for quiz in payload.quizzes.iter().take(MAX_SYNC_ITEMS) {
            let Some(chapter) = catalog.chapters_by_slug.get(&quiz.chapter_slug) else {
                continue;
            };
            let Some(quiz_def) = &chapter.quiz else {
                continue;
            };
            let expected_total = quiz_def.questions.len() as i64;
            if expected_total <= 0 {
                continue;
            }
            let valid_ids: HashSet<&str> = quiz_def.questions.iter().map(|q| q.id()).collect();
            let mut seen_missed: HashSet<&str> = HashSet::new();
            let clean_missed: Vec<String> = quiz
                .missed_ids
                .iter()
                .filter(|id| valid_ids.contains(id.as_str()) && seen_missed.insert(id.as_str()))
                .take(quiz_def.questions.len())
                .cloned()
                .collect();

            let last_score = quiz.score.clamp(0, expected_total);
            let best_score = quiz
                .best_score
                .unwrap_or(last_score)
                .clamp(last_score, expected_total);

            let (existing_count, existing_best): (i64, i64) = tx
                .query_row(
                    "SELECT COUNT(*), COALESCE(MAX(score), -1) FROM quiz_attempts WHERE user_id = ?1 AND chapter_slug = ?2",
                    params![user_id, quiz.chapter_slug],
                    |r| Ok((r.get(0)?, r.get(1)?)),
                )
                .unwrap_or((0, -1));

            // Insert if no prior attempt OR if local best_score strictly improves the server best_score.
            if existing_count == 0 || best_score > existing_best {
                if best_score > last_score {
                    tx.execute(
                        "INSERT INTO quiz_attempts (user_id, chapter_slug, score, total, missed_ids_json, created_at)
                         VALUES (?1, ?2, ?3, ?4, '[]', ?5)",
                        params![user_id, quiz.chapter_slug, best_score, expected_total, now],
                    )
                    .map_err(|e| e.to_string())?;
                }
                let missed_json =
                    serde_json::to_string(&clean_missed).unwrap_or_else(|_| "[]".into());
                tx.execute(
                    "INSERT INTO quiz_attempts (user_id, chapter_slug, score, total, missed_ids_json, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![
                        user_id,
                        quiz.chapter_slug,
                        last_score,
                        expected_total,
                        missed_json,
                        now
                    ],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        for slug in payload.completed_missions.iter().take(MAX_SYNC_ITEMS) {
            if catalog.valid_chapters.contains(slug) {
                tx.execute(
                    "INSERT OR IGNORE INTO completed_missions (user_id, chapter_slug, completed_at)
                     VALUES (?1, ?2, ?3)",
                    params![user_id, slug, now],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        for key in payload
            .mastered_questions
            .iter()
            .take(MAX_SYNC_MASTERED_QUESTIONS)
        {
            if let Some((slug, qid)) = key.split_once("::") {
                let valid_qid = !qid.is_empty()
                    && qid.len() <= 64
                    && catalog
                        .chapters_by_slug
                        .get(slug)
                        .and_then(|ch| ch.quiz.as_ref())
                        .is_some_and(|q| q.questions.iter().any(|item| item.id() == qid));
                if valid_qid {
                    let next_rev = (OffsetDateTime::now_utc() + Duration::days(7))
                        .replace_nanosecond(0)
                        .unwrap_or_else(|_| OffsetDateTime::now_utc())
                        .format(&Rfc3339)
                        .unwrap_or_else(|_| now.clone());
                    tx.execute(
                        "INSERT INTO revision_mastery
                            (user_id, chapter_slug, question_id, status, streak, next_review_at, updated_at)
                         VALUES (?1, ?2, ?3, 'mastered', 1, ?4, ?5)
                         ON CONFLICT(user_id, chapter_slug, question_id) DO UPDATE SET
                            status = 'mastered',
                            streak = MAX(revision_mastery.streak, 1),
                            next_review_at = excluded.next_review_at,
                            updated_at = excluded.updated_at",
                        params![user_id, slug, qid, next_rev, now],
                    )
                    .map_err(|e| e.to_string())?;
                }
            }
        }

        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn merge_local_progress_async(
        &self,
        user_id: i64,
        payload: SyncPayload,
        catalog: Arc<CourseCatalog>,
    ) -> Result<(), String> {
        self.run(move |db| db.merge_local_progress(user_id, &payload, &catalog))
            .await
    }

    pub fn set_mission_completed(
        &self,
        user_id: i64,
        chapter_slug: &str,
        completed: bool,
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        if completed {
            let now = now_iso();
            conn.execute(
                "INSERT INTO completed_missions (user_id, chapter_slug, completed_at)
                 VALUES (?1, ?2, ?3)
                 ON CONFLICT(user_id, chapter_slug) DO UPDATE SET completed_at = excluded.completed_at",
                params![user_id, chapter_slug, now],
            )
            .map_err(|e| e.to_string())?;
        } else {
            conn.execute(
                "DELETE FROM completed_missions WHERE user_id = ?1 AND chapter_slug = ?2",
                params![user_id, chapter_slug],
            )
            .map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub async fn set_mission_completed_async(
        &self,
        user_id: i64,
        chapter_slug: String,
        completed: bool,
    ) -> Result<(), String> {
        self.run(move |db| db.set_mission_completed(user_id, &chapter_slug, completed))
            .await
    }

    pub fn record_challenge_run(
        &self,
        user_id: i64,
        score: i64,
        harvest_kg: f64,
        soil_health: i64,
    ) -> Result<ChallengeSummary, String> {
        let clean_score = score.clamp(0, 100);
        let clean_kg = if harvest_kg.is_finite() {
            (harvest_kg.clamp(0.0, 500.0) * 10.0).round() / 10.0
        } else {
            0.0
        };
        let clean_soil = soil_health.clamp(0, 100);
        let now = now_iso();
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO challenge_scores (user_id, best_score, best_harvest_kg, best_soil_health, runs, updated_at)
             VALUES (?1, ?2, ?3, ?4, 1, ?5)
             ON CONFLICT(user_id) DO UPDATE SET
                best_score = MAX(challenge_scores.best_score, excluded.best_score),
                best_harvest_kg = MAX(challenge_scores.best_harvest_kg, excluded.best_harvest_kg),
                best_soil_health = MAX(challenge_scores.best_soil_health, excluded.best_soil_health),
                runs = challenge_scores.runs + 1,
                updated_at = excluded.updated_at",
            params![user_id, clean_score, clean_kg, clean_soil, now],
        )
        .map_err(|e| e.to_string())?;
        conn.query_row(
            "SELECT best_score, best_harvest_kg, best_soil_health, runs, updated_at
             FROM challenge_scores WHERE user_id = ?1",
            params![user_id],
            |row| {
                Ok(ChallengeSummary {
                    best_score: row.get(0)?,
                    best_harvest_kg: row.get(1)?,
                    best_soil_health: row.get(2)?,
                    runs: row.get(3)?,
                    updated_at: row.get(4)?,
                })
            },
        )
        .map_err(|e| e.to_string())
    }

    pub async fn record_challenge_run_async(
        &self,
        user_id: i64,
        score: i64,
        harvest_kg: f64,
        soil_health: i64,
    ) -> Result<ChallengeSummary, String> {
        self.run(move |db| db.record_challenge_run(user_id, score, harvest_kg, soil_health))
            .await
    }

    pub fn get_user_progress(&self, user_id: i64) -> Result<UserProgress, String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;

        let mut read_chapters = Vec::new();
        {
            let mut stmt = conn
                .prepare(
                    "SELECT chapter_slug FROM chapter_progress
                     WHERE user_id = ?1 AND completed = 1
                     ORDER BY chapter_slug",
                )
                .map_err(|e| e.to_string())?;
            let rows = stmt
                .query_map(params![user_id], |row| row.get::<_, String>(0))
                .map_err(|e| e.to_string())?;
            for r in rows {
                read_chapters.push(r.map_err(|e| e.to_string())?);
            }
        }

        let mut completed_exercises = Vec::new();
        {
            let mut stmt = conn
                .prepare(
                    "SELECT exercise_id FROM exercise_completions
                     WHERE user_id = ?1
                     ORDER BY exercise_id",
                )
                .map_err(|e| e.to_string())?;
            let rows = stmt
                .query_map(params![user_id], |row| row.get::<_, String>(0))
                .map_err(|e| e.to_string())?;
            for r in rows {
                completed_exercises.push(r.map_err(|e| e.to_string())?);
            }
        }

        let mut completed_missions = Vec::new();
        {
            let mut stmt = conn
                .prepare(
                    "SELECT chapter_slug FROM completed_missions
                     WHERE user_id = ?1
                     ORDER BY chapter_slug",
                )
                .map_err(|e| e.to_string())?;
            let rows = stmt
                .query_map(params![user_id], |row| row.get::<_, String>(0))
                .map_err(|e| e.to_string())?;
            for r in rows {
                completed_missions.push(r.map_err(|e| e.to_string())?);
            }
        }

        let mut quizzes: HashMap<String, QuizSummary> = HashMap::new();
        {
            let mut stmt = conn
                .prepare(
                    "SELECT chapter_slug, score, total, missed_ids_json, created_at
                     FROM quiz_attempts
                     WHERE user_id = ?1
                     ORDER BY id ASC",
                )
                .map_err(|e| e.to_string())?;
            let rows = stmt
                .query_map(params![user_id], |row| {
                    Ok((
                        row.get::<_, String>(0)?,
                        row.get::<_, i64>(1)?,
                        row.get::<_, i64>(2)?,
                        row.get::<_, String>(3)?,
                        row.get::<_, String>(4)?,
                    ))
                })
                .map_err(|e| e.to_string())?;

            for row in rows {
                let (slug, score, total, missed_json, created_at) =
                    row.map_err(|e| e.to_string())?;
                let missed: Vec<String> = serde_json::from_str(&missed_json).unwrap_or_default();
                let entry = quizzes.entry(slug.clone()).or_insert_with(|| QuizSummary {
                    chapter_slug: slug,
                    best_score: score,
                    total,
                    attempts: 0,
                    last_score: score,
                    last_missed_ids: Vec::new(),
                    last_attempt_at: created_at.clone(),
                });
                entry.attempts += 1;
                if score > entry.best_score {
                    entry.best_score = score;
                }
                entry.total = total;
                entry.last_score = score;
                entry.last_missed_ids = missed;
                entry.last_attempt_at = created_at;
            }
        }

        let mut mastered_questions = Vec::new();
        let mut srs_items = Vec::new();
        {
            let mut stmt = conn
                .prepare(
                    "SELECT chapter_slug, question_id, status, streak, next_review_at
                     FROM revision_mastery
                     WHERE user_id = ?1
                     ORDER BY next_review_at ASC",
                )
                .map_err(|e| e.to_string())?;
            let rows = stmt
                .query_map(params![user_id], |row| {
                    Ok(SrsItem {
                        chapter_slug: row.get(0)?,
                        question_id: row.get(1)?,
                        status: row.get(2)?,
                        streak: row.get(3)?,
                        next_review_at: row.get(4)?,
                    })
                })
                .map_err(|e| e.to_string())?;
            for r in rows {
                let item = r.map_err(|e| e.to_string())?;
                if item.status == "mastered" {
                    mastered_questions.push(format!("{}::{}", item.chapter_slug, item.question_id));
                }
                srs_items.push(item);
            }
        }

        let challenge_best = conn
            .query_row(
                "SELECT best_score, best_harvest_kg, best_soil_health, runs, updated_at
                 FROM challenge_scores WHERE user_id = ?1",
                params![user_id],
                |row| {
                    Ok(ChallengeSummary {
                        best_score: row.get(0)?,
                        best_harvest_kg: row.get(1)?,
                        best_soil_health: row.get(2)?,
                        runs: row.get(3)?,
                        updated_at: row.get(4)?,
                    })
                },
            )
            .optional()
            .map_err(|e| e.to_string())?;

        Ok(UserProgress {
            read_chapters,
            completed_exercises,
            completed_missions,
            quizzes,
            mastered_questions,
            srs_items,
            challenge_best,
        })
    }

    pub async fn get_user_progress_async(&self, user_id: i64) -> Result<UserProgress, String> {
        self.run(move |db| db.get_user_progress(user_id)).await
    }

    pub fn get_garden_profile(&self, user_id: i64) -> Result<GardenProfile, String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;
        let found = conn
            .query_row(
                "SELECT soil_type, climate_zone, bed_count, bed_length_m,
                        rotation_grid_json, season_plan_json, garden_plan_json, notes, updated_at
                 FROM user_garden_profiles
                 WHERE user_id = ?1",
                params![user_id],
                |row| {
                    Ok(GardenProfile {
                        soil_type: row.get(0)?,
                        climate_zone: row.get(1)?,
                        bed_count: row.get(2)?,
                        bed_length_m: row.get(3)?,
                        rotation_grid_json: row.get(4)?,
                        season_plan_json: row.get(5)?,
                        garden_plan_json: row.get(6)?,
                        notes: row.get(7)?,
                        updated_at: row.get(8)?,
                    })
                },
            )
            .optional()
            .map_err(|e| e.to_string())?;

        Ok(found.unwrap_or_else(|| GardenProfile {
            soil_type: String::new(),
            climate_zone: "tempere".into(),
            bed_count: 4,
            bed_length_m: 4.0,
            rotation_grid_json: String::new(),
            season_plan_json: String::new(),
            garden_plan_json: String::new(),
            notes: String::new(),
            updated_at: String::new(),
        }))
    }

    pub async fn get_garden_profile_async(&self, user_id: i64) -> Result<GardenProfile, String> {
        self.run(move |db| db.get_garden_profile(user_id)).await
    }

    pub fn upsert_garden_profile(
        &self,
        user_id: i64,
        profile: &GardenProfile,
    ) -> Result<GardenProfile, String> {
        let soil = match profile.soil_type.as_str() {
            "franc" | "argileux" | "sableux" | "limoneux" => profile.soil_type.as_str(),
            _ => "",
        };
        let climate = match profile.climate_zone.as_str() {
            "oceanique" | "tempere" | "continental" | "mediterraneen" => {
                profile.climate_zone.as_str()
            }
            _ => "tempere",
        };
        let bed_count = profile.bed_count.clamp(1, 50);
        let bed_length_m = if profile.bed_length_m.is_finite() {
            (profile.bed_length_m.clamp(1.0, 50.0) * 10.0).round() / 10.0
        } else {
            4.0
        };
        let clamp_str = |s: &str, max_bytes: usize| -> String {
            if s.len() <= max_bytes {
                s.to_string()
            } else {
                String::new()
            }
        };
        let rotation_grid_json = clamp_str(&profile.rotation_grid_json, MAX_PROFILE_JSON_BYTES);
        let season_plan_json = clamp_str(&profile.season_plan_json, MAX_PROFILE_JSON_BYTES);
        let garden_plan_json = clamp_str(&profile.garden_plan_json, MAX_PROFILE_JSON_BYTES);
        let notes: String = profile
            .notes
            .trim()
            .chars()
            .take(MAX_PROFILE_NOTES_BYTES / 2)
            .collect();
        let now = now_iso();

        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO user_garden_profiles
                (user_id, soil_type, climate_zone, bed_count, bed_length_m,
                 rotation_grid_json, season_plan_json, garden_plan_json, notes, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
             ON CONFLICT(user_id) DO UPDATE SET
                soil_type = excluded.soil_type,
                climate_zone = excluded.climate_zone,
                bed_count = excluded.bed_count,
                bed_length_m = excluded.bed_length_m,
                rotation_grid_json = CASE WHEN excluded.rotation_grid_json != '' THEN excluded.rotation_grid_json ELSE user_garden_profiles.rotation_grid_json END,
                season_plan_json = CASE WHEN excluded.season_plan_json != '' THEN excluded.season_plan_json ELSE user_garden_profiles.season_plan_json END,
                garden_plan_json = CASE WHEN excluded.garden_plan_json != '' THEN excluded.garden_plan_json ELSE user_garden_profiles.garden_plan_json END,
                notes = excluded.notes,
                updated_at = excluded.updated_at",
            params![
                user_id,
                soil,
                climate,
                bed_count,
                bed_length_m,
                rotation_grid_json,
                season_plan_json,
                garden_plan_json,
                notes,
                now
            ],
        )
        .map_err(|e| e.to_string())?;
        drop(conn);
        self.get_garden_profile(user_id)
    }

    pub async fn upsert_garden_profile_async(
        &self,
        user_id: i64,
        profile: GardenProfile,
    ) -> Result<GardenProfile, String> {
        self.run(move |db| db.upsert_garden_profile(user_id, &profile))
            .await
    }

    pub fn patch_garden_profile(
        &self,
        user_id: i64,
        patch: &GardenProfilePatch,
    ) -> Result<GardenProfile, String> {
        let mut merged = self.get_garden_profile(user_id)?;
        if let Some(soil) = &patch.soil_type {
            merged.soil_type = soil.clone();
        }
        if let Some(climate) = &patch.climate_zone {
            if matches!(
                climate.as_str(),
                "oceanique" | "tempere" | "continental" | "mediterraneen"
            ) {
                merged.climate_zone = climate.clone();
            }
        }
        if let Some(bc) = patch.bed_count {
            merged.bed_count = bc;
        }
        if let Some(bl) = patch.bed_length_m {
            merged.bed_length_m = bl;
        }
        if let Some(rg) = &patch.rotation_grid_json {
            if !rg.is_empty() {
                merged.rotation_grid_json = rg.clone();
            }
        }
        if let Some(sp) = &patch.season_plan_json {
            if !sp.is_empty() {
                merged.season_plan_json = sp.clone();
            }
        }
        if let Some(gp) = &patch.garden_plan_json {
            if !gp.is_empty() {
                merged.garden_plan_json = gp.clone();
            }
        }
        if let Some(notes) = &patch.notes {
            merged.notes = notes.clone();
        }
        self.upsert_garden_profile(user_id, &merged)
    }

    pub async fn patch_garden_profile_async(
        &self,
        user_id: i64,
        patch: GardenProfilePatch,
    ) -> Result<GardenProfile, String> {
        self.run(move |db| db.patch_garden_profile(user_id, &patch))
            .await
    }

    /// Merges anonymous local garden profile into an account on register/login without overwriting
    /// existing non-empty server fields.
    pub fn merge_garden_profile(
        &self,
        user_id: i64,
        incoming: &GardenProfile,
    ) -> Result<GardenProfile, String> {
        let existing = self.get_garden_profile(user_id)?;
        let merged = GardenProfile {
            soil_type: if !existing.soil_type.is_empty() {
                existing.soil_type
            } else {
                incoming.soil_type.clone()
            },
            climate_zone: if existing.updated_at.is_empty() && !incoming.climate_zone.is_empty() {
                incoming.climate_zone.clone()
            } else if !existing.climate_zone.is_empty() {
                existing.climate_zone
            } else {
                incoming.climate_zone.clone()
            },
            bed_count: if existing.updated_at.is_empty() && incoming.bed_count > 0 {
                incoming.bed_count
            } else {
                existing.bed_count
            },
            bed_length_m: if existing.updated_at.is_empty() && incoming.bed_length_m > 0.0 {
                incoming.bed_length_m
            } else {
                existing.bed_length_m
            },
            rotation_grid_json: if !existing.rotation_grid_json.is_empty() {
                existing.rotation_grid_json
            } else {
                incoming.rotation_grid_json.clone()
            },
            season_plan_json: if !existing.season_plan_json.is_empty() {
                existing.season_plan_json
            } else {
                incoming.season_plan_json.clone()
            },
            garden_plan_json: if !existing.garden_plan_json.is_empty() {
                existing.garden_plan_json
            } else {
                incoming.garden_plan_json.clone()
            },
            notes: if !existing.notes.is_empty() {
                existing.notes
            } else {
                incoming.notes.clone()
            },
            updated_at: existing.updated_at,
        };
        self.upsert_garden_profile(user_id, &merged)
    }

    pub async fn merge_garden_profile_async(
        &self,
        user_id: i64,
        incoming: GardenProfile,
    ) -> Result<GardenProfile, String> {
        self.run(move |db| db.merge_garden_profile(user_id, &incoming))
            .await
    }

    /// Records a single Express Review / SRS answer and computes the next spaced-repetition interval (1d -> 3d -> 7d -> 21d).
    pub fn record_revision_result(
        &self,
        user_id: i64,
        chapter_slug: &str,
        question_id: &str,
        correct: bool,
    ) -> Result<SrsItem, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let prev_streak: i64 = conn
            .query_row(
                "SELECT streak FROM revision_mastery
                 WHERE user_id = ?1 AND chapter_slug = ?2 AND question_id = ?3",
                params![user_id, chapter_slug, question_id],
                |r| r.get(0),
            )
            .optional()
            .map_err(|e| e.to_string())?
            .unwrap_or(0);

        let (status, streak, days_ahead) = if correct {
            let next_streak = (prev_streak + 1).min(10);
            let days = match next_streak {
                1 => 3,
                2 => 7,
                3 => 14,
                _ => 21,
            };
            ("mastered", next_streak, days)
        } else {
            ("review", 0, 1)
        };

        let now_dt = OffsetDateTime::now_utc()
            .replace_nanosecond(0)
            .unwrap_or_else(|_| OffsetDateTime::now_utc());
        let updated_at = now_dt
            .format(&Rfc3339)
            .unwrap_or_else(|_| "2026-01-01T00:00:00Z".into());
        let next_review_at = (now_dt + Duration::days(days_ahead))
            .format(&Rfc3339)
            .unwrap_or_else(|_| updated_at.clone());

        conn.execute(
            "INSERT INTO revision_mastery
                (user_id, chapter_slug, question_id, status, streak, next_review_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
             ON CONFLICT(user_id, chapter_slug, question_id) DO UPDATE SET
                status = excluded.status,
                streak = excluded.streak,
                next_review_at = excluded.next_review_at,
                updated_at = excluded.updated_at",
            params![
                user_id,
                chapter_slug,
                question_id,
                status,
                streak,
                next_review_at,
                updated_at
            ],
        )
        .map_err(|e| e.to_string())?;

        Ok(SrsItem {
            chapter_slug: chapter_slug.to_string(),
            question_id: question_id.to_string(),
            status: status.to_string(),
            streak,
            next_review_at,
        })
    }

    pub async fn record_revision_result_async(
        &self,
        user_id: i64,
        chapter_slug: String,
        question_id: String,
        correct: bool,
    ) -> Result<SrsItem, String> {
        self.run(move |db| db.record_revision_result(user_id, &chapter_slug, &question_id, correct))
            .await
    }

    pub fn list_garden_logs(&self, user_id: i64) -> Result<Vec<GardenLog>, String> {
        let conn = self.read_conn().lock().map_err(|e| e.to_string())?;
        let mut stmt = conn
            .prepare(
                "SELECT id, log_date, bed_number, crop_slug, action_kind, note, created_at
                 FROM garden_logs
                 WHERE user_id = ?1
                 ORDER BY log_date DESC, id DESC
                 LIMIT ?2",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(params![user_id, MAX_GARDEN_LOGS_PER_USER], |row| {
                Ok(GardenLog {
                    id: row.get(0)?,
                    log_date: row.get(1)?,
                    bed_number: row.get(2)?,
                    crop_slug: row.get(3)?,
                    action_kind: row.get(4)?,
                    note: row.get(5)?,
                    created_at: row.get(6)?,
                })
            })
            .map_err(|e| e.to_string())?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r.map_err(|e| e.to_string())?);
        }
        Ok(out)
    }

    pub async fn list_garden_logs_async(&self, user_id: i64) -> Result<Vec<GardenLog>, String> {
        self.run(move |db| db.list_garden_logs(user_id)).await
    }

    fn sanitize_garden_log(input: &CreateGardenLog) -> (String, i64, String, String, String) {
        let raw_date = input.log_date.trim();
        let valid_date = raw_date.len() == 10
            && raw_date.as_bytes()[4] == b'-'
            && raw_date.as_bytes()[7] == b'-'
            && raw_date
                .bytes()
                .enumerate()
                .all(|(i, b)| i == 4 || i == 7 || b.is_ascii_digit());
        let log_date = if valid_date {
            raw_date.to_string()
        } else {
            now_iso().chars().take(10).collect()
        };
        let bed_number = input.bed_number.clamp(0, 50);
        let crop_slug: String = input
            .crop_slug
            .trim()
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
            .take(64)
            .collect();
        let action_kind = match input.action_kind.trim() {
            "semis" | "plantation" | "paillage" | "compost" | "arrosage" | "recolte" | "soin"
            | "observation" => input.action_kind.trim().to_string(),
            _ => "observation".to_string(),
        };
        let note: String = input.note.trim().chars().take(400).collect();
        (log_date, bed_number, crop_slug, action_kind, note)
    }

    pub fn create_garden_log(
        &self,
        user_id: i64,
        input: &CreateGardenLog,
    ) -> Result<GardenLog, String> {
        let (log_date, bed_number, crop_slug, action_kind, note) = Self::sanitize_garden_log(input);
        let created_at = now_iso();
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO garden_logs
                (user_id, log_date, bed_number, crop_slug, action_kind, note, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                user_id,
                log_date,
                bed_number,
                crop_slug,
                action_kind,
                note,
                created_at
            ],
        )
        .map_err(|e| e.to_string())?;
        let id = tx.last_insert_rowid();

        // Keep log history bounded per user.
        tx.execute(
            "DELETE FROM garden_logs
             WHERE user_id = ?1
               AND id NOT IN (
                 SELECT id FROM garden_logs
                 WHERE user_id = ?1
                 ORDER BY log_date DESC, id DESC
                 LIMIT ?2
               )",
            params![user_id, MAX_GARDEN_LOGS_PER_USER],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;

        Ok(GardenLog {
            id,
            log_date,
            bed_number,
            crop_slug,
            action_kind,
            note,
            created_at,
        })
    }

    pub async fn create_garden_log_async(
        &self,
        user_id: i64,
        input: CreateGardenLog,
    ) -> Result<GardenLog, String> {
        self.run(move |db| db.create_garden_log(user_id, &input))
            .await
    }

    pub fn delete_garden_log(&self, user_id: i64, log_id: i64) -> Result<bool, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let changed = conn
            .execute(
                "DELETE FROM garden_logs WHERE id = ?1 AND user_id = ?2",
                params![log_id, user_id],
            )
            .map_err(|e| e.to_string())?;
        Ok(changed > 0)
    }

    pub async fn delete_garden_log_async(&self, user_id: i64, log_id: i64) -> Result<bool, String> {
        self.run(move |db| db.delete_garden_log(user_id, log_id))
            .await
    }

    pub fn merge_garden_logs(&self, user_id: i64, logs: &[CreateGardenLog]) -> Result<(), String> {
        if logs.is_empty() {
            return Ok(());
        }
        let mut conn = self.conn.lock().map_err(|e| e.to_string())?;
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        let created_at = now_iso();

        for item in logs.iter().take(128) {
            let (log_date, bed_number, crop_slug, action_kind, note) =
                Self::sanitize_garden_log(item);
            if note.is_empty() && crop_slug.is_empty() {
                continue;
            }
            let exists: i64 = tx
                .query_row(
                    "SELECT COUNT(*) FROM garden_logs
                     WHERE user_id = ?1 AND log_date = ?2 AND bed_number = ?3
                       AND crop_slug = ?4 AND action_kind = ?5 AND note = ?6",
                    params![user_id, log_date, bed_number, crop_slug, action_kind, note],
                    |r| r.get(0),
                )
                .unwrap_or(0);
            if exists == 0 {
                tx.execute(
                    "INSERT INTO garden_logs
                        (user_id, log_date, bed_number, crop_slug, action_kind, note, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                    params![
                        user_id,
                        log_date,
                        bed_number,
                        crop_slug,
                        action_kind,
                        note,
                        created_at
                    ],
                )
                .map_err(|e| e.to_string())?;
            }
        }
        tx.execute(
            "DELETE FROM garden_logs
             WHERE user_id = ?1
               AND id NOT IN (
                 SELECT id FROM garden_logs
                 WHERE user_id = ?1
                 ORDER BY log_date DESC, id DESC
                 LIMIT ?2
               )",
            params![user_id, MAX_GARDEN_LOGS_PER_USER],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn merge_garden_logs_async(
        &self,
        user_id: i64,
        logs: Vec<CreateGardenLog>,
    ) -> Result<(), String> {
        self.run(move |db| db.merge_garden_logs(user_id, &logs))
            .await
    }
}
