use crate::assets::{asset_url, import_map_json};
use crate::auth::current_user;
use crate::content::{
    escape_json_for_script, AnimalEntry, ChapterPage, ClimateZone, CropEntry, DiagnosticCase,
    DiagnosticCategory, FruitEntry, GlossaryEntry, LexiconMatcher, MemoSheet, ModuleView,
    MonthGuide, QuizQuestion, WildPlantEntry,
};
use crate::db::{ChallengeSummary, GardenProfile, User, UserProgress};
use crate::AppState;
use askama::Template;
use axum::extract::{Path, State};
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{Html, IntoResponse, Response};
use axum_extra::extract::CookieJar;
use std::collections::{HashMap, HashSet};

const DEFAULT_OG_PATH: &str = "/static/img/hero-potager.webp";

fn abs_url(origin: &str, path: &str) -> String {
    format!("{origin}{path}")
}

pub struct AssetLinks {
    pub fonts_css: String,
    pub style_css: String,
    pub print_css: String,
    pub app_js: String,
    pub quiz_js: String,
    pub page_crops_js: String,
    pub page_fruits_js: String,
    pub page_animals_js: String,
    pub page_wild_plants_js: String,
    pub page_diagnostic_js: String,
    pub page_sheets_js: String,
    pub page_agenda_js: String,
    pub page_carnet_js: String,
    pub page_challenge_js: String,
    pub page_examen_js: String,
    pub page_ateliers_js: String,
    pub hero_img: String,
    pub import_map_json: &'static str,
}

impl AssetLinks {
    fn current() -> Self {
        Self {
            fonts_css: asset_url("css/fonts.css"),
            style_css: asset_url("css/style.css"),
            print_css: asset_url("css/print.css"),
            app_js: asset_url("js/app.js"),
            quiz_js: asset_url("js/quiz.js"),
            page_crops_js: asset_url("js/page-crops.js"),
            page_fruits_js: asset_url("js/page-fruits.js"),
            page_animals_js: asset_url("js/page-animals.js"),
            page_wild_plants_js: asset_url("js/page-wild-plants.js"),
            page_diagnostic_js: asset_url("js/page-diagnostic.js"),
            page_sheets_js: asset_url("js/page-sheets.js"),
            page_agenda_js: asset_url("js/page-agenda.js"),
            page_carnet_js: asset_url("js/page-carnet.js"),
            page_challenge_js: asset_url("js/page-challenge.js"),
            page_examen_js: asset_url("js/page-examen.js"),
            page_ateliers_js: asset_url("js/page-ateliers.js"),
            hero_img: asset_url("img/hero-potager.webp"),
            import_map_json: import_map_json(),
        }
    }
}

fn render_template<T: Template>(tmpl: T) -> Response {
    render_template_with_status(StatusCode::OK, tmpl)
}

fn render_template_with_status<T: Template>(status: StatusCode, tmpl: T) -> Response {
    match tmpl.render() {
        Ok(html) => (status, Html(html)).into_response(),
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
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    course_subtitle: &'a str,
    modules: &'a [ModuleView],
    published_count: usize,
    total_chapters_count: usize,
    read_pct: usize,
    resume_chapter_slug: &'a str,
    resume_cta_label: String,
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
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    chapter: &'a ChapterPage,
    is_read: bool,
    is_mission_done: bool,
    quiz_best_score: Option<i64>,
    quiz_total: usize,
    completed_exercises_json: String,
    widget_script_urls: Vec<String>,
    chapter_glossary: Vec<&'a GlossaryEntry>,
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
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    rows: Vec<DashboardChapterRow>,
    missed_items: Vec<MissedReviewItem>,
    read_count: usize,
    published_count: usize,
    exercises_done: usize,
    exercises_total: usize,
    missions_done: usize,
    missions_total: usize,
    challenge_best: Option<ChallengeSummary>,
    catalog_json: &'a str,
    revision_bank_json: &'a str,
    user_progress_json: String,
    garden_profile_json: String,
    garden_logs_json: String,
    offline_urls_json: &'a str,
    climates: &'a [ClimateZone],
    crops: &'a [CropEntry],
    crops_json: &'a str,
}

#[derive(Template)]
#[template(path = "auth.html")]
struct AuthTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
}

#[derive(Template)]
#[template(path = "glossary.html")]
struct GlossaryTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    entries: &'a [GlossaryEntry],
}

#[derive(Template)]
#[template(path = "crops.html")]
struct CropsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    crops: &'a [CropEntry],
    climates: &'a [ClimateZone],
    crops_json: &'a str,
    climates_json: &'a str,
}

#[derive(Template)]
#[template(path = "fruits.html")]
struct FruitsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    fruits: &'a [FruitEntry],
    climates: &'a [ClimateZone],
    fruits_json: &'a str,
    climates_json: &'a str,
}

#[derive(Template)]
#[template(path = "animals.html")]
struct AnimalsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    animals: &'a [AnimalEntry],
    animals_json: &'a str,
}

#[derive(Template)]
#[template(path = "wild_plants.html")]
struct WildPlantsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    wild_plants: &'a [WildPlantEntry],
    wild_plants_json: &'a str,
}

#[derive(Template)]
#[template(path = "agenda.html")]
struct AgendaTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    months: &'a [MonthGuide],
    climates: &'a [ClimateZone],
    crops_json: &'a str,
    climates_json: &'a str,
    calendar_json: &'a str,
}

#[derive(Template)]
#[template(path = "diagnostic.html")]
struct DiagnosticTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    categories: &'a [DiagnosticCategory],
    cases: &'a [DiagnosticCase],
    diagnostics_json: &'a str,
}

#[derive(Template)]
#[template(path = "sheets.html")]
struct SheetsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    sheets: &'a [MemoSheet],
    climates: &'a [ClimateZone],
    climates_json: &'a str,
    crops: &'a [CropEntry],
    diagnostics_cases: &'a [DiagnosticCase],
}

#[derive(Template)]
#[template(path = "challenge.html")]
struct ChallengeTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    challenge_best_json: String,
    garden_profile_json: String,
}

#[derive(Template)]
#[template(path = "bases_sciences.html")]
struct BasesSciencesTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    ions_img_url: String,
    ph_img_url: String,
    humus_img_url: String,
    roche_img_url: String,
    molecules_img_url: String,
    capillarite_img_url: String,
    unites_img_url: String,
    electricite_img_url: String,
    thermique_img_url: String,
    calories_img_url: String,
    conservation_img_url: String,
    glossary_count: usize,
}

#[derive(Template)]
#[template(path = "premiers_gestes.html")]
struct PremiersGestesTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    semer_img_url: String,
    plomber_img_url: String,
    eclaircir_img_url: String,
    repiquer_img_url: String,
    boule_img_url: String,
    sarcler_img_url: String,
    butter_img_url: String,
    pincer_img_url: String,
    terreau_img_url: String,
    demarrer_img_url: String,
}

#[derive(Template)]
#[template(path = "examen.html")]
struct ExamTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    revision_bank_json: &'a str,
    user_display_name_json: String,
}

struct AtelierDirItem {
    id: String,
    title: String,
    chapter_slug: String,
    chapter_number: String,
    chapter_title: String,
    module_number: usize,
    module_title: String,
    theme_key: &'static str,
    theme_label: &'static str,
    is_done: bool,
}

#[derive(Template)]
#[template(path = "ateliers.html")]
struct AteliersTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
    items: Vec<AtelierDirItem>,
    done_count: usize,
    done_pct: usize,
    completed_exercises_json: String,
}

#[derive(Template)]
#[template(path = "ressources.html")]
struct RessourcesTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
}

#[derive(Template)]
#[template(path = "not_found.html")]
struct NotFoundTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    canonical_url: String,
    og_image: String,
    json_ld: String,
    assets: AssetLinks,
    active_nav: &'a str,
    user: Option<User>,
}

pub async fn index(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let read_set: HashSet<String> = match user.as_ref() {
        Some(u) => match state.db.get_user_progress_async(u.id).await {
            Ok(p) => p.read_chapters.into_iter().collect(),
            Err(e) => {
                tracing::error!("get_user_progress error on index: {e}");
                HashSet::new()
            }
        },
        None => HashSet::new(),
    };

    let published_count = state.catalog.published_order.len();
    let total_chapters_count: usize = state.catalog.modules.iter().map(|m| m.chapters.len()).sum();
    let read_pct = (read_set.len() * 100)
        .checked_div(published_count)
        .map(|p| p.min(100))
        .unwrap_or(0);
    let first_chapter_slug = state
        .catalog
        .published_order
        .first()
        .map(String::as_str)
        .unwrap_or("le-sol-vivant");

    let (resume_chapter_slug, resume_cta_label) = if read_set.is_empty() {
        (first_chapter_slug, "Commencer le chapitre 1.1".to_string())
    } else if let Some(next_ch) = state
        .catalog
        .published_chapters()
        .into_iter()
        .find(|ch| !read_set.contains(&ch.summary.slug))
    {
        (
            next_ch.summary.slug.as_str(),
            format!("Reprendre : Chapitre {}", next_ch.summary.number),
        )
    } else {
        (
            first_chapter_slug,
            "Relire depuis le chapitre 1.1".to_string(),
        )
    };

    let canonical_url = abs_url(&state.config.site_origin, "/");
    let og_image = abs_url(&state.config.site_origin, DEFAULT_OG_PATH);
    let json_ld = escape_json_for_script(
        &serde_json::json!({
            "@context": "https://schema.org",
            "@type": "Course",
            "name": state.catalog.title,
            "description": state.catalog.subtitle,
            "inLanguage": "fr",
            "isAccessibleForFree": true,
            "url": canonical_url,
            "image": og_image,
            "numberOfCredits": published_count,
            "educationalLevel": "Beginner",
            "provider": {
                "@type": "Organization",
                "name": "L'Atelier du Sol Vivant",
                "url": canonical_url
            }
        })
        .to_string(),
    );

    render_template(IndexTemplate {
        page_title: "L'Atelier du Sol Vivant — Cours complet de maraîchage bio manuel",
        meta_description: "Apprenez le maraîchage biologique à la main depuis zéro : sol vivant, outils traditionnels, semis, planches permanentes, répertoire de légumes, agenda mensuel, simulateurs interactifs et contrôles de connaissances.",
        canonical_url,
        og_image,
        json_ld,
        assets: AssetLinks::current(),
        active_nav: "accueil",
        user,
        course_subtitle: &state.catalog.subtitle,
        modules: &state.catalog.modules,
        published_count,
        total_chapters_count,
        read_pct,
        resume_chapter_slug,
        resume_cta_label,
        read_set,
    })
}

pub async fn chapter(
    State(state): State<AppState>,
    jar: CookieJar,
    Path(slug): Path<String>,
) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let Some(chapter) = state.catalog.chapters_by_slug.get(&slug) else {
        return render_not_found(user, &state.config.site_origin);
    };

    let progress = match user.as_ref() {
        Some(u) => match state.db.get_user_progress_async(u.id).await {
            Ok(p) => p,
            Err(e) => {
                tracing::error!("get_user_progress error on chapter: {e}");
                UserProgress::default()
            }
        },
        None => UserProgress::default(),
    };

    let is_read = progress.read_chapters.iter().any(|s| s == &slug);
    let is_mission_done = progress.completed_missions.iter().any(|s| s == &slug);
    let quiz_best_score = progress.quizzes.get(&slug).map(|q| q.best_score);
    let completed_exercises_json =
        serde_json::to_string(&progress.completed_exercises).unwrap_or_else(|_| "[]".into());

    let mut widget_script_urls = Vec::new();
    for ex in &chapter.summary.exercises {
        let url = asset_url(&format!("js/{}", ex.script));
        if !widget_script_urls.contains(&url) {
            widget_script_urls.push(url);
        }
    }

    let chapter_glossary: Vec<&GlossaryEntry> = state
        .catalog
        .glossary
        .iter()
        .filter(|g| g.chapter_slug == slug)
        .collect();

    let canonical_url = abs_url(&state.config.site_origin, &format!("/cours/{slug}"));
    let og_image = chapter
        .summary
        .cover_image
        .as_deref()
        .map(|img| abs_url(&state.config.site_origin, &format!("/static/img/{img}")))
        .unwrap_or_else(|| abs_url(&state.config.site_origin, DEFAULT_OG_PATH));
    let json_ld = escape_json_for_script(
        &serde_json::json!({
            "@context": "https://schema.org",
            "@type": "LearningResource",
            "name": format!("Chapitre {} — {}", chapter.summary.number, chapter.summary.title),
            "description": chapter.summary.subtitle,
            "inLanguage": "fr",
            "isAccessibleForFree": true,
            "url": canonical_url,
            "image": og_image,
            "timeRequired": format!("PT{}M", chapter.summary.reading_minutes),
            "isPartOf": {
                "@type": "Course",
                "name": state.catalog.title,
                "url": abs_url(&state.config.site_origin, "/")
            }
        })
        .to_string(),
    );

    render_template(ChapterTemplate {
        page_title: format!(
            "{} {} — {}",
            chapter.summary.number, chapter.summary.title, state.catalog.title
        ),
        meta_description: &chapter.summary.subtitle,
        canonical_url,
        og_image,
        json_ld,
        assets: AssetLinks::current(),
        active_nav: "cours",
        user,
        chapter,
        is_read,
        is_mission_done,
        quiz_best_score,
        quiz_total: chapter.summary.quiz_question_count,
        completed_exercises_json,
        widget_script_urls,
        chapter_glossary,
    })
}

pub async fn agenda(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/ce-mois");
    render_template(AgendaTemplate {
        page_title: "Ce mois-ci au potager — L'Atelier du Sol Vivant",
        meta_description: "Que semer, planter, récolter et préparer au potager bio ce mois-ci selon votre zone climatique.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "agenda",
        user,
        months: &state.catalog.calendar_months,
        climates: &state.catalog.climates,
        crops_json: &state.catalog.crops_json,
        climates_json: &state.catalog.climates_json,
        calendar_json: &state.catalog.calendar_json,
    })
}

pub async fn glossary(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/glossaire");
    render_template(GlossaryTemplate {
        page_title: "Glossaire scientifique — L'Atelier du Sol Vivant",
        meta_description: "Définitions claires des termes botaniques, chimiques et agronomiques du maraîchage biologique manuel.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "glossaire",
        user,
        entries: &state.catalog.glossary,
    })
}

pub async fn crops(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/legumes");
    render_template(CropsTemplate {
        page_title: "Répertoire des légumes — L'Atelier du Sol Vivant",
        meta_description: "Quarante-huit fiches culturales illustrées du semis à la conservation, filtrables par mois, famille botanique, difficulté et zone climatique.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "legumes",
        user,
        crops: &state.catalog.crops,
        climates: &state.catalog.climates,
        crops_json: &state.catalog.crops_json,
        climates_json: &state.catalog.climates_json,
    })
}

pub async fn fruits(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/fruits");
    render_template(FruitsTemplate {
        page_title: "Répertoire des fruits & du verger — L'Atelier du Sol Vivant",
        meta_description: "Quarante fiches arboricoles et fruitières illustrées : petits fruits, lianes, arbres à pépins, noyaux, méditerranéens, agrumes et fruits à coque.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "fruits",
        user,
        fruits: &state.catalog.fruits,
        climates: &state.catalog.climates,
        fruits_json: &state.catalog.fruits_json,
        climates_json: &state.catalog.climates_json,
    })
}

pub async fn animals(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/animaux");
    render_template(AnimalsTemplate {
        page_title: "Répertoire des animaux — L'Atelier du Sol Vivant",
        meta_description: "Vingt-quatre fiches naturalistes illustrées : basse-cour, ruminants, traction animale, pollinisateurs et faune sauvage alliée du potager bio.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "animaux",
        user,
        animals: &state.catalog.animals,
        animals_json: &state.catalog.animals_json,
    })
}

pub async fn wild_plants(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/plantes-sauvages");
    render_template(WildPlantsTemplate {
        page_title: "Répertoire des plantes sauvages comestibles & utiles — L'Atelier du Sol Vivant",
        meta_description: "Trente-six fiches botaniques illustrées à l'aquarelle : plantes sauvages comestibles, baumes, vannerie, cordage, feu, lessive, teinture et sosies toxiques à éviter.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "sauvages",
        user,
        wild_plants: &state.catalog.wild_plants,
        wild_plants_json: &state.catalog.wild_plants_json,
    })
}

pub async fn diagnostic(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/diagnostic");
    render_template(DiagnosticTemplate {
        page_title: "SOS Potager : Diagnostic terrain — L'Atelier du Sol Vivant",
        meta_description: "Identifiez rapidement maladies, ravageurs, troubles physiologiques et alliés du potager bio grâce à l'assistant guidé et aux planches illustrées.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "diagnostic",
        user,
        categories: &state.catalog.diagnostics_categories,
        cases: &state.catalog.diagnostics_cases,
        diagnostics_json: &state.catalog.diagnostics_json,
    })
}

pub async fn sheets(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/fiches");
    render_template(SheetsTemplate {
        page_title: "Fiches mémo imprimables — L'Atelier du Sol Vivant",
        meta_description: "Douze antisèches imprimables de maraîchage bio : 7 familles, semis des 48 cultures, paillis, calendrier climatique, diagnostic, bio-indicatrices, VESS, greffage, PNPP, NPK et pH 4,6.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "fiches",
        user,
        sheets: &state.catalog.sheets,
        climates: &state.catalog.climates,
        climates_json: &state.catalog.climates_json,
        crops: &state.catalog.crops,
        diagnostics_cases: &state.catalog.diagnostics_cases,
    })
}

pub async fn dashboard(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let progress: UserProgress = match user.as_ref() {
        Some(u) => match state.db.get_user_progress_async(u.id).await {
            Ok(p) => p,
            Err(e) => {
                tracing::error!("get_user_progress error on dashboard: {e}");
                UserProgress::default()
            }
        },
        None => UserProgress::default(),
    };

    let garden_profile: GardenProfile = match user.as_ref() {
        Some(u) => match state.db.get_garden_profile_async(u.id).await {
            Ok(gp) => gp,
            Err(e) => {
                tracing::error!("get_garden_profile error on dashboard: {e}");
                GardenProfile::default()
            }
        },
        None => GardenProfile::default(),
    };
    let garden_profile_json = escape_json_for_script(
        &serde_json::to_string(&garden_profile).unwrap_or_else(|_| "{}".into()),
    );

    let garden_logs = match user.as_ref() {
        Some(u) => state
            .db
            .list_garden_logs_async(u.id)
            .await
            .unwrap_or_default(),
        None => Vec::new(),
    };
    let garden_logs_json = escape_json_for_script(
        &serde_json::to_string(&garden_logs).unwrap_or_else(|_| "[]".into()),
    );

    let read_set: HashSet<&str> = progress.read_chapters.iter().map(String::as_str).collect();
    let ex_set: HashSet<&str> = progress
        .completed_exercises
        .iter()
        .map(String::as_str)
        .collect();
    let mastered_set: HashSet<&str> = progress
        .mastered_questions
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
                let srs_key = format!("{}::{missed_id}", ch.summary.slug);
                if mastered_set.contains(srs_key.as_str()) {
                    continue;
                }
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

    let catalog_json = state.catalog.dashboard_catalog_json.as_str();
    let user_progress_json =
        escape_json_for_script(&serde_json::to_string(&progress).unwrap_or_else(|_| "{}".into()));
    let mission_set: HashSet<&str> = progress
        .completed_missions
        .iter()
        .map(String::as_str)
        .collect();
    let missions_total = state
        .catalog
        .published_chapters()
        .iter()
        .filter(|ch| ch.summary.mission.is_some())
        .count();
    let missions_done = state
        .catalog
        .published_chapters()
        .iter()
        .filter(|ch| ch.summary.mission.is_some() && mission_set.contains(ch.summary.slug.as_str()))
        .count();
    let challenge_best = progress.challenge_best.clone();
    let canonical_url = abs_url(&state.config.site_origin, "/carnet");

    render_template(DashboardTemplate {
        page_title: "Carnet de bord — L'Atelier du Sol Vivant",
        meta_description: "Suivez vos chapitres lus, configurez votre profil potager, tenez votre journal de terrain, lancez une révision express et exportez vos données.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "carnet",
        user,
        read_count: rows.iter().filter(|r| r.is_read).count(),
        published_count: rows.len(),
        exercises_done,
        exercises_total,
        missions_done,
        missions_total,
        challenge_best,
        rows,
        missed_items,
        catalog_json,
        revision_bank_json: &state.catalog.revision_bank_json,
        user_progress_json,
        garden_profile_json,
        garden_logs_json,
        offline_urls_json: &state.catalog.offline_urls_json,
        climates: &state.catalog.climates,
        crops: &state.catalog.crops,
        crops_json: &state.catalog.crops_json,
    })
}

pub async fn auth_page(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/compte");
    render_template(AuthTemplate {
        page_title: "Compte — L'Atelier du Sol Vivant",
        meta_description:
            "Créez un compte, connectez-vous ou gérez votre profil sur L'Atelier du Sol Vivant.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "compte",
        user,
    })
}

pub async fn challenge(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let challenge_best = match user.as_ref() {
        Some(u) => state
            .db
            .get_user_progress_async(u.id)
            .await
            .ok()
            .and_then(|p| p.challenge_best),
        None => None,
    };
    let garden_profile = match user.as_ref() {
        Some(u) => state
            .db
            .get_garden_profile_async(u.id)
            .await
            .unwrap_or_default(),
        None => GardenProfile::default(),
    };
    let challenge_best_json = escape_json_for_script(
        &serde_json::to_string(&challenge_best).unwrap_or_else(|_| "null".into()),
    );
    let garden_profile_json = escape_json_for_script(
        &serde_json::to_string(&garden_profile).unwrap_or_else(|_| "{}".into()),
    );
    let canonical_url = abs_url(&state.config.site_origin, "/defi");
    render_template(ChallengeTemplate {
        page_title: "Défi « 12 mois au potager » — L'Atelier du Sol Vivant",
        meta_description: "Simulateur agronomique de synthèse sur 12 mois : gérez la santé du sol, la réserve d'eau, la biodiversité et vos récoltes face aux aléas climatiques.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, "/static/img/chronique-quatre-planches.webp"),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "defi",
        user,
        challenge_best_json,
        garden_profile_json,
    })
}

pub async fn bases_sciences(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/bases-sciences");
    let tmpl = BasesSciencesTemplate {
        page_title: "Bases de physique-chimie du jardinier — L'Atelier du Sol Vivant",
        meta_description: "Rappel illustré et accessible sans prérequis : 11 planches dédiées (ions, pH, humus, roche-mère, molécules végétales, capillarité/osmose, conversions, électricité DC/AC, thermique du bâti, calories vivrières et sécurité pH 4,6/Aw).",
        canonical_url,
        og_image: abs_url(
            &state.config.site_origin,
            "/static/img/science-ions-charges.webp",
        ),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "sciences",
        user,
        ions_img_url: asset_url("img/science-ions-charges.webp"),
        ph_img_url: asset_url("img/science-echelle-ph.webp"),
        humus_img_url: asset_url("img/science-humus-compost.webp"),
        roche_img_url: asset_url("img/science-roche-silice.webp"),
        molecules_img_url: asset_url("img/science-molecules-plante.webp"),
        capillarite_img_url: asset_url("img/science-capillarite-osmose.webp"),
        unites_img_url: asset_url("img/schema-unites-jardinier.webp"),
        electricite_img_url: asset_url("img/science-electricite-energie.webp"),
        thermique_img_url: asset_url("img/science-thermique-paroi.webp"),
        calories_img_url: asset_url("img/science-calories-alimentation.webp"),
        conservation_img_url: asset_url("img/science-conservation-ph-aw.webp"),
        glossary_count: state.catalog.glossary.len(),
    };
    match tmpl.render() {
        Ok(html) => {
            let matcher = LexiconMatcher::new(
                &state.catalog.glossary,
                &state.catalog.crops,
                &state.catalog.fruits,
                &state.catalog.animals,
                &state.catalog.wild_plants,
            );
            Html(matcher.annotate_html(&html, None)).into_response()
        }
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

pub async fn premiers_gestes(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/premiers-gestes");
    render_template(PremiersGestesTemplate {
        page_title: "Les 10 gestes fondamentaux & Guide d'achat Jour 1 — L'Atelier du Sol Vivant",
        meta_description: "Guide illustré sans prérequis pour débuter son potager bio : 10 planches dédiées (semer, plomber, éclaircir, repiquer, sol ressuyé, sarcler, butter, pincer, terreau, démarrer petit), pièges de jardinerie et budgets Année 1.",
        canonical_url,
        og_image: abs_url(
            &state.config.site_origin,
            "/static/img/geste-semer-trois-modes.webp",
        ),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "gestes",
        user,
        semer_img_url: asset_url("img/geste-semer-trois-modes.webp"),
        plomber_img_url: asset_url("img/geste-plomber-capillarite.webp"),
        eclaircir_img_url: asset_url("img/geste-eclaircir-ciseaux.webp"),
        repiquer_img_url: asset_url("img/geste-repiquer-profondeur.webp"),
        boule_img_url: asset_url("img/test-boule-sol-ressuye.webp"),
        sarcler_img_url: asset_url("img/geste-sarcler-vs-biner.webp"),
        butter_img_url: asset_url("img/geste-butter-butte.webp"),
        pincer_img_url: asset_url("img/geste-pincer-gourmand.webp"),
        terreau_img_url: asset_url("img/geste-terreau-semis-vs-universel.webp"),
        demarrer_img_url: asset_url("img/geste-demarrer-petit-planches.webp"),
    })
}

pub async fn exam(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let display_name = user
        .as_ref()
        .map(|u| u.display_name.clone())
        .unwrap_or_default();
    let user_display_name_json = escape_json_for_script(
        &serde_json::to_string(&display_name).unwrap_or_else(|_| "\"\"".into()),
    );
    let canonical_url = abs_url(&state.config.site_origin, "/examen");
    render_template(ExamTemplate {
        page_title: "Grand Examen Final « Maître du Sol Vivant » — L'Atelier du Sol Vivant",
        meta_description: "Évaluez votre maîtrise des 32 modules de maraîchage biologique, verger, vivrier, élevage et autonomie sur 32 questions équilibrées et générez votre diplôme imprimable au format A4.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "examen",
        user,
        revision_bank_json: &state.catalog.revision_bank_json,
        user_display_name_json,
    })
}

fn atelier_theme_for_module(module_number: usize) -> (&'static str, &'static str) {
    match module_number {
        1 | 3 | 12 | 20 => ("sol", "Sol, Compost & Chimie"),
        4 | 9 | 15 | 19 => ("semis", "Semis, Plants & Greffage"),
        6 | 10 | 14 | 18 => ("eau", "Eau, Climat & Abris"),
        2 | 5 | 7 | 8 | 13 => ("plan", "Outils, Plan & Santé"),
        16 | 17 | 24 => ("verger", "Verger, Vivrier & Forêt"),
        25 => ("animaux", "Animaux & Élevage"),
        26..=28 | 32 => ("autonomie", "Autonomie & Savoir-Faire"),
        29..=31 => ("habitat", "Habitat, Atelier & Sécurité"),
        _ => ("pro", "Micro-ferme, Foncier & Conserves"),
    }
}

pub async fn ateliers(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let progress = match &user {
        Some(u) => state
            .db
            .get_user_progress_async(u.id)
            .await
            .unwrap_or_default(),
        None => UserProgress::default(),
    };
    let done_set: HashSet<&str> = progress
        .completed_exercises
        .iter()
        .map(String::as_str)
        .collect();

    let mut items = Vec::new();
    for m in &state.catalog.modules {
        let (theme_key, theme_label) = atelier_theme_for_module(m.number);
        for ch in &m.chapters {
            if !ch.published {
                continue;
            }
            for ex in &ch.exercises {
                items.push(AtelierDirItem {
                    id: ex.id.clone(),
                    title: ex.title.clone(),
                    chapter_slug: ch.slug.clone(),
                    chapter_number: ch.number.clone(),
                    chapter_title: ch.title.clone(),
                    module_number: m.number,
                    module_title: m.title.clone(),
                    theme_key,
                    theme_label,
                    is_done: done_set.contains(ex.id.as_str()),
                });
            }
        }
    }

    let done_count = items.iter().filter(|i| i.is_done).count();
    let done_pct = if items.is_empty() {
        0
    } else {
        (done_count * 100) / items.len()
    };
    let completed_exercises_json =
        serde_json::to_string(&progress.completed_exercises).unwrap_or_else(|_| "[]".into());
    let canonical_url = abs_url(&state.config.site_origin, "/ateliers");

    render_template(AteliersTemplate {
        page_title: "Tous les ateliers & calculateurs interactifs — L'Atelier du Sol Vivant",
        meta_description: "Index complet et filtrable des 140 ateliers pratiques, simulateurs et calculateurs agronomiques, arboricoles, d'élevage, d'habitat et d'autonomie du cours.",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "ateliers",
        user,
        items,
        done_count,
        done_pct,
        completed_exercises_json,
    })
}

pub async fn ressources(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    let canonical_url = abs_url(&state.config.site_origin, "/ressources");
    render_template(RessourcesTemplate {
        page_title: "Bibliographie, sources scientifiques & réseaux terrain — L'Atelier du Sol Vivant",
        meta_description: "Ouvrages fondateurs (Coleman, Fortier, Dowding, Leclerc, Soltner), instituts de recherche (INRAE, ITAB, FiBL, GRAB) et réseaux terrain (RENETA, MSV, Atelier Paysan).",
        canonical_url,
        og_image: abs_url(&state.config.site_origin, DEFAULT_OG_PATH),
        json_ld: String::new(),
        assets: AssetLinks::current(),
        active_nav: "ressources",
        user,
    })
}

pub async fn robots_txt(State(state): State<AppState>) -> Response {
    let body = format!(
        "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /compte\nSitemap: {}/sitemap.xml\n",
        state.config.site_origin
    );
    let mut resp = Response::new(axum::body::Body::from(body));
    *resp.status_mut() = StatusCode::OK;
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("text/plain; charset=utf-8"),
    );
    resp.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("public, max-age=86400"),
    );
    resp
}

pub async fn sitemap_xml(State(state): State<AppState>) -> Response {
    let origin = &state.config.site_origin;
    let mut xml = String::from(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
    );
    for (path, priority) in [
        ("/", "1.0"),
        ("/premiers-gestes", "0.9"),
        ("/ateliers", "0.9"),
        ("/ce-mois", "0.9"),
        ("/legumes", "0.9"),
        ("/fruits", "0.9"),
        ("/animaux", "0.9"),
        ("/plantes-sauvages", "0.9"),
        ("/diagnostic", "0.9"),
        ("/bases-sciences", "0.85"),
        ("/glossaire", "0.8"),
        ("/fiches", "0.8"),
        ("/ressources", "0.75"),
        ("/defi", "0.8"),
        ("/examen", "0.85"),
    ] {
        xml.push_str(&format!(
            "  <url><loc>{origin}{path}</loc><priority>{priority}</priority></url>\n"
        ));
    }
    for slug in &state.catalog.published_order {
        xml.push_str(&format!(
            "  <url><loc>{origin}/cours/{slug}</loc><priority>0.9</priority></url>\n"
        ));
    }
    xml.push_str("</urlset>\n");

    let mut resp = Response::new(axum::body::Body::from(xml));
    *resp.status_mut() = StatusCode::OK;
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/xml; charset=utf-8"),
    );
    resp.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("public, max-age=3600"),
    );
    resp
}

pub async fn search_index(State(state): State<AppState>) -> Response {
    let mut resp = Response::new(axum::body::Body::from(
        state.catalog.search_index_json.clone(),
    ));
    *resp.status_mut() = StatusCode::OK;
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/json; charset=utf-8"),
    );
    resp.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("public, max-age=3600"),
    );
    resp
}

pub async fn lexicon_index(State(state): State<AppState>) -> Response {
    let mut resp = Response::new(axum::body::Body::from(
        state.catalog.lexicon_index_json.clone(),
    ));
    *resp.status_mut() = StatusCode::OK;
    resp.headers_mut().insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/json; charset=utf-8"),
    );
    resp.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("public, max-age=3600"),
    );
    resp
}

pub async fn not_found(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    render_not_found(user, &state.config.site_origin)
}

fn render_not_found(user: Option<User>, origin: &str) -> Response {
    render_template_with_status(
        StatusCode::NOT_FOUND,
        NotFoundTemplate {
            page_title: "Page introuvable — L'Atelier du Sol Vivant",
            meta_description: "Cette page n'existe pas sur L'Atelier du Sol Vivant.",
            canonical_url: abs_url(origin, "/"),
            og_image: abs_url(origin, DEFAULT_OG_PATH),
            json_ld: String::new(),
            assets: AssetLinks::current(),
            active_nav: "",
            user,
        },
    )
}
