use crate::auth::current_user;
use crate::content::{ChapterPage, ModuleView, QuizQuestion};
use crate::db::{User, UserProgress};
use crate::AppState;
use askama::Template;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::{Html, IntoResponse, Response};
use axum_extra::extract::CookieJar;
use std::collections::{HashMap, HashSet};

const DEFAULT_OG_PATH: &str = "/static/img/hero-potager.webp";

fn abs_og_image(origin: &str, path: &str) -> String {
    format!("{origin}{path}")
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

fn widget_script_for_exercise(exercise_id: &str) -> Option<&'static str> {
    match exercise_id {
        "test-bocal" => Some("widget-bocal.js"),
        "croissance-plante" => Some("widget-plante.js"),
        "boussole-terrain" => Some("widget-boussole.js"),
        "outils-gestes" => Some("widget-outils.js"),
        "atelier-entretien" => Some("widget-entretien.js"),
        "atelier-compost" => Some("widget-compost.js"),
        "simulateur-faux-semis" => Some("widget-faux-semis.js"),
        "sachet-graines" => Some("widget-sachet.js"),
        "atelier-godets" => Some("widget-godets.js"),
        "simulateur-rotation" => Some("widget-rotation.js"),
        "simulateur-arrosage" => Some("widget-arrosage.js"),
        "atelier-taille" => Some("widget-taille.js"),
        "ami-ou-ravageur" => Some("widget-auxiliaires.js"),
        "atelier-maladies" => Some("widget-maladies.js"),
        "planificateur-saison" => Some("widget-saison.js"),
        "simulateur-abris" => Some("widget-abris.js"),
        _ => None,
    }
}

#[derive(Template)]
#[template(path = "index.html")]
struct IndexTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: String,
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
    og_image: String,
    active_nav: &'a str,
    user: Option<User>,
    chapter: &'a ChapterPage,
    is_read: bool,
    quiz_best_score: Option<i64>,
    quiz_total: usize,
    completed_exercises_json: String,
    widget_scripts: Vec<&'static str>,
    chapter_glossary: Vec<&'static GlossaryEntry>,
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
    og_image: String,
    active_nav: &'a str,
    user: Option<User>,
    rows: Vec<DashboardChapterRow>,
    missed_items: Vec<MissedReviewItem>,
    read_count: usize,
    published_count: usize,
    exercises_done: usize,
    exercises_total: usize,
    catalog_json: &'a str,
}

#[derive(Template)]
#[template(path = "auth.html")]
struct AuthTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: String,
    active_nav: &'a str,
    user: Option<User>,
}

pub struct GlossaryEntry {
    pub slug: &'static str,
    pub term: &'static str,
    pub category_key: &'static str,
    pub category_label: &'static str,
    pub definition: &'static str,
    pub chapter_number: &'static str,
    pub chapter_slug: &'static str,
}

pub fn glossary_entries() -> &'static [GlossaryEntry] {
    GLOSSARY_ENTRIES
}

#[derive(Template)]
#[template(path = "glossary.html")]
struct GlossaryTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: String,
    active_nav: &'a str,
    user: Option<User>,
    entries: &'static [GlossaryEntry],
}

#[derive(Template)]
#[template(path = "sheets.html")]
struct SheetsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: String,
    active_nav: &'a str,
    user: Option<User>,
}

#[derive(Template)]
#[template(path = "not_found.html")]
struct NotFoundTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: String,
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

    render_template(IndexTemplate {
        page_title: "L'Atelier du Sol Vivant — Cours complet de maraîchage bio manuel",
        meta_description: "Apprenez le maraîchage biologique à la main depuis zéro : sol vivant, outils traditionnels, semis, planches permanentes, simulateurs interactifs et contrôles de connaissances.",
        og_image: abs_og_image(&state.config.site_origin, DEFAULT_OG_PATH),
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
    let quiz_best_score = progress.quizzes.get(&slug).map(|q| q.best_score);
    let completed_exercises_json =
        serde_json::to_string(&progress.completed_exercises).unwrap_or_else(|_| "[]".into());

    let mut widget_scripts = Vec::new();
    for ex in &chapter.summary.exercises {
        if let Some(script) = widget_script_for_exercise(&ex.id) {
            if !widget_scripts.contains(&script) {
                widget_scripts.push(script);
            }
        }
    }

    let chapter_glossary: Vec<&'static GlossaryEntry> = GLOSSARY_ENTRIES
        .iter()
        .filter(|g| g.chapter_slug == slug)
        .collect();

    let og_image = chapter
        .summary
        .cover_image
        .as_deref()
        .map(|img| abs_og_image(&state.config.site_origin, &format!("/static/img/{img}")))
        .unwrap_or_else(|| abs_og_image(&state.config.site_origin, DEFAULT_OG_PATH));

    render_template(ChapterTemplate {
        page_title: format!(
            "{} {} — {}",
            chapter.summary.number, chapter.summary.title, state.catalog.title
        ),
        meta_description: &chapter.summary.subtitle,
        og_image,
        active_nav: "cours",
        user,
        chapter,
        is_read,
        quiz_best_score,
        quiz_total: chapter.summary.quiz_question_count,
        completed_exercises_json,
        widget_scripts,
        chapter_glossary,
    })
}

pub async fn glossary(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    render_template(GlossaryTemplate {
        page_title: "Glossaire scientifique — L'Atelier du Sol Vivant",
        meta_description: "Définitions claires des termes botaniques, chimiques et agronomiques du maraîchage biologique manuel.",
        og_image: abs_og_image(&state.config.site_origin, DEFAULT_OG_PATH),
        active_nav: "glossaire",
        user,
        entries: GLOSSARY_ENTRIES,
    })
}

pub async fn sheets(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    render_template(SheetsTemplate {
        page_title: "Fiches mémo imprimables — L'Atelier du Sol Vivant",
        meta_description: "Six antisèches imprimables de maraîchage bio : 7 familles, semis, paillis, calendrier, diagnostic maladies/auxiliaires, repiquage et conservation.",
        og_image: abs_og_image(&state.config.site_origin, DEFAULT_OG_PATH),
        active_nav: "fiches",
        user,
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

    let catalog_json = if user.is_none() {
        state.catalog.dashboard_catalog_json.as_str()
    } else {
        "[]"
    };

    render_template(DashboardTemplate {
        page_title: "Carnet de bord — L'Atelier du Sol Vivant",
        meta_description: "Suivez vos chapitres lus, vos résultats aux contrôles de connaissances et révisez vos points à consolider.",
        og_image: abs_og_image(&state.config.site_origin, DEFAULT_OG_PATH),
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
    let user = current_user(&jar, &state.db, state.config.secure_cookie).await;
    render_template(AuthTemplate {
        page_title: "Compte — L'Atelier du Sol Vivant",
        meta_description:
            "Créez un compte, connectez-vous ou gérez votre profil sur L'Atelier du Sol Vivant.",
        og_image: abs_og_image(&state.config.site_origin, DEFAULT_OG_PATH),
        active_nav: "compte",
        user,
    })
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
            og_image: abs_og_image(origin, DEFAULT_OG_PATH),
            active_nav: "",
            user,
        },
    )
}

static GLOSSARY_ENTRIES: &[GlossaryEntry] = &[
    GlossaryEntry {
        slug: "adventice",
        term: "Adventice",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Plante sauvage qui pousse spontanément sur une planche cultivée (souvent appelée « mauvaise herbe »). Certaines sont d'excellentes bio-indicatrices de l'état du sol.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        slug: "albumen",
        term: "Albumen",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Tissu nutritif de réserve présent dans certaines graines (carotte, tomate, poireau) qui nourrit l'embryon pendant la germination avant la sortie des feuilles vertes.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        slug: "alternariose",
        term: "Alternariose",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Maladie fongique courante des Solanacées formant de petites taches rondes à anneaux concentriques en « cible » bordées de jaune sur les feuilles basses, sans duvet blanc au revers.",
        chapter_number: "7.2",
        chapter_slug: "maladies-et-diagnostics",
    },
    GlossaryEntry {
        slug: "auxiliaire",
        term: "Auxiliaire",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Animal (coccinelle et sa larve, syrphe, chrysope, carabe doré, staphylin, hérisson, mésange) qui régule naturellement les ravageurs du potager ou pollinise les fleurs.",
        chapter_number: "7.1",
        chapter_slug: "auxiliaires-et-prevention",
    },
    GlossaryEntry {
        slug: "banque-de-graines",
        term: "Banque de graines",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Stock de milliers de graines d'adventices endormies dans le sol. Celles situées sous 3–4 cm restent dormantes tant qu'on ne retourne pas la terre.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        slug: "battance",
        term: "Battance (croûte de)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Fine croûte dure et imperméable qui se forme sur un sol nu (surtout limoneux) après une pluie battante, empêchant l'eau et les germes de passer. Un paillis l'évite totalement.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        slug: "borner",
        term: "Borner (un plant)",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Geste de repiquage consistant à ramener et presser doucement la terre au contact de la motte pour chasser les poches d'air sans lisser ni écraser la terre argileuse humide.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        slug: "brf",
        term: "BRF (Bois Raméal Fragmenté)",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Copeaux de jeunes rameaux feuillus (< 7 cm de diamètre) broyés en automne-hiver (C/N ≈ 50–70). Utilisé en surface, il nourrit intensément les champignons constructeurs d'humus.",
        chapter_number: "6.1",
        chapter_slug: "pailler-et-arroser",
    },
    GlossaryEntry {
        slug: "buttage",
        term: "Buttage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Geste consistant à ramener de la terre meuble en butte au pied des pommes de terre (pour éviter le verdissement et la solanine) ou des poireaux (pour obtenir un long fût blanc tendre).",
        chapter_number: "6.2",
        chapter_slug: "tuteurage-taille-irrigation",
    },
    GlossaryEntry {
        slug: "capillarite",
        term: "Capillarité",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Remontée naturelle de l'eau dans les fins pores du sol, comme le café dans un morceau de sucre. Le plombage au dos du râteau réactive ce lien entre la terre humide et la graine.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        slug: "cah",
        term: "Complexe argilo-humique (CAH)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Association microscopique entre l'argile et l'humus (chargés négativement), soudés par le calcium (Ca²⁺). Il retient les cations nutritifs (NH₄⁺, K⁺, Mg²⁺) mais pas les nitrates (NO₃⁻).",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        slug: "cotyledons",
        term: "Cotylédons",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "La (monocotylédones : poireau, oignon) ou les deux (dicotylédones : tomate, haricot) premières feuilles embryonnaires qui sortent de la graine avant les vraies feuilles.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        slug: "cucurbitacine",
        term: "Cucurbitacine",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Substance très amère et toxique pouvant apparaître dans des courges ou courgettes issues de graines maison croisées par les abeilles avec une coloquinte ornementale.",
        chapter_number: "8.2",
        chapter_slug: "quatre-saisons-et-graines",
    },
    GlossaryEntry {
        slug: "cuticule",
        term: "Cuticule",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Fine couche cireuse imperméable qui recouvre l'épiderme des feuilles et limite la perte d'eau. L'endurcissage dehors l'épaissit contre les UV et le vent.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        slug: "eclaircissage",
        term: "Éclaircissage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Suppression des jeunes pousses en trop sur un rang semé serré (radis, carottes, betteraves) afin de laisser à chaque légume conservé l'espace nécessaire pour grossir.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        slug: "effet-rebond",
        term: "Effet rebond",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Pullulation encore plus forte d'un ravageur (ex. pucerons) après un traitement insecticide non sélectif qui a détruit ses prédateurs naturels plus lents à se reproduire.",
        chapter_number: "7.1",
        chapter_slug: "auxiliaires-et-prevention",
    },
    GlossaryEntry {
        slug: "endurcissage",
        term: "Endurcissage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Acclimatation progressive sur 7 jours des plants élevés en godets avant leur mise en terre : exposition graduelle aux UV, au vent et aux nuits fraîches pour épaissir leur cuticule.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        slug: "engrais-vert",
        term: "Engrais vert",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Plante cultivée non pour être mangée mais pour couvrir, décompacter, piéger les nitrates hivernaux et enrichir la terre entre deux légumes (ex. phacélie, trèfle incarnat, moutarde).",
        chapter_number: "5.1",
        chapter_slug: "grandes-familles-legumes",
    },
    GlossaryEntry {
        slug: "faim-d-azote",
        term: "Faim d'azote",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Blocage temporaire de l'azote minéral du sol par les micro-organismes lorsqu'on enfouit une matière très riche en carbone (paille, copeaux, BRF) : les légumes jaunissent. Toujours pailler en surface !",
        chapter_number: "6.1",
        chapter_slug: "pailler-et-arroser",
    },
    GlossaryEntry {
        slug: "faux-semis",
        term: "Faux-semis",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Préparation et arrosage d'une planche 15 jours avant le vrai semis afin de faire germer puis scalper à 2 cm la première vague d'adventices, divisant le désherbage par cinq.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        slug: "fil-blanc",
        term: "Fil blanc (stade)",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Tout premier stade de germination d'une adventice, quand le germe blanc filiforme vient tout juste de percer la graine sous la croûte avant l'ouverture des cotylédons verts.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        slug: "filage",
        term: "Filage (étiolement)",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Allongement excessif et fragile d'un jeune plant en godet provoqué par un excès de chaleur combiné à un manque de lumière. Prévenu en baissant la température à 15–18 °C dès la levée.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        slug: "fonte-des-semis",
        term: "Fonte des semis",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Maladie des jeunes plantules en godets (champignons/oomycètes du sol) qui fait pincer et plier la tige au ras d'un terreau trop détrempé, froid et mal aéré.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        slug: "glomerule",
        term: "Glomérule",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Fruit sec liégeux de la betterave et de la blette qui renferme en réalité 2 à 4 vraies graines soudées ensemble, donnant naturellement plusieurs pousses au même point.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        slug: "gourmand",
        term: "Gourmand (bourgeon axillaire)",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Pousse latérale naissant à l'angle de 45° entre la tige principale et une feuille de tomate. On la pince tôt sur les tomates à port indéterminé, mais on la laisse sur les variétés déterminées.",
        chapter_number: "6.2",
        chapter_slug: "tuteurage-taille-irrigation",
    },
    GlossaryEntry {
        slug: "grelinette",
        term: "Grelinette (biofourche / aérofourche)",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Outil manuel emblématique du maraîchage bio à deux longs manches droits : ses dents aèrent et fissurent la terre en profondeur par simple levier, sans jamais retourner les couches vivantes.",
        chapter_number: "2.1",
        chapter_slug: "les-six-outils-manuels",
    },
    GlossaryEntry {
        slug: "humus",
        term: "Humus",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Matière organique sombre et stable issue de la transformation lente des végétaux par les champignons, bactéries et vers de terre. C'est une véritable éponge à eau et à minéraux.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        slug: "hybride-f1",
        term: "Hybride F1",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Variété issue du croisement classique de deux lignées parentales (ce n'est PAS un OGM). Vigoureuse en première génération, mais ses graines récoltées ne reproduisent pas fidèlement la plante.",
        chapter_number: "8.2",
        chapter_slug: "quatre-saisons-et-graines",
    },
    GlossaryEntry {
        slug: "inertie-thermique",
        term: "Inertie thermique",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Capacité d'un mur en pierre, d'une mare ou d'un sol humide à accumuler la chaleur le jour et à la restituer doucement la nuit, créant un microclimat précieux contre les gelées.",
        chapter_number: "1.3",
        chapter_slug: "observer-son-terrain",
    },
    GlossaryEntry {
        slug: "lacto-fermentation",
        term: "Lacto-fermentation",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Conservation naturelle sans cuisson ni énergie (choux, carottes, radis râpés avec 2 % de sel) où des bactéries lactiques acidifient le bocal en anaérobie et préservent les vitamines.",
        chapter_number: "8.1",
        chapter_slug: "calendrier-premiere-saison",
    },
    GlossaryEntry {
        slug: "lessivage",
        term: "Lessivage (des nitrates)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Entraînement en profondeur des nitrates (NO₃⁻), non retenus par le CAH, par les pluies d'automne et d'hiver sur un sol laissé nu. Les engrais verts piègent cet azote en surface.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        slug: "mildiou",
        term: "Mildiou (Phytophthora infestans)",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Oomycète (pseudo-champignon) redoutable des tomates et pommes de terre exigeant de l'eau liquide sur les feuilles (6–12 h) pour germer. Hiverne surtout dans les tubercules oubliés.",
        chapter_number: "7.2",
        chapter_slug: "maladies-et-diagnostics",
    },
    GlossaryEntry {
        slug: "mycorhizes",
        term: "Mycorhizes",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Symbiose souterraine entre les racines des plantes et les fins filaments (mycélium) de champignons bénéfiques qui multiplient par 100 la surface d'exploration de l'eau et du phosphore.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        slug: "necrose-apicale",
        term: "Nécrose apicale (« cul noir »)",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Trouble physiologique (non infectieux !) formant une plaque noire sèche au bas des tomates : un arrosage irrégulier bloque le transport du calcium (Ca²⁺) par la sève brute.",
        chapter_number: "7.2",
        chapter_slug: "maladies-et-diagnostics",
    },
    GlossaryEntry {
        slug: "nodosites",
        term: "Nodosités (Rhizobium)",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Petites billes rosées sur les racines des légumineuses (haricots, pois, fèves, trèfle) abritant des bactéries capables de transformer le diazote (N₂) de l'air en azote assimilable.",
        chapter_number: "5.1",
        chapter_slug: "grandes-familles-legumes",
    },
    GlossaryEntry {
        slug: "occultation",
        term: "Occultation",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Technique sans moteur consistant à priver une pelouse de lumière pendant plusieurs semaines (carton brun + paille ou bâche opaque) afin que l'herbe meure doucement et nourrisse la vie du sol.",
        chapter_number: "3.1",
        chapter_slug: "tracer-une-planche",
    },
    GlossaryEntry {
        slug: "oidium",
        term: "Oïdium",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Champignon formant une poudre blanche farineuse sur les feuilles de courges et pois. Contrairement au mildiou, l'eau liquide inhibe ses spores ; il profite des nuits humides et du stress hydrique aux racines.",
        chapter_number: "7.2",
        chapter_slug: "maladies-et-diagnostics",
    },
    GlossaryEntry {
        slug: "oya",
        term: "Oya (olla)",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Jarre en terre cuite microporeuse enterrée jusqu'au col entre les légumes : par succion matricielle, elle diffuse l'eau directement aux racines à la demande (−50 à −70 % d'eau).",
        chapter_number: "6.2",
        chapter_slug: "tuteurage-taille-irrigation",
    },
    GlossaryEntry {
        slug: "paillage",
        term: "Paillage (paillis vivant)",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Couverture organique posée en surface du sol (foin, paille, feuilles mortes, tontes fanées) qui coupe l'évaporation, amortit la pluie, garde la terre fraîche et nourrit vers et micro-organismes.",
        chapter_number: "6.1",
        chapter_slug: "pailler-et-arroser",
    },
    GlossaryEntry {
        slug: "parthenogenese",
        term: "Parthénogenèse",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Mode de reproduction sans fécondation (notamment chez les femelles pucerons au printemps), permettant une multiplication fulgurante — mais qui attire vite coccinelles et syrphes.",
        chapter_number: "7.1",
        chapter_slug: "auxiliaires-et-prevention",
    },
    GlossaryEntry {
        slug: "photosynthese",
        term: "Photosynthèse",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Réaction chimique réalisée par les feuilles grâce à la lumière solaire : la plante combine le CO₂ de l'air et l'eau (H₂O) pour fabriquer ses sucres (carbone de sa biomasse) et libère de l'O₂.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        slug: "planche-permanente",
        term: "Planche permanente",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Bande cultivée fixe de 75 à 80 cm de large, bordée de passe-pieds dédiés à la marche : on n'y pose plus jamais le pied, ce qui garde la terre meuble et vivante année après année.",
        chapter_number: "3.1",
        chapter_slug: "tracer-une-planche",
    },
    GlossaryEntry {
        slug: "plombage",
        term: "Plombage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Léger tassement au dos du râteau juste après avoir recouvert un semis : il supprime les poches d'air autour de la graine et assure la remontée d'eau par capillarité.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        slug: "rapport-cn",
        term: "Rapport C/N (Carbone / Azote)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Équilibre entre matières brunes carbonées (feuilles, paille, bois) et vertes azotées (épluchures, tontes). L'idéal au compost se situe autour de C/N = 25 à 35 pour se décomposer sans mauvaise odeur.",
        chapter_number: "3.1",
        chapter_slug: "tracer-une-planche",
    },
    GlossaryEntry {
        slug: "rotation",
        term: "Rotation des cultures",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Organisation consistant à ne pas cultiver deux années de suite la même famille botanique sur la même planche (cycle idéal de 4 ans) afin de casser les maladies telluriques et équilibrer les minéraux.",
        chapter_number: "5.1",
        chapter_slug: "grandes-familles-legumes",
    },
    GlossaryEntry {
        slug: "saints-de-glace",
        term: "Saints de Glace (~15 mai)",
        category_key: "ecologie",
        category_label: "Écologie, Eau & Santé",
        definition: "Repère climatique traditionnel marquant la fin habituelle des gelées tardives en plaine tempérée (à nuancer selon votre région) avant de planter tomates, haricots et courgettes.",
        chapter_number: "8.1",
        chapter_slug: "calendrier-premiere-saison",
    },
    GlossaryEntry {
        slug: "sol-ressuye",
        term: "Sol ressuyé",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Terre qui s'est égouttée après la pluie : fraîche mais non collante aux bottes ni aux dents de la grelinette. C'est le seul état où l'on peut travailler un sol argileux sans le compacter.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        slug: "stomates",
        term: "Stomates",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Microscopiques pores situés surtout sous les feuilles qui s'ouvrent pour capter le CO₂ et transpirent de la vapeur d'eau, créant l'aspiration qui fait monter la sève brute depuis les racines.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        slug: "turgescence",
        term: "Turgescence",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Pression interne de l'eau dans les cellules végétales qui rend les feuilles croquantes et fermes, maximale tôt le matin avant la transpiration de midi.",
        chapter_number: "8.1",
        chapter_slug: "calendrier-premiere-saison",
    },
    GlossaryEntry {
        slug: "voile-p17",
        term: "Voile P17 (forçage / hivernage)",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Voile intissé léger (17 g/m²) perméable à la pluie et à 85 % de la lumière : posé sur arceaux, il protège les cultures de +2 à +3 °C contre les gelées blanches sans risque de surchauffe.",
        chapter_number: "8.2",
        chapter_slug: "quatre-saisons-et-graines",
    },
    GlossaryEntry {
        slug: "xyleme-phloeme",
        term: "Xylème & Phloème",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Les deux réseaux de vaisseaux de la plante : le xylème fait monter l'eau et les minéraux des racines aux feuilles (sève brute) ; le phloème redistribue les sucres fabriqués partout (sève élaborée).",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
];
