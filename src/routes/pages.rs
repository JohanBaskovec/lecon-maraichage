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

const DEFAULT_OG_IMAGE: &str = "/static/img/hero-potager.webp";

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
        "ami-ou-ravageur" => Some("widget-auxiliaires.js"),
        "planificateur-saison" => Some("widget-saison.js"),
        _ => None,
    }
}

#[derive(Template)]
#[template(path = "index.html")]
struct IndexTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: &'a str,
    active_nav: &'a str,
    user: Option<User>,
    course_subtitle: &'a str,
    modules: &'a [ModuleView],
    published_count: usize,
    total_chapters_count: usize,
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
    og_image: &'a str,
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
    og_image: &'a str,
    active_nav: &'a str,
    user: Option<User>,
}

pub struct GlossaryEntry {
    pub term: &'static str,
    pub category_key: &'static str,
    pub category_label: &'static str,
    pub definition: &'static str,
    pub chapter_number: &'static str,
    pub chapter_slug: &'static str,
}

#[derive(Template)]
#[template(path = "glossary.html")]
struct GlossaryTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: &'a str,
    active_nav: &'a str,
    user: Option<User>,
    entries: &'static [GlossaryEntry],
}

#[derive(Template)]
#[template(path = "sheets.html")]
struct SheetsTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: &'a str,
    active_nav: &'a str,
    user: Option<User>,
}

#[derive(Template)]
#[template(path = "not_found.html")]
struct NotFoundTemplate<'a> {
    page_title: &'a str,
    meta_description: &'a str,
    og_image: &'a str,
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
        og_image: DEFAULT_OG_IMAGE,
        active_nav: "accueil",
        user,
        course_subtitle: &state.catalog.subtitle,
        modules: &state.catalog.modules,
        published_count: state.catalog.published_order.len(),
        total_chapters_count,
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
    let user = current_user(&jar, &state.db);
    let Some(chapter) = state.catalog.chapters_by_slug.get(&slug) else {
        return render_not_found(user);
    };

    let progress = user
        .as_ref()
        .and_then(|u| state.db.get_user_progress(u.id).ok())
        .unwrap_or_default();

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

    let og_image = chapter
        .summary
        .cover_image
        .as_deref()
        .map(|img| format!("/static/img/{img}"))
        .unwrap_or_else(|| DEFAULT_OG_IMAGE.to_string());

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
    })
}

pub async fn glossary(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db);
    render_template(GlossaryTemplate {
        page_title: "Glossaire scientifique — L'Atelier du Sol Vivant",
        meta_description: "Définitions claires des termes botaniques, chimiques et agronomiques du maraîchage biologique manuel.",
        og_image: DEFAULT_OG_IMAGE,
        active_nav: "glossaire",
        user,
        entries: GLOSSARY_ENTRIES,
    })
}

pub async fn sheets(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db);
    render_template(SheetsTemplate {
        page_title: "Fiches mémo imprimables — L'Atelier du Sol Vivant",
        meta_description: "Antisèches imprimables de maraîchage bio : 7 familles, profondeurs de semis, paillis et calendrier de première année.",
        og_image: DEFAULT_OG_IMAGE,
        active_nav: "fiches",
        user,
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
        og_image: DEFAULT_OG_IMAGE,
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
        meta_description:
            "Créez un compte, connectez-vous ou gérez votre profil sur L'Atelier du Sol Vivant.",
        og_image: DEFAULT_OG_IMAGE,
        active_nav: "compte",
        user,
    })
}

pub async fn not_found(State(state): State<AppState>, jar: CookieJar) -> Response {
    let user = current_user(&jar, &state.db);
    render_not_found(user)
}

fn render_not_found(user: Option<User>) -> Response {
    render_template_with_status(
        StatusCode::NOT_FOUND,
        NotFoundTemplate {
            page_title: "Page introuvable — L'Atelier du Sol Vivant",
            meta_description: "Cette page n'existe pas sur L'Atelier du Sol Vivant.",
            og_image: DEFAULT_OG_IMAGE,
            active_nav: "",
            user,
        },
    )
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

static GLOSSARY_ENTRIES: &[GlossaryEntry] = &[
    GlossaryEntry {
        term: "Adventice",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Plante sauvage qui pousse spontanément sur une planche cultivée (souvent appelée « mauvaise herbe »). Certaines sont d'excellentes bio-indicatrices de l'état du sol.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        term: "Auxiliaire",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Animal (coccinelle et sa larve, syrphe, chrysope, carabe doré, hérisson, mésange) qui régule naturellement les ravageurs du potager ou pollinise les fleurs.",
        chapter_number: "7.1",
        chapter_slug: "auxiliaires-et-prevention",
    },
    GlossaryEntry {
        term: "Banque de graines",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Stock de milliers de graines d'adventices endormies dans le sol. Celles situées sous 3–4 cm restent dormantes tant qu'on ne retourne pas la terre.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        term: "Battance (croûte de)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Fine croûte dure et imperméable qui se forme sur un sol nu (surtout limoneux) après une pluie battante, empêchant l'eau et les germes de passer. Un paillis l'évite totalement.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        term: "BRF (Bois Raméal Fragmenté)",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Copeaux de jeunes rameaux feuillus broyés en automne-hiver. Très riche en lignine (C/N ≈ 70–100), il nourrit intensément les champignons constructeurs d'humus.",
        chapter_number: "6.1",
        chapter_slug: "pailler-et-arroser",
    },
    GlossaryEntry {
        term: "Capillarité",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Remontée naturelle de l'eau dans les fins pores du sol, comme le café dans un morceau de sucre. Le plombage au dos du râteau réactive ce lien entre la terre humide et la graine.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        term: "Complexe argilo-humique (CAH)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Association microscopique entre l'argile et l'humus (chargés négativement), soudés par le calcium (Ca²⁺). C'est le « garde-manger » qui retient les minéraux nutritifs à portée des racines.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        term: "Cotylédons",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Les deux toutes premières « fausses feuilles » qui sortent de la graine. Elles servent de réservoir d'énergie avant l'apparition des vraies feuilles.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        term: "Éclaircissage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Suppression des jeunes pousses en trop sur un rang semé serré (radis, carottes, betteraves) afin de laisser à chaque légume conservé l'espace nécessaire pour grossir.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        term: "Endurcissage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Acclimatation progressive sur 7 jours des plants élevés en godets avant leur mise en terre : exposition graduelle aux UV, au vent et aux nuits fraîches pour épaissir leur cuticule.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        term: "Engrais vert",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Plante cultivée non pour être mangée mais pour couvrir, décompacter et enrichir la terre entre deux légumes (ex. phacélie, trèfle incarnat, moutarde).",
        chapter_number: "5.1",
        chapter_slug: "grandes-familles-legumes",
    },
    GlossaryEntry {
        term: "Faux-semis",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Préparation et arrosage d'une planche 15 jours avant le vrai semis afin de faire germer puis scalper à 2 cm la première vague d'adventices, divisant le désherbage par cinq.",
        chapter_number: "3.2",
        chapter_slug: "faux-semis",
    },
    GlossaryEntry {
        term: "Fil blanc (stade)",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Tout premier stade de germination d'une adventice, quand la racine ressemble encore à un minuscule fil blanc de 1 à 2 cm : un coup de sarcloir superficiel au soleil la tue en 2 heures.",
        chapter_number: "2.1",
        chapter_slug: "les-six-outils-manuels",
    },
    GlossaryEntry {
        term: "Filage (étiolement)",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Allongement excessif et fragile d'un jeune plant en godet provoqué par un excès de chaleur combiné à un manque de lumière. Prévenu en baissant la température à 15–18 °C dès la levée.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        term: "Fonte des semis",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Maladie fongique des jeunes plantules en godets qui fait pincer et plier la tige au ras d'un terreau trop détrempé et mal aéré. L'arrosage par le bas la prévient efficacement.",
        chapter_number: "4.2",
        chapter_slug: "semis-en-godets",
    },
    GlossaryEntry {
        term: "Glomérule",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Fruit sec liégeux de la betterave et de la blette qui renferme en réalité 2 à 4 vraies graines soudées ensemble, donnant naturellement plusieurs pousses au même point.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        term: "Grelinette (fourche-bêche à 2 manches)",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Outil manuel emblématique du maraîchage bio : ses dents aèrent et fissurent la terre en profondeur par simple levier du corps, sans jamais retourner les couches vivantes du sol.",
        chapter_number: "2.1",
        chapter_slug: "les-six-outils-manuels",
    },
    GlossaryEntry {
        term: "Humus",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Matière organique sombre et stable issue de la transformation lente des végétaux par les champignons, bactéries et vers de terre. C'est une véritable éponge à eau et à minéraux.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        term: "Inertie thermique",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Capacité d'un mur en pierre, d'une mare ou d'un sol humide à accumuler la chaleur le jour et à la restituer doucement la nuit, créant un microclimat précieux contre les gelées.",
        chapter_number: "1.3",
        chapter_slug: "observer-son-terrain",
    },
    GlossaryEntry {
        term: "Mycorhizes",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Symbiose souterraine entre les racines des plantes et les fins filaments (mycélium) de champignons bénéfiques qui multiplient par 100 la surface d'exploration de l'eau et du phosphore.",
        chapter_number: "1.1",
        chapter_slug: "le-sol-vivant",
    },
    GlossaryEntry {
        term: "Nodosités (Rhizobium)",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Petites billes rosées sur les racines des légumineuses (haricots, pois, fèves, trèfle) abritant des bactéries capables de transformer le diazote (N₂) de l'air en engrais naturel.",
        chapter_number: "5.1",
        chapter_slug: "grandes-familles-legumes",
    },
    GlossaryEntry {
        term: "Occultation",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Technique sans moteur consistant à priver une pelouse de lumière pendant plusieurs semaines (carton brun + paille ou bâche) afin que l'herbe meure doucement et nourrisse les vers de terre.",
        chapter_number: "3.1",
        chapter_slug: "tracer-une-planche",
    },
    GlossaryEntry {
        term: "Photosynthèse",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Réaction chimique réalisée par les feuilles grâce à la lumière solaire : la plante combine le CO₂ de l'air et l'eau (H₂O) pour fabriquer ses sucres (carbone de sa biomasse) et libère de l'O₂.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        term: "Planche permanente",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Bande cultivée fixe de 75 à 80 cm de large, bordée de passe-pieds dédiés à la marche : on n'y pose plus jamais le pied, ce qui garde la terre meuble et vivante année après année.",
        chapter_number: "3.1",
        chapter_slug: "tracer-une-planche",
    },
    GlossaryEntry {
        term: "Plombage",
        category_key: "gestes",
        category_label: "Outils & Gestes",
        definition: "Léger tassement au dos du râteau juste après avoir recouvert un semis : il supprime les poches d'air autour de la graine et assure la remontée d'eau par capillarité.",
        chapter_number: "4.1",
        chapter_slug: "lire-un-sachet-et-semer",
    },
    GlossaryEntry {
        term: "Rapport C/N (Carbone / Azote)",
        category_key: "sol",
        category_label: "Sol & Chimie",
        definition: "Équilibre entre matières brunes carbonées (feuilles, paille, bois) et vertes azotées (épluchures, tontes). L'idéal au compost se situe autour de C/N = 25 à 35 pour chauffer sans mauvaise odeur.",
        chapter_number: "3.1",
        chapter_slug: "tracer-une-planche",
    },
    GlossaryEntry {
        term: "Rotation des cultures",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Organisation consistant à ne pas cultiver deux années de suite la même famille botanique sur la même planche (cycle idéal de 4 ans) afin de casser le cycle des maladies et équilibrer les minéraux.",
        chapter_number: "5.1",
        chapter_slug: "grandes-familles-legumes",
    },
    GlossaryEntry {
        term: "Saints de Glace (~15 mai)",
        category_key: "ecologie",
        category_label: "Écologie & Eau",
        definition: "Repère climatique traditionnel marquant la fin habituelle des gelées tardives en plaine tempérée : on attend cette date pour installer en pleine terre tomates, haricots et courgettes.",
        chapter_number: "8.1",
        chapter_slug: "calendrier-premiere-saison",
    },
    GlossaryEntry {
        term: "Stomates",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Microscopiques pores situés surtout sous les feuilles qui s'ouvrent pour capter le CO₂ et transpirent de la vapeur d'eau, créant l'aspiration qui fait monter la sève brute depuis les racines.",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
    GlossaryEntry {
        term: "Xylème & Phloème",
        category_key: "botanique",
        category_label: "Botanique & Graines",
        definition: "Les deux réseaux de vaisseaux de la plante : le xylème fait monter l'eau et les minéraux des racines aux feuilles (sève brute) ; le phloème redistribue les sucres fabriqués partout (sève élaborée).",
        chapter_number: "1.2",
        chapter_slug: "comment-pousse-une-plante",
    },
];
