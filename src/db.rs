use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::{Arc, Mutex};
use time::format_description::well_known::Rfc3339;
use time::{Duration, OffsetDateTime};

#[derive(Clone)]
pub struct Db {
    conn: Arc<Mutex<Connection>>,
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

#[derive(Debug, Clone, Default, Serialize)]
pub struct UserProgress {
    pub read_chapters: Vec<String>,
    pub completed_exercises: Vec<String>,
    pub quizzes: HashMap<String, QuizSummary>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SyncQuizEntry {
    pub chapter_slug: String,
    pub score: i64,
    pub total: i64,
    #[serde(default)]
    pub missed_ids: Vec<String>,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct SyncPayload {
    #[serde(default)]
    pub read_chapters: Vec<String>,
    #[serde(default)]
    pub completed_exercises: Vec<String>,
    #[serde(default)]
    pub quizzes: Vec<SyncQuizEntry>,
}

pub fn now_iso() -> String {
    OffsetDateTime::now_utc()
        .format(&Rfc3339)
        .unwrap_or_else(|_| "2026-01-01T00:00:00Z".into())
}

impl Db {
    pub fn open(path: &Path) -> Result<Self, String> {
        if let Some(parent) = path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)
                    .map_err(|e| format!("Impossible de créer {}: {e}", parent.display()))?;
            }
        }
        let conn = Connection::open(path)
            .map_err(|e| format!("Impossible d'ouvrir SQLite {}: {e}", path.display()))?;
        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init()?;
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self, String> {
        let conn = Connection::open_in_memory()
            .map_err(|e| format!("Impossible d'ouvrir SQLite en mémoire: {e}"))?;
        let db = Self {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init()?;
        Ok(db)
    }

    fn init(&self) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA foreign_keys = ON;
            PRAGMA busy_timeout = 5000;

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
            ",
        )
        .map_err(|e| format!("Erreur d'initialisation SQLite: {e}"))?;
        Ok(())
    }

    pub fn health_check(&self) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let ok: i64 = conn
            .query_row("SELECT 1", [], |row| row.get(0))
            .map_err(|e| e.to_string())?;
        if ok == 1 {
            Ok(())
        } else {
            Err("unexpected health check result".into())
        }
    }

    pub fn create_user(
        &self,
        username: &str,
        display_name: &str,
        password_hash: &str,
    ) -> Result<User, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let created_at = now_iso();
        conn.execute(
            "INSERT INTO users (username, display_name, password_hash, created_at)
             VALUES (?1, ?2, ?3, ?4)",
            params![username, display_name, password_hash, created_at],
        )
        .map_err(|e| {
            if let rusqlite::Error::SqliteFailure(err, _) = &e {
                if err.extended_code == rusqlite::ffi::SQLITE_CONSTRAINT_UNIQUE {
                    return "Ce nom d'utilisateur est déjà pris.".to_string();
                }
            }
            format!("Erreur lors de la création du compte: {e}")
        })?;
        let id = conn.last_insert_rowid();
        Ok(User {
            id,
            username: username.to_string(),
            display_name: display_name.to_string(),
            created_at,
        })
    }

    pub fn find_user_for_login(&self, username: &str) -> Result<Option<(User, String)>, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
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

    pub fn create_session(&self, token_hash: &str, user_id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = OffsetDateTime::now_utc();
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

    pub fn find_user_by_session(&self, token_hash: &str) -> Result<Option<User>, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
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

    pub fn delete_session(&self, token_hash: &str) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "DELETE FROM sessions WHERE token_hash = ?1",
            params![token_hash],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn cleanup_expired_sessions(&self) -> Result<usize, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?1", params![now])
            .map_err(|e| e.to_string())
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

    pub fn update_password_hash(&self, user_id: i64, password_hash: &str) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "UPDATE users SET password_hash = ?1 WHERE id = ?2",
            params![password_hash, user_id],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn delete_user(&self, user_id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM users WHERE id = ?1", params![user_id])
            .map_err(|e| e.to_string())?;
        Ok(())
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

    pub fn record_quiz_attempt(
        &self,
        user_id: i64,
        chapter_slug: &str,
        score: i64,
        total: i64,
        missed_ids: &[String],
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        let missed_json = serde_json::to_string(missed_ids).unwrap_or_else(|_| "[]".into());
        conn.execute(
            "INSERT INTO quiz_attempts (user_id, chapter_slug, score, total, missed_ids_json, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![user_id, chapter_slug, score, total, missed_json, now],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn record_exercise_completion(
        &self,
        user_id: i64,
        exercise_id: &str,
        details: &serde_json::Value,
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();
        let details_json = serde_json::to_string(details).unwrap_or_else(|_| "{}".into());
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

    /// Merges anonymous localStorage progress into the authenticated user's database records.
    pub fn merge_local_progress(
        &self,
        user_id: i64,
        payload: &SyncPayload,
        valid_chapters: &HashSet<String>,
        valid_exercises: &HashSet<String>,
    ) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let now = now_iso();

        for slug in &payload.read_chapters {
            if valid_chapters.contains(slug) {
                conn.execute(
                    "INSERT INTO chapter_progress (user_id, chapter_slug, completed, updated_at)
                     VALUES (?1, ?2, 1, ?3)
                     ON CONFLICT(user_id, chapter_slug)
                     DO UPDATE SET completed = 1, updated_at = excluded.updated_at",
                    params![user_id, slug, now],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        for ex_id in &payload.completed_exercises {
            if valid_exercises.contains(ex_id) {
                conn.execute(
                    "INSERT OR IGNORE INTO exercise_completions (user_id, exercise_id, details_json, completed_at)
                     VALUES (?1, ?2, '{}', ?3)",
                    params![user_id, ex_id, now],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        for quiz in &payload.quizzes {
            if !valid_chapters.contains(&quiz.chapter_slug) || quiz.total <= 0 {
                continue;
            }
            let existing: i64 = conn
                .query_row(
                    "SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ?1 AND chapter_slug = ?2",
                    params![user_id, quiz.chapter_slug],
                    |r| r.get(0),
                )
                .unwrap_or(0);
            if existing == 0 {
                let score = quiz.score.clamp(0, quiz.total);
                let missed_json =
                    serde_json::to_string(&quiz.missed_ids).unwrap_or_else(|_| "[]".into());
                conn.execute(
                    "INSERT INTO quiz_attempts (user_id, chapter_slug, score, total, missed_ids_json, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![user_id, quiz.chapter_slug, score, quiz.total, missed_json, now],
                )
                .map_err(|e| e.to_string())?;
            }
        }

        Ok(())
    }

    pub fn get_user_progress(&self, user_id: i64) -> Result<UserProgress, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;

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

        Ok(UserProgress {
            read_chapters,
            completed_exercises,
            quizzes,
        })
    }
}
