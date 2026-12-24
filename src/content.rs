use crate::assets::{asset_exists, webp_dimensions};
use crate::diagrams::render_svg;
use include_dir::{include_dir, Dir};
use pulldown_cmark::{html, Options, Parser};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

static CONTENT_DIR: Dir<'_> = include_dir!("$CARGO_MANIFEST_DIR/content");

#[derive(Debug, Clone, Deserialize)]
struct CourseManifest {
    pub title: String,
    pub subtitle: String,
    pub modules: Vec<ModuleManifest>,
}

#[derive(Debug, Clone, Deserialize)]
struct ModuleManifest {
    pub id: String,
    pub number: usize,
    pub title: String,
    pub summary: String,
    pub chapters: Vec<ChapterManifest>,
}

#[derive(Debug, Clone, Deserialize)]
struct ChapterManifest {
    pub slug: String,
    pub number: String,
    pub title: String,
    pub subtitle: String,
    #[serde(default)]
    pub published: bool,
    #[serde(default)]
    pub file: Option<String>,
    #[serde(default)]
    pub quiz: Option<String>,
    #[serde(default)]
    pub cover_image: Option<String>,
    #[serde(default)]
    pub exercises: Vec<ExerciseMeta>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExerciseMeta {
    pub id: String,
    pub title: String,
    pub script: String,
}

#[derive(Debug, Clone, Deserialize)]
struct GlossaryManifest {
    pub entries: Vec<GlossaryEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlossaryEntry {
    pub slug: String,
    pub term: String,
    pub category_key: String,
    pub category_label: String,
    pub definition: String,
    pub chapter_number: String,
    pub chapter_slug: String,
    #[serde(default)]
    pub aliases: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
struct CropsManifest {
    pub climates: Vec<ClimateZone>,
    pub crops: Vec<CropEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClimateZone {
    pub id: String,
    pub label: String,
    pub short_label: String,
    pub spring_shift_months: i32,
    pub frost_end: String,
    pub summary: String,
    pub spring_note: String,
    pub summer_note: String,
    pub autumn_note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CropEntry {
    pub slug: String,
    pub name: String,
    pub family: String,
    pub family_key: String,
    pub category: String,
    pub difficulty: String,
    pub mode: String,
    pub sow_months: Vec<u8>,
    pub plant_months: Vec<u8>,
    pub harvest_months: Vec<u8>,
    pub depth_mm: String,
    pub temp_soil: String,
    pub germination_days: String,
    pub spacing: String,
    #[serde(default)]
    pub plants_per_m2: f64,
    #[serde(default)]
    pub unit_label: String,
    pub rows_per_bed: String,
    pub sun_hours: String,
    pub compost_need: String,
    pub water_need: String,
    pub companions: Vec<String>,
    pub avoid: Vec<String>,
    pub key_gesture: String,
    pub main_issue: String,
    pub harvest_tip: String,
    pub storage_tip: String,
    pub chapter_slug: String,
    pub chapter_number: String,
}

#[derive(Debug, Clone, Deserialize)]
struct DiagnosticsManifest {
    pub categories: Vec<DiagnosticCategory>,
    pub cases: Vec<DiagnosticCase>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiagnosticCategory {
    pub id: String,
    pub label: String,
    pub icon: String,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiagnosticCase {
    pub id: String,
    pub category: String,
    pub symptom: String,
    pub kind: String,
    pub kind_label: String,
    pub diagnosis: String,
    pub cause: String,
    pub action_now: String,
    pub prevention: String,
    pub chapter_slug: String,
    pub chapter_number: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuizManifest {
    pub title: String,
    pub intro: String,
    pub questions: Vec<QuizQuestion>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum QuizQuestion {
    Choice {
        id: String,
        prompt: String,
        options: Vec<String>,
        correct_index: usize,
        explanation: String,
    },
    Boolean {
        id: String,
        prompt: String,
        answer: bool,
        explanation: String,
    },
    Order {
        id: String,
        prompt: String,
        /// Correct order of steps from first to last.
        steps: Vec<String>,
        explanation: String,
    },
}

impl QuizQuestion {
    pub fn id(&self) -> &str {
        match self {
            QuizQuestion::Choice { id, .. }
            | QuizQuestion::Boolean { id, .. }
            | QuizQuestion::Order { id, .. } => id,
        }
    }

    pub fn prompt(&self) -> &str {
        match self {
            QuizQuestion::Choice { prompt, .. }
            | QuizQuestion::Boolean { prompt, .. }
            | QuizQuestion::Order { prompt, .. } => prompt,
        }
    }

    pub fn explanation(&self) -> &str {
        match self {
            QuizQuestion::Choice { explanation, .. }
            | QuizQuestion::Boolean { explanation, .. }
            | QuizQuestion::Order { explanation, .. } => explanation,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct TocItem {
    pub id: String,
    pub text: String,
}

#[derive(Debug, Clone)]
pub struct ChapterSummary {
    pub slug: String,
    pub number: String,
    pub module_number: usize,
    pub module_title: String,
    pub title: String,
    pub subtitle: String,
    pub published: bool,
    pub reading_minutes: usize,
    pub cover_image: Option<String>,
    pub cover_width: Option<u32>,
    pub cover_height: Option<u32>,
    pub has_quiz: bool,
    pub quiz_question_count: usize,
    pub exercises: Vec<ExerciseMeta>,
}

#[derive(Debug, Clone)]
pub struct ModuleView {
    pub id: String,
    pub number: usize,
    pub title: String,
    pub summary: String,
    pub chapters: Vec<ChapterSummary>,
}

#[derive(Debug, Clone)]
pub struct ChapterPage {
    pub summary: ChapterSummary,
    pub html_body: String,
    pub toc: Vec<TocItem>,
    pub quiz: Option<QuizManifest>,
    pub quiz_json: String,
    pub prev_slug: Option<String>,
    pub prev_title: Option<String>,
    pub next_slug: Option<String>,
    pub next_title: Option<String>,
}

#[derive(Debug, Clone)]
pub struct CourseCatalog {
    pub title: String,
    pub subtitle: String,
    pub modules: Vec<ModuleView>,
    pub chapters_by_slug: HashMap<String, ChapterPage>,
    pub published_order: Vec<String>,
    pub valid_chapters: HashSet<String>,
    pub valid_exercises: HashSet<String>,
    pub referenced_images: HashSet<String>,
    pub glossary: Vec<GlossaryEntry>,
    pub crops: Vec<CropEntry>,
    pub climates: Vec<ClimateZone>,
    pub diagnostics_categories: Vec<DiagnosticCategory>,
    pub diagnostics_cases: Vec<DiagnosticCase>,
    pub dashboard_catalog_json: String,
    pub revision_bank_json: String,
    pub search_index_json: String,
    pub crops_json: String,
    pub climates_json: String,
}

pub fn escape_json_for_script(raw: &str) -> String {
    raw.replace('<', "\\u003c")
}

impl CourseCatalog {
    pub fn load() -> Result<Self, String> {
        let raw_manifest = CONTENT_DIR
            .get_file("course.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/course.toml introuvable")?;

        let manifest: CourseManifest = toml::from_str(raw_manifest)
            .map_err(|e| format!("Erreur de parsing dans content/course.toml: {e}"))?;

        let raw_glossary = CONTENT_DIR
            .get_file("glossary.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/glossary.toml introuvable")?;
        let glossary_manifest: GlossaryManifest = toml::from_str(raw_glossary)
            .map_err(|e| format!("Erreur de parsing dans content/glossary.toml: {e}"))?;
        let glossary = glossary_manifest.entries;

        let raw_crops = CONTENT_DIR
            .get_file("crops.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/crops.toml introuvable")?;
        let crops_manifest: CropsManifest = toml::from_str(raw_crops)
            .map_err(|e| format!("Erreur de parsing dans content/crops.toml: {e}"))?;
        let climates = crops_manifest.climates;
        let crops = crops_manifest.crops;

        let raw_diagnostics = CONTENT_DIR
            .get_file("diagnostics.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/diagnostics.toml introuvable")?;
        let diagnostics_manifest: DiagnosticsManifest = toml::from_str(raw_diagnostics)
            .map_err(|e| format!("Erreur de parsing dans content/diagnostics.toml: {e}"))?;
        let diagnostics_categories = diagnostics_manifest.categories;
        let diagnostics_cases = diagnostics_manifest.cases;

        let mut modules = Vec::new();
        let mut chapters_by_slug = HashMap::new();
        let mut published_order = Vec::new();
        let mut valid_chapters = HashSet::new();
        let mut valid_exercises = HashSet::new();
        let mut referenced_images = HashSet::new();
        referenced_images.insert("hero-potager.webp".to_string());

        for m in manifest.modules {
            let mut ch_summaries = Vec::new();
            for ch in m.chapters {
                if ch.published {
                    let md_rel = ch
                        .file
                        .as_deref()
                        .ok_or_else(|| format!("Chapitre {} sans champ `file`", ch.slug))?;
                    let md_raw = CONTENT_DIR
                        .get_file(md_rel)
                        .and_then(|f| f.contents_utf8())
                        .ok_or_else(|| format!("Fichier {md_rel} introuvable"))?;

                    // Validate declared exercises and scripts
                    let mut declared_widgets = HashSet::new();
                    for ex in &ch.exercises {
                        let js_path = format!("js/{}", ex.script);
                        if !asset_exists(&js_path) {
                            return Err(format!(
                                "Script d'atelier introuvable pour {} ({}): static/{js_path}",
                                ch.slug, ex.id
                            ));
                        }
                        declared_widgets.insert(ex.id.as_str());
                    }

                    // Validate cover image
                    let (cover_width, cover_height) = if let Some(cov) = ch.cover_image.as_deref() {
                        let img_path = format!("img/{cov}");
                        if !asset_exists(&img_path) {
                            return Err(format!(
                                "Image de couverture introuvable pour {}: static/{img_path}",
                                ch.slug
                            ));
                        }
                        referenced_images.insert(cov.to_string());
                        match webp_dimensions(cov) {
                            Some((w, h)) => (Some(w), Some(h)),
                            None => (None, None),
                        }
                    } else {
                        (None, None)
                    };

                    let (raw_html, toc, reading_minutes, chapter_imgs) =
                        render_chapter_markdown(md_raw, &ch.slug, &declared_widgets)?;
                    for img in chapter_imgs {
                        referenced_images.insert(img);
                    }

                    // Enhance first prose occurrences of glossary terms with inline interactive definitions.
                    let html_body = annotate_inline_glossary(&raw_html, &ch.slug, &glossary);

                    let quiz = if let Some(quiz_rel) = ch.quiz.as_deref() {
                        let quiz_raw = CONTENT_DIR
                            .get_file(quiz_rel)
                            .and_then(|f| f.contents_utf8())
                            .ok_or_else(|| format!("Fichier quiz {quiz_rel} introuvable"))?;
                        let parsed: QuizManifest = toml::from_str(quiz_raw)
                            .map_err(|e| format!("Erreur TOML dans {quiz_rel}: {e}"))?;
                        Some(parsed)
                    } else {
                        None
                    };

                    let quiz_question_count = quiz.as_ref().map(|q| q.questions.len()).unwrap_or(0);
                    let quiz_json = escape_json_for_script(
                        &quiz
                            .as_ref()
                            .and_then(|q| serde_json::to_string(q).ok())
                            .unwrap_or_else(|| "null".into()),
                    );

                    for ex in &ch.exercises {
                        valid_exercises.insert(ex.id.clone());
                    }
                    valid_chapters.insert(ch.slug.clone());
                    published_order.push(ch.slug.clone());

                    let summary = ChapterSummary {
                        slug: ch.slug.clone(),
                        number: ch.number.clone(),
                        module_number: m.number,
                        module_title: m.title.clone(),
                        title: ch.title.clone(),
                        subtitle: ch.subtitle.clone(),
                        published: true,
                        reading_minutes,
                        cover_image: ch.cover_image.clone(),
                        cover_width,
                        cover_height,
                        has_quiz: quiz.is_some(),
                        quiz_question_count,
                        exercises: ch.exercises.clone(),
                    };

                    chapters_by_slug.insert(
                        ch.slug.clone(),
                        ChapterPage {
                            summary: summary.clone(),
                            html_body,
                            toc,
                            quiz,
                            quiz_json,
                            prev_slug: None,
                            prev_title: None,
                            next_slug: None,
                            next_title: None,
                        },
                    );
                    ch_summaries.push(summary);
                } else {
                    ch_summaries.push(ChapterSummary {
                        slug: ch.slug,
                        number: ch.number,
                        module_number: m.number,
                        module_title: m.title.clone(),
                        title: ch.title,
                        subtitle: ch.subtitle,
                        published: false,
                        reading_minutes: 0,
                        cover_image: ch.cover_image,
                        cover_width: None,
                        cover_height: None,
                        has_quiz: false,
                        quiz_question_count: 0,
                        exercises: Vec::new(),
                    });
                }
            }

            modules.push(ModuleView {
                id: m.id,
                number: m.number,
                title: m.title,
                summary: m.summary,
                chapters: ch_summaries,
            });
        }

        // Strict integrity validation of glossary & crops against published chapters
        let mut seen_glossary_slugs = HashSet::new();
        for g in &glossary {
            if !seen_glossary_slugs.insert(g.slug.as_str()) {
                return Err(format!("Slug de glossaire dupliqué : {}", g.slug));
            }
            if !valid_chapters.contains(&g.chapter_slug) {
                return Err(format!(
                    "Entrée glossaire '{}' pointe vers un chapitre invalide : {}",
                    g.term, g.chapter_slug
                ));
            }
        }

        let mut seen_crop_slugs = HashSet::new();
        for c in &crops {
            if !seen_crop_slugs.insert(c.slug.as_str()) {
                return Err(format!("Slug de légume dupliqué : {}", c.slug));
            }
            if !valid_chapters.contains(&c.chapter_slug) {
                return Err(format!(
                    "Fiche légume '{}' pointe vers un chapitre invalide : {}",
                    c.name, c.chapter_slug
                ));
            }
        }

        let mut seen_diag_cats = HashSet::new();
        for cat in &diagnostics_categories {
            if !seen_diag_cats.insert(cat.id.as_str()) {
                return Err(format!("Catégorie diagnostic dupliquée : {}", cat.id));
            }
        }
        let mut seen_diag_cases = HashSet::new();
        for d in &diagnostics_cases {
            if !seen_diag_cases.insert(d.id.as_str()) {
                return Err(format!("Cas de diagnostic dupliqué : {}", d.id));
            }
            if !seen_diag_cats.contains(d.category.as_str()) {
                return Err(format!(
                    "Cas diagnostic '{}' référence une catégorie inconnue : {}",
                    d.id, d.category
                ));
            }
            if !valid_chapters.contains(&d.chapter_slug) {
                return Err(format!(
                    "Cas diagnostic '{}' pointe vers un chapitre invalide : {}",
                    d.id, d.chapter_slug
                ));
            }
        }

        // Link previous / next published chapters.
        for i in 0..published_order.len() {
            let prev = if i > 0 {
                let s = &published_order[i - 1];
                chapters_by_slug
                    .get(s)
                    .map(|c| (s.clone(), c.summary.title.clone()))
            } else {
                None
            };
            let next = if i + 1 < published_order.len() {
                let s = &published_order[i + 1];
                chapters_by_slug
                    .get(s)
                    .map(|c| (s.clone(), c.summary.title.clone()))
            } else {
                None
            };

            if let Some(ch) = chapters_by_slug.get_mut(&published_order[i]) {
                if let Some((ps, pt)) = prev {
                    ch.prev_slug = Some(ps);
                    ch.prev_title = Some(pt);
                }
                if let Some((ns, nt)) = next {
                    ch.next_slug = Some(ns);
                    ch.next_title = Some(nt);
                }
            }
        }

        let dashboard_chapters: Vec<serde_json::Value> = published_order
            .iter()
            .filter_map(|slug| chapters_by_slug.get(slug))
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
        let dashboard_catalog_json = escape_json_for_script(
            &serde_json::to_string(&dashboard_chapters).unwrap_or_else(|_| "[]".into()),
        );

        // Full cross-chapter revision question bank for /carnet "Révision express"
        let mut revision_bank: Vec<serde_json::Value> = Vec::new();
        for slug in &published_order {
            if let Some(ch) = chapters_by_slug.get(slug) {
                if let Some(quiz) = &ch.quiz {
                    for q in &quiz.questions {
                        if let Ok(mut val) = serde_json::to_value(q) {
                            if let Some(obj) = val.as_object_mut() {
                                obj.insert(
                                    "chapter_slug".into(),
                                    serde_json::json!(ch.summary.slug),
                                );
                                obj.insert(
                                    "chapter_number".into(),
                                    serde_json::json!(ch.summary.number),
                                );
                                obj.insert(
                                    "chapter_title".into(),
                                    serde_json::json!(ch.summary.title),
                                );
                            }
                            revision_bank.push(val);
                        }
                    }
                }
            }
        }
        let revision_bank_json = escape_json_for_script(
            &serde_json::to_string(&revision_bank).unwrap_or_else(|_| "[]".into()),
        );

        // Global instant search index (chapters, H2 sections, glossary terms, crops, memo sheets)
        let mut search_items: Vec<serde_json::Value> = Vec::new();
        for slug in &published_order {
            if let Some(ch) = chapters_by_slug.get(slug) {
                search_items.push(serde_json::json!({
                    "kind": "chapitre",
                    "badge": format!("Chapitre {}", ch.summary.number),
                    "title": ch.summary.title,
                    "snippet": ch.summary.subtitle,
                    "url": format!("/cours/{}", ch.summary.slug),
                    "keywords": format!("{} {}", ch.summary.module_title, ch.summary.subtitle),
                }));
                for item in &ch.toc {
                    search_items.push(serde_json::json!({
                        "kind": "section",
                        "badge": format!("Ch. {} · Section", ch.summary.number),
                        "title": item.text,
                        "snippet": ch.summary.title,
                        "url": format!("/cours/{}#{}", ch.summary.slug, item.id),
                        "keywords": ch.summary.title,
                    }));
                }
            }
        }
        for g in &glossary {
            search_items.push(serde_json::json!({
                "kind": "glossaire",
                "badge": format!("Glossaire · {}", g.category_label),
                "title": g.term,
                "snippet": g.definition,
                "url": format!("/glossaire#terme-{}", g.slug),
                "keywords": g.aliases.join(" "),
            }));
        }
        for c in &crops {
            search_items.push(serde_json::json!({
                "kind": "legume",
                "badge": format!("Légume · {}", c.family),
                "title": c.name,
                "snippet": format!("{} — {} · {}", c.mode, c.spacing, c.key_gesture),
                "url": format!("/legumes#legume-{}", c.slug),
                "keywords": format!("{} {} {} {}", c.family, c.companions.join(" "), c.main_issue, c.storage_tip),
            }));
        }
        for (idx, title, desc) in [
            (
                1,
                "Fiche 1 : Les 7 grandes familles & rotation 4 ans",
                "Solanacées, Cucurbitacées, Apiacées, Alliacées, Amaranthacées, Brassicacées, Fabacées",
            ),
            (
                2,
                "Fiche 2 : Repères de semis (profondeur, T°, levée)",
                "Profondeur de semis, température du sol, durée de levée et espacement final",
            ),
            (
                3,
                "Fiche 3 : Paillis vivants & rapport C/N",
                "Paille, foin, feuilles mortes, BRF, tontes séchées et arrosage",
            ),
            (
                4,
                "Fiche 4 : Calendrier mémo de première année par climat",
                "Printemps, été, automne-hiver adaptés selon votre zone climatique",
            ),
            (
                5,
                "Fiche 5 : Diagnostic rapide auxiliaires, ravageurs & maladies",
                "Coccinelle, mildiou, alternariose, oïdium, cul noir, altises",
            ),
            (
                6,
                "Fiche 6 : Repiquage, abris froids & conservation d'hiver",
                "Profondeur de repiquage, P17, châssis froid, mini-tunnel, courges, pommes de terre",
            ),
        ] {
            search_items.push(serde_json::json!({
                "kind": "fiche",
                "badge": "Fiche imprimable",
                "title": title,
                "snippet": desc,
                "url": format!("/fiches#fiche-{idx}"),
                "keywords": desc,
            }));
        }
        for d in &diagnostics_cases {
            search_items.push(serde_json::json!({
                "kind": "diagnostic",
                "badge": format!("SOS · {}", d.kind_label),
                "title": d.diagnosis,
                "snippet": format!("{} — {}", d.symptom, d.action_now),
                "url": format!("/diagnostic#cas-{}", d.id),
                "keywords": format!("{} {} {}", d.symptom, d.cause, d.prevention),
            }));
        }
        let search_index_json =
            serde_json::to_string(&search_items).unwrap_or_else(|_| "[]".into());
        let crops_json =
            escape_json_for_script(&serde_json::to_string(&crops).unwrap_or_else(|_| "[]".into()));
        let climates_json = escape_json_for_script(
            &serde_json::to_string(&climates).unwrap_or_else(|_| "[]".into()),
        );

        Ok(Self {
            title: manifest.title,
            subtitle: manifest.subtitle,
            modules,
            chapters_by_slug,
            published_order,
            valid_chapters,
            valid_exercises,
            referenced_images,
            glossary,
            crops,
            climates,
            diagnostics_categories,
            diagnostics_cases,
            dashboard_catalog_json,
            revision_bank_json,
            search_index_json,
            crops_json,
            climates_json,
        })
    }

    pub fn published_chapters(&self) -> Vec<&ChapterPage> {
        self.published_order
            .iter()
            .filter_map(|slug| self.chapters_by_slug.get(slug))
            .collect()
    }
}

fn escape_html(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#x27;")
}

fn slugify(text: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in text.chars() {
        let lower = match ch {
            'à' | 'â' | 'ä' | 'À' | 'Â' | 'Ä' => 'a',
            'é' | 'è' | 'ê' | 'ë' | 'É' | 'È' | 'Ê' | 'Ë' => 'e',
            'î' | 'ï' | 'Î' | 'Ï' => 'i',
            'ô' | 'ö' | 'Ô' | 'Ö' => 'o',
            'ù' | 'û' | 'ü' | 'Ù' | 'Û' | 'Ü' => 'u',
            'ç' | 'Ç' => 'c',
            'œ' | 'Œ' => 'o',
            other => other.to_ascii_lowercase(),
        };
        if lower.is_ascii_alphanumeric() {
            out.push(lower);
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    out.trim_end_matches('-').to_string()
}

fn markdown_to_html(md: &str) -> String {
    let mut opts = Options::empty();
    opts.insert(Options::ENABLE_TABLES);
    opts.insert(Options::ENABLE_STRIKETHROUGH);
    opts.insert(Options::ENABLE_SMART_PUNCTUATION);
    let parser = Parser::new_ext(md, opts);
    let mut html_out = String::new();
    html::push_html(&mut html_out, parser);
    html_out
}

/// Converts chapter Markdown with custom callouts, figures, SVGs and interactive JS widgets,
/// strictly validating that every referenced image, SVG, and widget actually exists.
fn render_chapter_markdown(
    raw: &str,
    chapter_slug: &str,
    declared_widgets: &HashSet<&str>,
) -> Result<(String, Vec<TocItem>, usize, Vec<String>), String> {
    let words = raw.split_whitespace().count();
    let reading_minutes = ((words as f64) / 190.0).ceil().max(1.0) as usize;

    let mut preprocessed = String::with_capacity(raw.len() + 1024);
    let mut post_replacements: Vec<(String, String)> = Vec::new();
    let mut chapter_images: Vec<String> = Vec::new();
    let mut lines = raw.lines().peekable();
    let mut toc = Vec::new();
    let mut seen_ids: HashMap<String, usize> = HashMap::new();
    let mut in_code_fence = false;

    while let Some(line) = lines.next() {
        let trimmed = line.trim();

        if trimmed.starts_with("```") {
            in_code_fence = !in_code_fence;
            preprocessed.push_str(line);
            preprocessed.push('\n');
            continue;
        }

        if in_code_fence {
            preprocessed.push_str(line);
            preprocessed.push('\n');
            continue;
        }

        // Callout block: :::retenir Titre ... :::
        if let Some(rest) = trimmed.strip_prefix(":::") {
            let rest = rest.trim();
            if !rest.is_empty() {
                let mut parts = rest.splitn(2, char::is_whitespace);
                let kind_raw = parts.next().unwrap_or("retenir");
                let title = parts.next().unwrap_or("").trim();
                let (kind_class, default_title, icon) = match kind_raw {
                    "terrain" => ("callout-terrain", "Sur le terrain", "🌱"),
                    "attention" => ("callout-attention", "Erreur fréquente", "⚠"),
                    _ => ("callout-retenir", "À retenir", "✦"),
                };
                let heading = if title.is_empty() {
                    default_title
                } else {
                    title
                };

                let mut body = String::new();
                for inner in lines.by_ref() {
                    if inner.trim() == ":::" {
                        break;
                    }
                    body.push_str(inner);
                    body.push('\n');
                }
                let inner_html = markdown_to_html(&body);
                let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
                post_replacements.push((
                    format!("<p>{token}</p>"),
                    format!(
                        "<aside class=\"callout {kind_class}\"><div class=\"callout-title\"><span class=\"callout-icon\" aria-hidden=\"true\">{icon}</span> {}</div><div class=\"callout-body\">{inner_html}</div></aside>",
                        escape_html(heading)
                    ),
                ));
                preprocessed.push_str(&format!("\n{token}\n\n"));
                continue;
            }
        }

        // Botanical figure directive: {{figure:file.webp|Caption|Alt}}
        if let Some(inner) = trimmed
            .strip_prefix("{{figure:")
            .and_then(|s| s.strip_suffix("}}"))
        {
            let parts: Vec<&str> = inner.split('|').collect();
            let file = parts.first().copied().unwrap_or("").trim();
            if file.is_empty() || !asset_exists(&format!("img/{file}")) {
                return Err(format!(
                    "Illustration introuvable dans le chapitre {chapter_slug} : static/img/{file}"
                ));
            }
            chapter_images.push(file.to_string());
            let caption = parts.get(1).copied().unwrap_or("").trim();
            let alt = parts.get(2).copied().unwrap_or(caption).trim();
            let dims_attr = webp_dimensions(file)
                .map(|(w, h)| format!(" width=\"{w}\" height=\"{h}\""))
                .unwrap_or_default();
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((
                format!("<p>{token}</p>"),
                format!(
                    "<figure class=\"plate-figure\"><img src=\"/static/img/{}\" alt=\"{}\"{dims_attr} loading=\"lazy\" decoding=\"async\"><figcaption>{}</figcaption></figure>",
                    escape_html(file),
                    escape_html(alt),
                    escape_html(caption)
                ),
            ));
            preprocessed.push_str(&format!("\n{token}\n\n"));
            continue;
        }

        // Crisp SVG diagram directive: {{svg:id}}
        if let Some(id) = trimmed
            .strip_prefix("{{svg:")
            .and_then(|s| s.strip_suffix("}}"))
        {
            let id_clean = id.trim();
            let Some(svg_html) = render_svg(id_clean) else {
                return Err(format!(
                    "Schéma SVG inconnu dans le chapitre {chapter_slug} : {id_clean}"
                ));
            };
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((format!("<p>{token}</p>"), svg_html.to_string()));
            preprocessed.push_str(&format!("\n{token}\n\n"));
            continue;
        }

        // Interactive JS widget directive: {{widget:id|Title}}
        if let Some(inner) = trimmed
            .strip_prefix("{{widget:")
            .and_then(|s| s.strip_suffix("}}"))
        {
            let parts: Vec<&str> = inner.split('|').collect();
            let id = parts.first().copied().unwrap_or("").trim();
            if !declared_widgets.contains(id) {
                return Err(format!(
                    "Widget '{id}' utilisé dans le chapitre {chapter_slug} mais non déclaré dans content/course.toml"
                ));
            }
            let title = parts.get(1).copied().unwrap_or("Atelier interactif").trim();
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((
                format!("<p>{token}</p>"),
                format!(
                    "<section class=\"interactive-lab\" id=\"lab-{id}\" data-widget=\"{id}\" aria-label=\"{title_esc}\"><noscript><p>Activez JavaScript pour utiliser l'atelier interactif « {title_esc} ».</p></noscript></section>",
                    id = escape_html(id),
                    title_esc = escape_html(title)
                ),
            ));
            preprocessed.push_str(&format!("\n{token}\n\n"));
            continue;
        }

        // Track H2 headings for automatic table of contents + unique anchor IDs.
        if let Some(h2_text) = trimmed.strip_prefix("## ") {
            let clean_title = h2_text.trim();
            let base_id = slugify(clean_title);
            let count = seen_ids.entry(base_id.clone()).or_insert(0);
            *count += 1;
            let id = if *count == 1 {
                base_id
            } else {
                format!("{base_id}-{count}")
            };
            toc.push(TocItem {
                id: id.clone(),
                text: clean_title.to_string(),
            });
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((
                format!("<p>{token}</p>"),
                format!(
                    "<h2 id=\"{}\">{}</h2>",
                    escape_html(&id),
                    escape_html(clean_title)
                ),
            ));
            preprocessed.push_str(&format!("\n{token}\n\n"));
            continue;
        }

        preprocessed.push_str(line);
        preprocessed.push('\n');
    }

    let mut html_body = markdown_to_html(&preprocessed);
    for (needle, replacement) in post_replacements {
        html_body = html_body.replace(&needle, &replacement);
    }
    Ok((html_body, toc, reading_minutes, chapter_images))
}

/// Enhances the first prose occurrence of glossary terms in a chapter with accessible inline
/// definition buttons, strictly skipping tags, links, headings, SVGs, figures, and code blocks.
fn annotate_inline_glossary(html: &str, chapter_slug: &str, glossary: &[GlossaryEntry]) -> String {
    // Build candidate (pattern, entry) pairs prioritizing terms belonging to this chapter.
    let mut ordered_entries: Vec<&GlossaryEntry> = glossary.iter().collect();
    ordered_entries.sort_by_key(|g| if g.chapter_slug == chapter_slug { 0 } else { 1 });

    let mut candidates: Vec<(String, &GlossaryEntry)> = Vec::new();
    for entry in ordered_entries {
        let base = entry
            .term
            .split('(')
            .next()
            .unwrap_or(&entry.term)
            .trim()
            .to_string();
        if base.chars().count() >= 4 {
            candidates.push((base, entry));
        }
        for alias in &entry.aliases {
            let a = alias.trim();
            if a.chars().count() >= 3 {
                candidates.push((a.to_string(), entry));
            }
        }
    }

    let mut annotated_slugs: HashSet<&str> = HashSet::new();
    let max_terms_per_chapter = 14usize;

    // Walk HTML segments: only rewrite text nodes when outside forbidden parent tags.
    let mut out = String::with_capacity(html.len() + 1024);
    let mut skip_depth: usize = 0;
    let mut i = 0;
    let bytes = html.as_bytes();

    while i < bytes.len() {
        if bytes[i] == b'<' {
            let start = i;
            while i < bytes.len() && bytes[i] != b'>' {
                i += 1;
            }
            if i < bytes.len() {
                i += 1;
            }
            let tag = &html[start..i];
            let lower = tag.to_ascii_lowercase();
            let is_closing = lower.starts_with("</");
            let tag_name = lower
                .trim_start_matches("</")
                .trim_start_matches('<')
                .split(|c: char| c.is_whitespace() || c == '>' || c == '/')
                .next()
                .unwrap_or("");
            let is_skip_tag = matches!(
                tag_name,
                "a" | "h1"
                    | "h2"
                    | "h3"
                    | "h4"
                    | "code"
                    | "pre"
                    | "svg"
                    | "figure"
                    | "button"
                    | "script"
            );
            let self_closing = lower.ends_with("/>");
            if is_skip_tag && !self_closing {
                if is_closing {
                    skip_depth = skip_depth.saturating_sub(1);
                } else {
                    skip_depth += 1;
                }
            }
            out.push_str(tag);
        } else {
            let start = i;
            while i < bytes.len() && bytes[i] != b'<' {
                i += 1;
            }
            let text = &html[start..i];
            if skip_depth > 0 || annotated_slugs.len() >= max_terms_per_chapter {
                out.push_str(text);
            } else {
                out.push_str(&replace_glossary_in_text(
                    text,
                    &candidates,
                    &mut annotated_slugs,
                    max_terms_per_chapter,
                ));
            }
        }
    }
    out
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '-'
}

fn replace_glossary_in_text<'a>(
    text: &str,
    candidates: &[(String, &'a GlossaryEntry)],
    annotated_slugs: &mut HashSet<&'a str>,
    limit: usize,
) -> String {
    if text.trim().is_empty() {
        return text.to_string();
    }
    let lower_text = text.to_lowercase();
    // Guard: ensure char-length alignment between lower_text and text (true for standard French).
    if lower_text.len() != text.len() {
        return text.to_string();
    }

    for (pattern, entry) in candidates {
        if annotated_slugs.len() >= limit {
            break;
        }
        if annotated_slugs.contains(entry.slug.as_str()) {
            continue;
        }
        let lower_pat = pattern.to_lowercase();
        if lower_pat.len() != pattern.len() || lower_pat.is_empty() {
            continue;
        }
        let mut search_from = 0;
        while let Some(rel_idx) = lower_text[search_from..].find(&lower_pat) {
            let start = search_from + rel_idx;
            let end = start + lower_pat.len();
            if !text.is_char_boundary(start) || !text.is_char_boundary(end) {
                break;
            }
            let before_ok = text[..start]
                .chars()
                .next_back()
                .map(|c| !is_word_char(c))
                .unwrap_or(true);
            let after_ok = text[end..]
                .chars()
                .next()
                .map(|c| !is_word_char(c))
                .unwrap_or(true);
            if before_ok && after_ok {
                annotated_slugs.insert(entry.slug.as_str());
                let matched = &text[start..end];
                let btn = format!(
                    "<button type=\"button\" class=\"glossary-inline-term\" data-glossary-slug=\"{}\" data-glossary-term=\"{}\" data-glossary-def=\"{}\" data-glossary-chapter=\"{}\" data-glossary-ch-num=\"{}\">{}</button>",
                    escape_html(&entry.slug),
                    escape_html(&entry.term),
                    escape_html(&entry.definition),
                    escape_html(&entry.chapter_slug),
                    escape_html(&entry.chapter_number),
                    matched
                );
                let mut result = String::with_capacity(text.len() + btn.len());
                result.push_str(&text[..start]);
                result.push_str(&btn);
                // Recursively scan the remainder of the text node for other terms
                result.push_str(&replace_glossary_in_text(
                    &text[end..],
                    candidates,
                    annotated_slugs,
                    limit,
                ));
                return result;
            }
            search_from = end;
        }
    }

    text.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugify_handles_french_accents() {
        assert_eq!(
            slugify("Pourquoi ne pas retourner la terre ?"),
            "pourquoi-ne-pas-retourner-la-terre"
        );
        assert_eq!(
            slugify("L'aération à la grelinette"),
            "l-aeration-a-la-grelinette"
        );
    }
}
