use crate::auth::current_user;
use crate::content::{ChapterPage, CourseCatalog, ModuleView, QuizQuestion};
use crate::db::{User, UserProgress};
use crate::AppState;
use askama::Template;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{Html, IntoResponse, Response};
use axum_extra::extract::CookieJar;
use std::collections::{HashMap, HashSet};

fn render_template<T: Template>(tmpl: T) -> Response {
    match tmpl.render() {
        Ok(html) => Html(html).into_response(),
        Err(err) => {
            tracing::error!("Erreur de rendu template: {err}");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur interne lors du rendu de la page.",
            )
                .into_response()
        }
    }
}

#[derive(Template)]
#[template(path = "index.html")]
struct IndexTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    active_nav: &'a str,
    user: Option<User>,
    course_subtitle: &'a str,
    modules: &'a [ModuleView],
    published_count: usize,
    total_chapters_count: usize,
    first_chapter_slug: &'a str,
    read_set: HashSet<String>,
}

impl IndexTemplate<'_> {
    fn is_read(&self, slug: &str) -> bool {
        self.read_set.contains(slug)
    }
}

#[derive(Template)]
#[template(path = "chapter.html")]
struct ChapterTemplate<'a> {
    page_title: String,
    meta_description: &'a str,
    active_nav: &'a str,
    user: Option<User>,
    chapter: &'a ChapterPage,
    is_read: bool,
    quiz_best_score: Option<i64>,
    quiz_total: usize,
}

pub struct DashboardChapterRow {
    pub slug: String,
    pub number: String,
    pub module_title: String,
    pub title: String,
    pub is_read: bool,
    pub quiz_best: Option<i64>,
    pub quiz_total: usize,
    pub quiz_perfect: bool,
    pub quiz_attempts: i64,
    pub exercise_count: usize,
    pub exercise_done: usize,
}

pub struct MissedReviewItem {
    pub chapter_slug: String,
    pub chapter_title: String,
    pub question_prompt: String,
    pub explanation: String,
}

#[derive(Template)]
#[template(path = "dashboard.html")]
struct DashboardTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    active_nav: &'a str,
    user: Option<User>,
    rows: Vec<DashboardChapterRow>,
    missed_items: Vec<MissedReviewItem>,
    read_count: usize,
    published_count: usize,
    exercises_done: usize,
    exercises_total: usize,
    catalog_json: String,
}

#[derive(Template)]
#[template(path = "auth.html")]
struct AuthTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    active_nav: &'a str,
    user: Option<User>,
}

pub async fn index(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db);
    let read_set: HashSet<String> = user
        .as_ref()
        .and_then(|u| state.db.get_user_progress(u.id).ok())
        .map(|p| p.read_chapters.into_iter().collect())
        .unwrap_or_default();

    let total_chapters_count: usize = state.catalog.modules.iter().map(|m| m.chapters.len()).sum();
    let first_chapter_slug = state
        .catalog
        .published_order
        .first()
        .map(String::as_str)
        .unwrap_or("le-sol-vivant");

    render_template(IndexTemplate {
        page_title: "L'Atelier du Sol Vivant — Cours complet de maraîchage bio manuel",
        meta_description: "Apprenez le maraîchage biologique à la main depuis zéro : sol vivant, outils traditionnels, semis, planches permanentes, simulateurs interactifs et contrôles de connaissances.",
        active_nav: "accueil",
        user,
        course_subtitle: &state.catalog.subtitle,
        modules: &state.catalog.modules,
        published_count: state.catalog.published_order.len(),
        total_chapters_count,
        first_chapter_slug,
        read_set,
    })
}

pub async fn chapter(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(slug): Path<String>,
) -> Response {
    let Some(chapter) = state.catalog.chapters_by_slug.get(&slug) else {
        return (
            StatusCode::NOT_FOUND,
            Html(
                "<!doctype html><html lang=\"fr\"><head><meta charset=\"utf-8\"><title>Chapitre introuvable</title><link rel=\"stylesheet\" href=\"/static/css/style.css\"></head><body class=\"error-body\"><main class=\"error-box\"><h1>Chapitre introuvable</h1><p>Ce chapitre n'existe pas encore ou a été déplacé.</p><a class=\"btn btn-primary\" href=\"/\">Retour au programme</a></main></body></html>",
            ),
        )
            .into_response();
    };

    let user = current_user(&jar, &state.db);
    let progress = user
        .as_ref()
        .and_then(|u| state.db.get_user_progress(u.id).ok())
        .unwrap_or_default();

    let is_read = progress.read_chapters.iter().any(|s| s == &slug);
    let quiz_best_score = progress.quizzes.get(&slug).map(|q| q.best_score);

    render_template(ChapterTemplate {
        page_title: format!(
            "{} {} — {}",
            chapter.summary.number, chapter.summary.title, state.catalog.title
        ),
        meta_description: &chapter.summary.subtitle,
        active_nav: "cours",
        user,
        chapter,
        is_read,
        quiz_best_score,
        quiz_total: chapter.summary.quiz_question_count,
    })
}

pub async fn dashboard(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db);
    let progress: UserProgress = user
        .as_ref()
        .and_then(|u| state.db.get_user_progress(u.id).ok())
        .unwrap_or_default();

    let read_set: HashSet<&str> = progress.read_chapters.iter().map(String::as_str).collect();
    let ex_set: HashSet<&str> = progress
        .completed_exercises
        .iter()
        .map(String::as_str)
        .collect();

    let mut rows = Vec::new();
    let mut missed_items = Vec::new();
    let mut exercises_total = 0usize;
    let mut exercises_done = 0usize;

    for ch in state.catalog.published_chapters() {
        let ex_count = ch.summary.exercises.len();
        let ex_done = ch
            .summary
            .exercises
            .iter()
            .filter(|e| ex_set.contains(e.id.as_str()))
            .count();
        exercises_total += ex_count;
        exercises_done += ex_done;

        let quiz_info = progress.quizzes.get(&ch.summary.slug);
        if let (Some(q_info), Some(quiz)) = (quiz_info, &ch.quiz) {
            let q_map: HashMap<&str, &QuizQuestion> =
                quiz.questions.iter().map(|q| (q.id(), q)).collect();
            for missed_id in &q_info.last_missed_ids {
                if let Some(q) = q_map.get(missed_id.as_str()) {
                    missed_items.push(MissedReviewItem {
                        chapter_slug: ch.summary.slug.clone(),
                        chapter_title: ch.summary.title.clone(),
                        question_prompt: q.prompt().to_string(),
                        explanation: q.explanation().to_string(),
                    });
                }
            }
        }

        let quiz_best = quiz_info.map(|q| q.best_score);
        let quiz_perfect = quiz_best
            .map(|s| s >= 0 && (s as usize) == ch.summary.quiz_question_count)
            .unwrap_or(false);

        rows.push(DashboardChapterRow {
            slug: ch.summary.slug.clone(),
            number: ch.summary.number.clone(),
            module_title: ch.summary.module_title.clone(),
            title: ch.summary.title.clone(),
            is_read: read_set.contains(ch.summary.slug.as_str()),
            quiz_best,
            quiz_total: ch.summary.quiz_question_count,
            quiz_perfect,
            quiz_attempts: quiz_info.map(|q| q.attempts).unwrap_or(0),
            exercise_count: ex_count,
            exercise_done: ex_done,
        });
    }

    let catalog_json = build_dashboard_catalog_json(&state.catalog);

    render_template(DashboardTemplate {
        page_title: "Carnet de bord — L'Atelier du Sol Vivant",
        meta_description: "Suivez vos chapitres lus, vos résultats aux contrôles de connaissances et révisez vos points à consolider.",
        active_nav: "carnet",
        user,
        read_count: rows.iter().filter(|r| r.is_read).count(),
        published_count: rows.len(),
        exercises_done,
        exercises_total,
        rows,
        missed_items,
        catalog_json,
    })
}

pub async fn auth_page(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db);
    render_template(AuthTemplate {
        page_title: "Compte — L'Atelier du Sol Vivant",
        meta_description: "Créez un compte ou connectez-vous pour synchroniser votre progression au cours de maraîchage bio manuel.",
        active_nav: "compte",
        user,
    })
}

fn build_dashboard_catalog_json(catalog: &CourseCatalog) -> String {
    let chapters: Vec<serde_json::Value> = catalog
        .published_chapters()
        .into_iter()
        .map(|ch| {
            let questions: Vec<serde_json::Value> = ch
                .quiz
                .as_ref()
                .map(|q| {
                    q.questions
                        .iter()
                        .map(|item| {
                            serde_json::json!({
                                "id": item.id(),
                                "prompt": item.prompt(),
                                "explanation": item.explanation(),
                            })
                        })
                        .collect()
                })
                .unwrap_or_default();
            serde_json::json!({
                "slug": ch.summary.slug,
                "number": ch.summary.number,
                "title": ch.summary.title,
                "quiz_total": ch.summary.quiz_question_count,
                "exercises": ch.summary.exercises.iter().map(|e| &e.id).collect::<Vec<_>>(),
                "questions": questions,
            })
        })
        .collect();
    serde_json::to_string(&chapters).unwrap_or_else(|_| "[]".into())
}
