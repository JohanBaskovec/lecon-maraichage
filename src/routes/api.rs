use crate::auth::{
    add_logout_cookies, build_session_cookie, current_user, extract_session_token,
    generate_recovery_code, generate_session_token, hash_password, hash_session_token,
    normalize_recovery_code, validate_password, validate_username, verify_dummy_password,
    verify_password,
};
use crate::db::{CreateUserError, SyncPayload};
use crate::AppState;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::Json;
use axum_extra::extract::CookieJar;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::net::IpAddr;

#[derive(Serialize)]
struct ApiError {
    error: String,
}

fn json_error(status: StatusCode, msg: impl Into<String>) -> Response {
    (status, Json(ApiError { error: msg.into() })).into_response()
}

/// Normalizes client IP for rate limiting (collapses IPv6 addresses to `/64` prefix).
fn normalize_ip_key(raw: &str) -> String {
    match raw.parse::<IpAddr>() {
        Ok(IpAddr::V4(v4)) => v4.to_string(),
        Ok(IpAddr::V6(v6)) => {
            let segs = v6.segments();
            format!(
                "v6:{:x}:{:x}:{:x}:{:x}::/64",
                segs[0], segs[1], segs[2], segs[3]
            )
        }
        Err(_) => raw.to_string(),
    }
}

fn client_rate_key(headers: &HeaderMap) -> String {
    if let Some(ip) = headers
        .get("x-real-ip")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return format!("ip:{}", normalize_ip_key(ip));
    }
    if let Some(xff) = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next_back())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return format!("ip:{}", normalize_ip_key(xff));
    }
    "ip:local".to_string()
}

pub async fn healthz(State(state): State<AppState>) -> Response {
    match state.db.health_check_async().await {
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
    #[serde(default)]
    pub garden_profile: Option<crate::db::GardenProfile>,
    #[serde(default)]
    pub garden_logs: Option<Vec<crate::db::CreateGardenLog>>,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub password: String,
    #[serde(default)]
    pub local_progress: Option<SyncPayload>,
    #[serde(default)]
    pub garden_profile: Option<crate::db::GardenProfile>,
    #[serde(default)]
    pub garden_logs: Option<Vec<crate::db::CreateGardenLog>>,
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

    let raw_recovery_code = generate_recovery_code();
    let recovery_hash = match hash_password(normalize_recovery_code(&raw_recovery_code)).await {
        Ok(h) => h,
        Err(e) => {
            tracing::error!("Argon2 recovery error: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur lors de la génération du code de secours.",
            );
        }
    };

    let user = match state
        .db
        .create_user_async(username, display_name, password_hash, recovery_hash)
        .await
    {
        Ok(u) => u,
        Err(CreateUserError::UsernameTaken) => {
            return json_error(StatusCode::CONFLICT, "Ce nom d'utilisateur est déjà pris.");
        }
        Err(CreateUserError::Db(e)) => {
            tracing::error!("create_user SQLite error: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de créer le compte pour le moment.",
            );
        }
    };

    let mut synced = true;
    if let Some(local) = req.local_progress {
        if let Err(e) = state
            .db
            .merge_local_progress_async(user.id, local, state.catalog.clone())
            .await
        {
            tracing::error!("merge_local_progress error on register: {e}");
            synced = false;
        }
    }
    if let Some(gp) = req.garden_profile {
        if let Err(e) = state.db.merge_garden_profile_async(user.id, gp).await {
            tracing::error!("merge_garden_profile error on register: {e}");
            synced = false;
        }
    }
    if let Some(logs) = req.garden_logs {
        if let Err(e) = state.db.merge_garden_logs_async(user.id, logs).await {
            tracing::error!("merge_garden_logs error on register: {e}");
            synced = false;
        }
    }

    // Revoke any prior session cookie attached to this browser before issuing a new one.
    if let Some(prev_token) = extract_session_token(&jar, state.config.secure_cookie) {
        let prev_hash = hash_session_token(prev_token);
        if let Err(e) = state.db.delete_session_async(prev_hash).await {
            tracing::warn!("Could not clean previous session on register: {e}");
        }
    }

    let raw_token = generate_session_token();
    let token_hash = hash_session_token(&raw_token);
    if let Err(e) = state.db.create_session_async(token_hash, user.id).await {
        tracing::error!("Session insert error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible d'ouvrir la session.",
        );
    }

    let progress = match state.db.get_user_progress_async(user.id).await {
        Ok(p) => p,
        Err(e) => {
            tracing::error!("get_user_progress error on register: {e}");
            Default::default()
        }
    };
    let jar = jar.add(build_session_cookie(raw_token, state.config.secure_cookie));

    (
        StatusCode::CREATED,
        jar,
        Json(serde_json::json!({
            "user": user,
            "progress": progress,
            "synced": synced,
            "recovery_code": raw_recovery_code,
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

    let acct_key = format!("acct:{username}");
    if !state.auth_limiter.check(&acct_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives pour ce compte. Patientez quelques minutes avant de réessayer.",
        );
    }

    let found = match state.db.find_user_for_login_async(username).await {
        Ok(Some(pair)) => pair,
        Ok(None) => {
            verify_dummy_password(req.password).await;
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

    let mut synced = true;
    if let Some(local) = req.local_progress {
        if let Err(e) = state
            .db
            .merge_local_progress_async(user.id, local, state.catalog.clone())
            .await
        {
            tracing::error!("merge_local_progress error on login: {e}");
            synced = false;
        }
    }
    if let Some(gp) = req.garden_profile {
        if let Err(e) = state.db.merge_garden_profile_async(user.id, gp).await {
            tracing::error!("merge_garden_profile error on login: {e}");
            synced = false;
        }
    }
    if let Some(logs) = req.garden_logs {
        if let Err(e) = state.db.merge_garden_logs_async(user.id, logs).await {
            tracing::error!("merge_garden_logs error on login: {e}");
            synced = false;
        }
    }

    if let Some(prev_token) = extract_session_token(&jar, state.config.secure_cookie) {
        let prev_hash = hash_session_token(prev_token);
        if let Err(e) = state.db.delete_session_async(prev_hash).await {
            tracing::warn!("Could not clean previous session on login: {e}");
        }
    }

    let raw_token = generate_session_token();
    let token_hash = hash_session_token(&raw_token);
    if let Err(e) = state.db.create_session_async(token_hash, user.id).await {
        tracing::error!("Session insert error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible d'ouvrir la session.",
        );
    }

    let progress = match state.db.get_user_progress_async(user.id).await {
        Ok(p) => p,
        Err(e) => {
            tracing::error!("get_user_progress error on login: {e}");
            Default::default()
        }
    };
    let jar = jar.add(build_session_cookie(raw_token, state.config.secure_cookie));

    (
        StatusCode::OK,
        jar,
        Json(serde_json::json!({
            "user": user,
            "progress": progress,
            "synced": synced,
        })),
    )
        .into_response()
}

pub async fn logout(State(state): State<AppState>, jar: CookieJar) -> Response {
    if let Some(token) = extract_session_token(&jar, state.config.secure_cookie) {
        let token_hash = hash_session_token(token);
        if let Err(e) = state.db.delete_session_async(token_hash).await {
            tracing::error!("delete_session error on logout: {e}");
        }
    }
    let jar = add_logout_cookies(jar, state.config.secure_cookie);
    (StatusCode::OK, jar, Json(serde_json::json!({ "ok": true }))).into_response()
}

pub async fn me(State(state): State<AppState>, jar: CookieJar) -> Response {
    match current_user(&jar, &state.db, state.config.secure_cookie).await {
        Some(user) => match state.db.get_user_progress_async(user.id).await {
            Ok(progress) => (
                StatusCode::OK,
                Json(serde_json::json!({
                    "authenticated": true,
                    "user": user,
                    "progress": progress,
                })),
            )
                .into_response(),
            Err(e) => {
                tracing::error!("get_user_progress error in /me: {e}");
                json_error(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Impossible de charger votre progression.",
                )
            }
        },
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
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let trimmed = req.display_name.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 48 {
        return json_error(
            StatusCode::BAD_REQUEST,
            "Le nom affiché doit contenir entre 1 et 48 caractères.",
        );
    }
    match state
        .db
        .update_display_name_async(user.id, trimmed.to_string())
        .await
    {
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
    headers: HeaderMap,
    jar: CookieJar,
    Json(req): Json<ChangePasswordRequest>,
) -> Response {
    let ip_key = client_rate_key(&headers);
    if !state.auth_limiter.check(&ip_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.",
        );
    }

    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let acct_key = format!("acct:{}", user.username);
    if !state.auth_limiter.check(&acct_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives pour ce compte. Patientez quelques minutes avant de réessayer.",
        );
    }
    if let Err(e) = validate_password(&req.new_password) {
        return json_error(StatusCode::BAD_REQUEST, e);
    }
    let Some(existing_hash) = state
        .db
        .get_password_hash_async(user.id)
        .await
        .ok()
        .flatten()
    else {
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

    // Atomically update password, revoke all existing sessions, and issue one fresh session token.
    let raw_token = generate_session_token();
    let new_token_hash = hash_session_token(&raw_token);
    if let Err(e) = state
        .db
        .rotate_password_and_sessions_async(user.id, new_hash, new_token_hash)
        .await
    {
        tracing::error!("rotate_password_and_sessions error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible de modifier le mot de passe.",
        );
    }
    let jar = jar.add(build_session_cookie(raw_token, state.config.secure_cookie));
    (StatusCode::OK, jar, Json(serde_json::json!({ "ok": true }))).into_response()
}

#[derive(Deserialize)]
pub struct DeleteAccountRequest {
    pub password: String,
}

pub async fn delete_account(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(req): Json<DeleteAccountRequest>,
) -> Response {
    let ip_key = client_rate_key(&headers);
    if !state.auth_limiter.check(&ip_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.",
        );
    }

    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let acct_key = format!("acct:{}", user.username);
    if !state.auth_limiter.check(&acct_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives pour ce compte. Patientez quelques minutes avant de réessayer.",
        );
    }
    let Some(existing_hash) = state
        .db
        .get_password_hash_async(user.id)
        .await
        .ok()
        .flatten()
    else {
        return json_error(StatusCode::INTERNAL_SERVER_ERROR, "Compte introuvable.");
    };
    if !verify_password(req.password, existing_hash).await {
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Mot de passe incorrect : suppression annulée.",
        );
    }
    if let Err(e) = state.db.delete_user_async(user.id).await {
        tracing::error!("delete_user error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible de supprimer le compte.",
        );
    }
    let jar = add_logout_cookies(jar, state.config.secure_cookie);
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
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if !state.catalog.valid_chapters.contains(&slug) {
        return json_error(StatusCode::NOT_FOUND, "Chapitre introuvable.");
    }
    if let Err(e) = state
        .db
        .set_chapter_read_async(user.id, slug, req.completed)
        .await
    {
        tracing::error!("set_chapter_read error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur d'enregistrement.",
        );
    }
    match state.db.get_user_progress_async(user.id).await {
        Ok(progress) => (
            StatusCode::OK,
            Json(serde_json::json!({ "progress": progress })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_user_progress error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur de lecture de progression.",
            )
        }
    }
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
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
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
    let mut seen_missed: HashSet<String> = HashSet::new();
    let clean_missed: Vec<String> = req
        .missed_ids
        .into_iter()
        .filter(|id| valid_ids.contains(id.as_str()) && seen_missed.insert(id.clone()))
        .collect();
    let clean_score = req.score.clamp(0, expected_total);
    let clean_total = expected_total;

    if let Err(e) = state
        .db
        .record_quiz_attempt_async(
            user.id,
            slug.clone(),
            clean_score,
            clean_total,
            clean_missed.clone(),
        )
        .await
    {
        tracing::error!("record_quiz_attempt error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur d'enregistrement.",
        );
    }

    for mid in &clean_missed {
        let _ = state
            .db
            .record_revision_result_async(user.id, slug.clone(), mid.clone(), false)
            .await;
    }

    match state.db.get_user_progress_async(user.id).await {
        Ok(progress) => (
            StatusCode::OK,
            Json(serde_json::json!({ "progress": progress })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_user_progress error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur de lecture de progression.",
            )
        }
    }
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
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if !state.catalog.valid_exercises.contains(&exercise_id) {
        return json_error(StatusCode::NOT_FOUND, "Exercice introuvable.");
    }
    if let Err(e) = state
        .db
        .record_exercise_completion_async(user.id, exercise_id, req.details)
        .await
    {
        tracing::error!("record_exercise_completion error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur d'enregistrement.",
        );
    }
    match state.db.get_user_progress_async(user.id).await {
        Ok(progress) => (
            StatusCode::OK,
            Json(serde_json::json!({ "progress": progress })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_user_progress error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur de lecture de progression.",
            )
        }
    }
}

pub async fn sync_progress(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<SyncPayload>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if let Err(e) = state
        .db
        .merge_local_progress_async(user.id, payload, state.catalog.clone())
        .await
    {
        tracing::error!("sync_progress error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur de synchronisation.",
        );
    }
    match state.db.get_user_progress_async(user.id).await {
        Ok(progress) => (
            StatusCode::OK,
            Json(serde_json::json!({ "progress": progress, "synced": true })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_user_progress error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur de lecture de progression.",
            )
        }
    }
}

pub async fn get_garden_profile(State(state): State<AppState>, jar: CookieJar) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    match state.db.get_garden_profile_async(user.id).await {
        Ok(profile) => (
            StatusCode::OK,
            Json(serde_json::json!({ "profile": profile })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_garden_profile error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de charger le profil potager.",
            )
        }
    }
}

pub async fn save_garden_profile(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<crate::db::GardenProfilePatch>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    match state.db.patch_garden_profile_async(user.id, req).await {
        Ok(profile) => (
            StatusCode::OK,
            Json(serde_json::json!({ "profile": profile })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("patch_garden_profile error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible d'enregistrer le profil potager.",
            )
        }
    }
}

pub async fn get_progress(State(state): State<AppState>, jar: CookieJar) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    match state.db.get_user_progress_async(user.id).await {
        Ok(progress) => (
            StatusCode::OK,
            Json(serde_json::json!({ "progress": progress })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_progress error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de charger la progression.",
            )
        }
    }
}

#[derive(Deserialize)]
pub struct QuizSubmitRequest {
    pub answers: std::collections::HashMap<String, serde_json::Value>,
}

/// Authoritative server-side quiz grading endpoint: validates every answer against the embedded TOML quiz
/// and records the resulting attempt for authenticated users (also works anonymously for grading).
pub async fn grade_quiz_submission(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(slug): Path<String>,
    Json(req): Json<QuizSubmitRequest>,
) -> Response {
    let Some(chapter) = state.catalog.chapters_by_slug.get(&slug) else {
        return json_error(StatusCode::NOT_FOUND, "Chapitre introuvable.");
    };
    let Some(quiz) = &chapter.quiz else {
        return json_error(StatusCode::NOT_FOUND, "Aucun contrôle pour ce chapitre.");
    };

    let total = quiz.questions.len() as i64;
    if total <= 0 {
        return json_error(StatusCode::BAD_REQUEST, "Contrôle vide.");
    }

    let mut score: i64 = 0;
    let mut missed_ids: Vec<String> = Vec::new();
    let mut results = serde_json::Map::new();

    for q in &quiz.questions {
        let ok = req
            .answers
            .get(q.id())
            .map(|ans| q.grade(ans))
            .unwrap_or(false);
        if ok {
            score += 1;
        } else {
            missed_ids.push(q.id().to_string());
        }
        results.insert(
            q.id().to_string(),
            serde_json::json!({
                "ok": ok,
                "explanation": q.explanation(),
            }),
        );
    }

    let progress =
        if let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await {
            if let Err(e) = state
                .db
                .record_quiz_attempt_async(user.id, slug.clone(), score, total, missed_ids.clone())
                .await
            {
                tracing::error!("record_quiz_attempt error on grade_quiz_submission: {e}");
                return json_error(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Erreur d'enregistrement du contrôle.",
                );
            }
            // Reset SRS status to 'review' for newly missed questions so they reappear in review list.
            for mid in &missed_ids {
                let _ = state
                    .db
                    .record_revision_result_async(user.id, slug.clone(), mid.clone(), false)
                    .await;
            }
            state.db.get_user_progress_async(user.id).await.ok()
        } else {
            None
        };

    (
        StatusCode::OK,
        Json(serde_json::json!({
            "score": score,
            "total": total,
            "missed_ids": missed_ids,
            "results": results,
            "progress": progress,
        })),
    )
        .into_response()
}

#[derive(Deserialize)]
pub struct RevisionAnswerRequest {
    pub chapter_slug: String,
    pub question_id: String,
    pub correct: bool,
}

pub async fn record_revision_answer(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<RevisionAnswerRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let Some(chapter) = state.catalog.chapters_by_slug.get(&req.chapter_slug) else {
        return json_error(StatusCode::NOT_FOUND, "Chapitre introuvable.");
    };
    let valid_q = chapter
        .quiz
        .as_ref()
        .is_some_and(|q| q.questions.iter().any(|item| item.id() == req.question_id));
    if !valid_q {
        return json_error(StatusCode::NOT_FOUND, "Question introuvable.");
    }

    match state
        .db
        .record_revision_result_async(user.id, req.chapter_slug, req.question_id, req.correct)
        .await
    {
        Ok(item) => {
            let progress = state.db.get_user_progress_async(user.id).await.ok();
            (
                StatusCode::OK,
                Json(serde_json::json!({ "item": item, "progress": progress })),
            )
                .into_response()
        }
        Err(e) => {
            tracing::error!("record_revision_result error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible d'enregistrer la révision.",
            )
        }
    }
}

pub async fn list_garden_logs(State(state): State<AppState>, jar: CookieJar) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    match state.db.list_garden_logs_async(user.id).await {
        Ok(logs) => (StatusCode::OK, Json(serde_json::json!({ "logs": logs }))).into_response(),
        Err(e) => {
            tracing::error!("list_garden_logs error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de charger le journal de terrain.",
            )
        }
    }
}

pub async fn create_garden_log(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<crate::db::CreateGardenLog>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if req.note.trim().is_empty() && req.crop_slug.trim().is_empty() {
        return json_error(
            StatusCode::BAD_REQUEST,
            "Indiquez au moins un légume ou une note d'observation.",
        );
    }
    match state.db.create_garden_log_async(user.id, req).await {
        Ok(log) => (StatusCode::CREATED, Json(serde_json::json!({ "log": log }))).into_response(),
        Err(e) => {
            tracing::error!("create_garden_log error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible d'enregistrer l'entrée du journal.",
            )
        }
    }
}

pub async fn delete_garden_log(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(log_id): Path<i64>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    match state.db.delete_garden_log_async(user.id, log_id).await {
        Ok(deleted) => (
            StatusCode::OK,
            Json(serde_json::json!({ "deleted": deleted })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("delete_garden_log error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de supprimer l'entrée.",
            )
        }
    }
}

#[derive(Deserialize)]
pub struct RecoverAccountRequest {
    pub username: String,
    pub recovery_code: String,
    pub new_password: String,
}

pub async fn recover_account(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(req): Json<RecoverAccountRequest>,
) -> Response {
    let ip_key = client_rate_key(&headers);
    if !state.auth_limiter.check(&ip_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.",
        );
    }

    let username = req.username.trim().to_ascii_lowercase();
    let norm_code = normalize_recovery_code(&req.recovery_code);
    if username.is_empty() || norm_code.len() < 12 {
        return json_error(
            StatusCode::BAD_REQUEST,
            "Indiquez votre nom d'utilisateur et votre code de secours complet.",
        );
    }
    if let Err(e) = validate_password(&req.new_password) {
        return json_error(StatusCode::BAD_REQUEST, e);
    }

    let acct_key = format!("acct:{username}");
    if !state.auth_limiter.check(&acct_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives pour ce compte. Patientez quelques minutes avant de réessayer.",
        );
    }

    let found = match state.db.find_user_for_recovery_async(username).await {
        Ok(Some(pair)) => pair,
        Ok(None) => {
            verify_dummy_password(norm_code).await;
            return json_error(
                StatusCode::UNAUTHORIZED,
                "Nom d'utilisateur ou code de secours invalide.",
            );
        }
        Err(e) => {
            tracing::error!("recover_account lookup error: {e}");
            return json_error(StatusCode::INTERNAL_SERVER_ERROR, "Erreur interne.");
        }
    };

    let (user, stored_recovery_hash) = found;
    if stored_recovery_hash.is_empty() {
        verify_dummy_password(norm_code).await;
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Nom d'utilisateur ou code de secours invalide.",
        );
    }
    if !verify_password(norm_code, stored_recovery_hash).await {
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Nom d'utilisateur ou code de secours invalide.",
        );
    }

    let new_password_hash = match hash_password(req.new_password).await {
        Ok(h) => h,
        Err(e) => {
            tracing::error!("Argon2 error on recover_account: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de sécuriser le nouveau mot de passe.",
            );
        }
    };
    let next_recovery_code = generate_recovery_code();
    let next_recovery_hash = match hash_password(normalize_recovery_code(&next_recovery_code)).await
    {
        Ok(h) => h,
        Err(e) => {
            tracing::error!("Argon2 recovery rotation error: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de renouveler le code de secours.",
            );
        }
    };

    let raw_token = generate_session_token();
    let token_hash = hash_session_token(&raw_token);
    if let Err(e) = state
        .db
        .reset_password_with_recovery_async(
            user.id,
            new_password_hash,
            next_recovery_hash,
            token_hash,
        )
        .await
    {
        tracing::error!("reset_password_with_recovery error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible de réinitialiser le mot de passe.",
        );
    }

    let jar = jar.add(build_session_cookie(raw_token, state.config.secure_cookie));
    (
        StatusCode::OK,
        jar,
        Json(serde_json::json!({
            "user": user,
            "recovery_code": next_recovery_code,
        })),
    )
        .into_response()
}

#[derive(Deserialize)]
pub struct RegenerateRecoveryRequest {
    pub current_password: String,
}

pub async fn regenerate_recovery_code(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(req): Json<RegenerateRecoveryRequest>,
) -> Response {
    let ip_key = client_rate_key(&headers);
    if !state.auth_limiter.check(&ip_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives récentes. Patientez quelques minutes avant de réessayer.",
        );
    }
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    let acct_key = format!("acct:{}", user.username);
    if !state.auth_limiter.check(&acct_key) {
        return json_error(
            StatusCode::TOO_MANY_REQUESTS,
            "Trop de tentatives pour ce compte. Patientez quelques minutes avant de réessayer.",
        );
    }
    let Some(existing_hash) = state
        .db
        .get_password_hash_async(user.id)
        .await
        .ok()
        .flatten()
    else {
        return json_error(StatusCode::INTERNAL_SERVER_ERROR, "Compte introuvable.");
    };
    if !verify_password(req.current_password, existing_hash).await {
        return json_error(
            StatusCode::UNAUTHORIZED,
            "Le mot de passe actuel est incorrect.",
        );
    }

    let next_code = generate_recovery_code();
    let next_hash = match hash_password(normalize_recovery_code(&next_code)).await {
        Ok(h) => h,
        Err(e) => {
            tracing::error!("Argon2 recovery regen error: {e}");
            return json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible de générer un nouveau code de secours.",
            );
        }
    };
    if let Err(e) = state
        .db
        .update_recovery_code_hash_async(user.id, next_hash)
        .await
    {
        tracing::error!("update_recovery_code_hash error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible d'enregistrer le code de secours.",
        );
    }
    (
        StatusCode::OK,
        Json(serde_json::json!({ "recovery_code": next_code })),
    )
        .into_response()
}

#[derive(Deserialize)]
pub struct MissionCompleteRequest {
    pub completed: bool,
}

pub async fn set_mission_completed(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(slug): Path<String>,
    Json(req): Json<MissionCompleteRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    if !state.catalog.valid_chapters.contains(&slug) {
        return json_error(StatusCode::NOT_FOUND, "Chapitre introuvable.");
    }
    if let Err(e) = state
        .db
        .set_mission_completed_async(user.id, slug, req.completed)
        .await
    {
        tracing::error!("set_mission_completed error: {e}");
        return json_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Impossible d'enregistrer la mission.",
        );
    }
    match state.db.get_user_progress_async(user.id).await {
        Ok(progress) => (
            StatusCode::OK,
            Json(serde_json::json!({ "progress": progress })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("get_user_progress error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur de lecture de progression.",
            )
        }
    }
}

#[derive(Deserialize)]
pub struct ChallengeScoreRequest {
    pub score: i64,
    pub harvest_kg: f64,
    pub soil_health: i64,
}

pub async fn record_challenge_run(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(req): Json<ChallengeScoreRequest>,
) -> Response {
    let Some(user) = current_user(&jar, &state.db, state.config.secure_cookie).await else {
        return json_error(StatusCode::UNAUTHORIZED, "Connexion requise.");
    };
    match state
        .db
        .record_challenge_run_async(user.id, req.score, req.harvest_kg, req.soil_health)
        .await
    {
        Ok(summary) => (
            StatusCode::OK,
            Json(serde_json::json!({ "challenge": summary })),
        )
            .into_response(),
        Err(e) => {
            tracing::error!("record_challenge_run error: {e}");
            json_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Impossible d'enregistrer votre score du défi.",
            )
        }
    }
}
