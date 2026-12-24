use crate::auth::{
    build_logout_cookie, build_session_cookie, current_user, generate_session_token, hash_password,
    hash_session_token, validate_password, validate_username, verify_password, SESSION_COOKIE_NAME,
};
use crate::db::SyncPayload;
use crate::AppState;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::Json;
use axum_extra::extract::CookieJar;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[derive(Serialize)]
struct ApiError {
    error: String,
}

fn json_error(status: StatusCode, msg: impl Into<String>) -> Response {
    (status, Json(ApiError { error: msg.into() })).into_response()
}

fn client_rate_key(headers: &HeaderMap) -> String {
    if let Some(ip) = headers
        .get("x-real-ip")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return ip.to_string();
    }
    if let Some(xff) = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return xff.to_string();
    }
    "local".to_string()
}

pub async fn healthz(State(state): State<AppState>) -> Response {
    match state.db.health_check() {
        Ok(()) => (StatusCode::OK, Json(serde_json::json!({ "status": "ok" }))).into_response(),
        Err(e) => {
            tracing::error!("Healthcheck SQLite en échec: {e}");
            json_error(StatusCode::SERVICE_UNAVAILABLE, "Base indisponible")
        }
    }
}

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub username: String,
    #[serde(default)]
    pub display_name: String,
    pub password: String,
    #[serde(default)]
    pub local_progress: Option<SyncPayload>,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
    #[serde(default)]
    pub local_progress: Option<SyncPayload>,
}

pub async fn register(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(req): Json<RegisterRequest>,
) -> Response {
    let ip_key = client_rate_key(&headers);
    if !state.auth_limiter.check(&ip_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.",
        );
    }

    let username = match validate_username(&req.username) {
        Ok(u) => u,
        Err(e) => return json_error(StatusCode::BAD_REQUEST, e),
    };
    if let Err(e) = validate_password(&req.password) {
        return json_error(StatusCode::BAD_REQUEST, e);
    }

    let display_name = {
        let trimmed = req.display_name.trim();
        if trimmed.is_empty() {
            username.clone()
        } else if trimmed.chars().count() > 48 {
            return json_error(
                StatusCode::BAD_REQUEST,
                "Le prénom / nom affiché ne peut pas dépasser 48 caractères.",
            );
        } else {
            trimmed.to_string()
        }
    };

    let password_hash = match hash_password(req.password).await {
        Ok(h) => h,
        Err(e) => {
            tracing::error!("Argon2 error: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur lors de la sécurisation du mot de passe.",
            );
        }
    };

    let user = match state
        .db
        .create_user(&username, &display_name, &password_hash)
    {
        Ok(u) => u,
        Err(msg) => return json_error(StatusCode::CONFLICT, msg),
    };

    if let Some(local) = &req.local_progress {
        let _ = state.db.merge_local_progress(
            user.id,
            local,
            &state.catalog.valid_chapters,
            &state.catalog.valid_exercises,
        );
    }

    let raw_token = generate_session_token();
    let token_hash = hash_session_token(&raw_token);
    if let Err(e) = state.db.create_session(&token_hash, user.id) {
        tracing::error!("Session insert error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible d'ouvrir la session.",
        );
    }

    let progress = state.db.get_user_progress(user.id).unwrap_or_default();
    let jar = jar.add(build_session_cookie(raw_token, state.config.secure_cookie));

    (
        StatusCode::CREATED,
        jar,
        Json(serde_json::json!({
            "user": user,
            "progress": progress,
        })),
    )
        .into_response()
}

pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(req): Json<LoginRequest>,
) -> Response {
    let ip_key = client_rate_key(&headers);
    if !state.auth_limiter.check(&ip_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.",
        );
    }

    let username = req.username.trim().to_ascii_lowercase();
    if username.is_empty() || req.password.is_empty() {
        return json_error(
            StatusCode::BAD_REQUEST,
            "Indiquez votre nom d'utilisateur et votre mot de passe.",
        );
    }

    let found = match state.db.find_user_for_login(&username) {
        Ok(Some(pair)) => pair,
        Ok(None) => {
            return json_error(
                StatusCode::UNAUTHORIZED,
                "Nom d'utilisateur ou mot de passe incorrect.",
            );
        }
        Err(e) => {
            tracing::error!("Login query error: {e}");
            return json_error(StatusCode::INTERNAL_SERVER_ERROR, "Erreur interne.");
        }
    };

    let (user, password_hash) = found;
    if !verify_password(req.password, password_hash).await {
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Nom d'utilisateur ou mot de passe incorrect.",
        );
    }

    if let Some(local) = &req.local_progress {
        let _ = state.db.merge_local_progress(
            user.id,
            local,
            &state.catalog.valid_chapters,
            &state.catalog.valid_exercises,
        );
    }

    let raw_token = generate_session_token();
    let token_hash = hash_session_token(&raw_token);
    if let Err(e) = state.db.create_session(&token_hash, user.id) {
        tracing::error!("Session insert error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible d'ouvrir la session.",
        );
    }

    let progress = state.db.get_user_progress(user.id).unwrap_or_default();
    let jar = jar.add(build_session_cookie(raw_token, state.config.secure_cookie));

    (
        StatusCode::OK,
        jar,
        Json(serde_json::json!({
            "user": user,
            "progress": progress,
        })),
    )
        .into_response()
}

pub async fn logout(State(state): State<AppState>, jar: CookieJar) -> Response {
    if let Some(cookie) = jar.get(SESSION_COOKIE_NAME) {
        let token_hash = hash_session_token(cookie.value());
        let _ = state.db.delete_session(&token_hash);
    }
    let jar = jar.add(build_logout_cookie(state.config.secure_cookie));
    (StatusCode::OK, jar, Json(serde_json::json!({ "ok": true }))).into_response()
}

pub async fn me(State(state): State<AppState>, jar: CookieJar) -> Response {
    match current_user(&jar, &state.db) {
        Some(user) => {
            let progress = state.db.get_user_progress(user.id).unwrap_or_default();
            (
                StatusCode::OK,
                Json(serde_json::json!({
                    "authenticated": true,
                    "user": user,
                    "progress": progress,
                })),
            )
                .into_response()
        }
        None => (
            StatusCode::OK,
            Json(serde_json::json!({
                "authenticated": false,
                "user": null,
                "progress": null,
            })),
        )
            .into_response(),
    }
}

#[derive(Deserialize)]
pub struct UpdateProfileRequest {
    pub display_name: String,
}

pub async fn update_profile(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<UpdateProfileRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let trimmed = req.display_name.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 48 {
        return json_error(
            StatusCode::BAD_REQUEST,
            "Le nom affiché doit contenir entre 1 et 48 caractères.",
        );
    }
    match state.db.update_display_name(user.id, trimmed) {
        Ok(updated) => {
            (StatusCode::OK, Json(serde_json::json!({ "user": updated }))).into_response()
        }
        Err(e) => {
            tracing::error!("update_display_name error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de mettre à jour le profil.",
            )
        }
    }
}

#[derive(Deserialize)]
pub struct ChangePasswordRequest {
    pub current_password: String,
    pub new_password: String,
}

pub async fn change_password(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<ChangePasswordRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if let Err(e) = validate_password(&req.new_password) {
        return json_error(StatusCode::BAD_REQUEST, e);
    }
    let Some(existing_hash) = state.db.get_password_hash(user.id).ok().flatten() else {
        return json_error(StatusCode::INTERNAL_SERVER_ERROR, "Compte introuvable.");
    };
    if !verify_password(req.current_password, existing_hash).await {
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Le mot de passe actuel est incorrect.",
        );
    }
    let new_hash = match hash_password(req.new_password).await {
        Ok(h) => h,
        Err(e) => {
            tracing::error!("Argon2 error: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur lors de la sécurisation du nouveau mot de passe.",
            );
        }
    };
    if let Err(e) = state.db.update_password_hash(user.id, &new_hash) {
        tracing::error!("update_password_hash error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible de modifier le mot de passe.",
        );
    }
    (StatusCode::OK, Json(serde_json::json!({ "ok": true }))).into_response()
}

#[derive(Deserialize)]
pub struct DeleteAccountRequest {
    pub password: String,
}

pub async fn delete_account(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<DeleteAccountRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let Some(existing_hash) = state.db.get_password_hash(user.id).ok().flatten() else {
        return json_error(StatusCode::INTERNAL_SERVER_ERROR, "Compte introuvable.");
    };
    if !verify_password(req.password, existing_hash).await {
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Mot de passe incorrect : suppression annulée.",
        );
    }
    if let Err(e) = state.db.delete_user(user.id) {
        tracing::error!("delete_user error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible de supprimer le compte.",
        );
    }
    let jar = jar.add(build_logout_cookie(state.config.secure_cookie));
    (StatusCode::OK, jar, Json(serde_json::json!({ "ok": true }))).into_response()
}

#[derive(Deserialize)]
pub struct ChapterReadRequest {
    pub completed: bool,
}

pub async fn set_chapter_read(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(slug): Path<String>,
    Json(req): Json<ChapterReadRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if !state.catalog.valid_chapters.contains(&slug) {
        return json_error(StatusCode::NOT_FOUND, "Chapitre introuvable.");
    }
    if let Err(e) = state.db.set_chapter_read(user.id, &slug, req.completed) {
        tracing::error!("set_chapter_read error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur d'enregistrement.",
        );
    }
    let progress = state.db.get_user_progress(user.id).unwrap_or_default();
    (
        StatusCode::OK,
        Json(serde_json::json!({ "progress": progress })),
    )
        .into_response()
}

#[derive(Deserialize)]
pub struct QuizAttemptRequest {
    pub score: i64,
    pub total: i64,
    #[serde(default)]
    pub missed_ids: Vec<String>,
}

pub async fn submit_quiz_attempt(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(slug): Path<String>,
    Json(req): Json<QuizAttemptRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let Some(chapter) = state.catalog.chapters_by_slug.get(&slug) else {
        return json_error(StatusCode::NOT_FOUND, "Chapitre introuvable.");
    };
    let Some(quiz) = &chapter.quiz else {
        return json_error(StatusCode::NOT_FOUND, "Aucun contrôle pour ce chapitre.");
    };

    let expected_total = quiz.questions.len() as i64;
    if expected_total <= 0 {
        return json_error(StatusCode::BAD_REQUEST, "Contrôle vide.");
    }

    let valid_ids: HashSet<&str> = quiz.questions.iter().map(|q| q.id()).collect();
    let clean_missed: Vec<String> = req
        .missed_ids
        .into_iter()
        .filter(|id| valid_ids.contains(id.as_str()))
        .collect();
    let clean_score = req.score.clamp(0, expected_total);
    let clean_total = if req.total == expected_total {
        req.total
    } else {
        expected_total
    };

    if let Err(e) =
        state
            .db
            .record_quiz_attempt(user.id, &slug, clean_score, clean_total, &clean_missed)
    {
        tracing::error!("record_quiz_attempt error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur d'enregistrement.",
        );
    }

    let progress = state.db.get_user_progress(user.id).unwrap_or_default();
    (
        StatusCode::OK,
        Json(serde_json::json!({ "progress": progress })),
    )
        .into_response()
}

#[derive(Deserialize)]
pub struct ExerciseCompleteRequest {
    #[serde(default)]
    pub details: serde_json::Value,
}

pub async fn complete_exercise(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(exercise_id): Path<String>,
    Json(req): Json<ExerciseCompleteRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if !state.catalog.valid_exercises.contains(&exercise_id) {
        return json_error(StatusCode::NOT_FOUND, "Exercice introuvable.");
    }
    if let Err(e) = state
        .db
        .record_exercise_completion(user.id, &exercise_id, &req.details)
    {
        tracing::error!("record_exercise_completion error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur d'enregistrement.",
        );
    }
    let progress = state.db.get_user_progress(user.id).unwrap_or_default();
    (
        StatusCode::OK,
        Json(serde_json::json!({ "progress": progress })),
    )
        .into_response()
}

pub async fn sync_progress(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<SyncPayload>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db) else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if let Err(e) = state.db.merge_local_progress(
        user.id,
        &payload,
        &state.catalog.valid_chapters,
        &state.catalog.valid_exercises,
    ) {
        tracing::error!("sync_progress error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur de synchronisation.",
        );
    }
    let progress = state.db.get_user_progress(user.id).unwrap_or_default();
    (
        StatusCode::OK,
        Json(serde_json::json!({ "progress": progress })),
    )
        .into_response()
}
