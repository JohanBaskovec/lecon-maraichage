use crate::assets::{asset_exists, asset_url, webp_dimensions};
use crate::diagrams::lookup_diagram;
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
    #[serde(default)]
    pub mission: Option<FieldMission>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExerciseMeta {
    pub id: String,
    pub title: String,
    pub script: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FieldMission {
    pub title: String,
    pub duration: String,
    pub steps: Vec<String>,
    #[serde(default)]
    pub log_action: String,
    #[serde(default)]
    pub log_crop: String,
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
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(default)]
    pub initial_letter: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CropLink {
    pub label: String,
    #[serde(default)]
    pub slug: String,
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
    #[serde(default)]
    pub autumn_shift_months: i32,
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
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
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
    #[serde(default)]
    pub companions_reason: String,
    pub avoid: Vec<String>,
    #[serde(default)]
    pub avoid_reason: String,
    pub key_gesture: String,
    pub main_issue: String,
    pub harvest_tip: String,
    pub storage_tip: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(skip)]
    pub companion_links: Vec<CropLink>,
    #[serde(skip)]
    pub avoid_links: Vec<CropLink>,
    #[serde(skip)]
    pub key_gesture_html: String,
    #[serde(skip)]
    pub main_issue_html: String,
    #[serde(skip)]
    pub harvest_tip_html: String,
    #[serde(skip)]
    pub storage_tip_html: String,
    #[serde(skip)]
    pub companions_reason_html: String,
    #[serde(skip)]
    pub avoid_reason_html: String,
}

#[derive(Debug, Clone, Deserialize)]
struct FruitsManifest {
    pub fruits: Vec<FruitEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FruitEntry {
    pub slug: String,
    pub name: String,
    pub latin_name: String,
    pub family: String,
    pub category: String,
    pub category_label: String,
    pub pollination: String,
    pub pollination_label: String,
    pub difficulty: String,
    pub scale: String,
    pub scale_label: String,
    pub hardiness_min: i32,
    pub hardiness_label: String,
    pub soil_ph: String,
    pub soil_need: String,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    pub plant_months: Vec<u8>,
    #[serde(default)]
    pub prune_months: Vec<u8>,
    pub harvest_months: Vec<u8>,
    pub summary: String,
    pub rootstock_form: String,
    pub spacing: String,
    pub sun_hours: String,
    pub water_need: String,
    pub fruiting_delay: String,
    pub yield_estimate: String,
    pub key_gesture: String,
    pub main_issue: String,
    pub harvest_tip: String,
    pub storage_tip: String,
    pub companions: Vec<String>,
    #[serde(default)]
    pub companions_reason: String,
    pub avoid: Vec<String>,
    #[serde(default)]
    pub avoid_reason: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(skip)]
    pub companion_links: Vec<CropLink>,
    #[serde(skip)]
    pub key_gesture_html: String,
    #[serde(skip)]
    pub main_issue_html: String,
    #[serde(skip)]
    pub harvest_tip_html: String,
    #[serde(skip)]
    pub storage_tip_html: String,
    #[serde(skip)]
    pub companions_reason_html: String,
    #[serde(skip)]
    pub avoid_reason_html: String,
}

#[derive(Debug, Clone, Deserialize)]
struct AnimalsManifest {
    pub animals: Vec<AnimalEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnimalEntry {
    pub slug: String,
    pub name: String,
    pub latin_name: String,
    pub category: String,
    pub category_label: String,
    pub origin: String,
    pub difficulty: String,
    pub scale: String,
    pub scale_label: String,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    pub active_months: Vec<u8>,
    #[serde(default)]
    pub peak_months: Vec<u8>,
    #[serde(default)]
    pub rest_months: Vec<u8>,
    pub role_summary: String,
    pub space_need: String,
    pub social_need: String,
    pub diet: String,
    pub housing: String,
    pub manure_or_service: String,
    pub production: String,
    pub regulation: String,
    pub key_gesture: String,
    pub vigilance: String,
    pub garden_synergy: String,
    pub companions: Vec<String>,
    #[serde(default)]
    pub companions_reason: String,
    pub avoid: Vec<String>,
    #[serde(default)]
    pub avoid_reason: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(skip)]
    pub companion_links: Vec<CropLink>,
    #[serde(skip)]
    pub key_gesture_html: String,
    #[serde(skip)]
    pub vigilance_html: String,
    #[serde(skip)]
    pub garden_synergy_html: String,
    #[serde(skip)]
    pub regulation_html: String,
    #[serde(skip)]
    pub companions_reason_html: String,
    #[serde(skip)]
    pub avoid_reason_html: String,
}

#[derive(Debug, Clone, Deserialize)]
struct WildPlantsManifest {
    pub wild_plants: Vec<WildPlantEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WildPlantEntry {
    pub slug: String,
    pub name: String,
    pub latin_name: String,
    pub family: String,
    pub category: String,
    pub category_label: String,
    pub edibility: String,
    pub edibility_label: String,
    pub difficulty: String,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    pub harvest_months: Vec<u8>,
    #[serde(default)]
    pub flower_months: Vec<u8>,
    pub parts_used: String,
    pub habitat: String,
    pub identification: String,
    pub uses: String,
    pub preparation: String,
    pub toxic_lookalikes: Vec<String>,
    pub safety_warning: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(skip)]
    pub identification_html: String,
    #[serde(skip)]
    pub uses_html: String,
    #[serde(skip)]
    pub preparation_html: String,
    #[serde(skip)]
    pub safety_warning_html: String,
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
    #[serde(default)]
    pub plants: Vec<String>,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    #[serde(default)]
    pub quick_check: String,
    pub symptom: String,
    pub kind: String,
    pub kind_label: String,
    pub diagnosis: String,
    pub cause: String,
    pub action_now: String,
    pub prevention: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(skip)]
    pub symptom_html: String,
    #[serde(skip)]
    pub quick_check_html: String,
    #[serde(skip)]
    pub cause_html: String,
    #[serde(skip)]
    pub action_now_html: String,
    #[serde(skip)]
    pub prevention_html: String,
}

#[derive(Debug, Clone, Deserialize)]
struct CalendarManifest {
    pub months: Vec<MonthGuide>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonthGuide {
    pub number: u8,
    pub name: String,
    pub season: String,
    pub headline: String,
    pub summary: String,
    pub tasks: Vec<String>,
    pub chapter_slug: String,
    pub chapter_number: String,
}

#[derive(Debug, Clone, Deserialize)]
struct SheetsManifest {
    pub sheets: Vec<MemoSheet>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoSheet {
    pub number: usize,
    pub id: String,
    pub title: String,
    pub search_summary: String,
    pub kind: String,
    #[serde(default)]
    pub columns: Vec<String>,
    #[serde(default)]
    pub rows: Vec<Vec<String>>,
    pub tip_label: String,
    pub tip: String,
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
        #[serde(default, skip_serializing_if = "Option::is_none")]
        image: Option<String>,
        options: Vec<String>,
        correct_index: usize,
        explanation: String,
    },
    Boolean {
        id: String,
        prompt: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        image: Option<String>,
        answer: bool,
        explanation: String,
    },
    Order {
        id: String,
        prompt: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        image: Option<String>,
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

    pub fn image(&self) -> Option<&str> {
        match self {
            QuizQuestion::Choice { image, .. }
            | QuizQuestion::Boolean { image, .. }
            | QuizQuestion::Order { image, .. } => image.as_deref(),
        }
    }

    /// Authoritative server-side grading for a single submitted answer JSON value.
    pub fn grade(&self, answer: &serde_json::Value) -> bool {
        match self {
            QuizQuestion::Choice { correct_index, .. } => answer
                .as_u64()
                .map(|v| v as usize == *correct_index)
                .unwrap_or(false),
            QuizQuestion::Boolean {
                answer: expected, ..
            } => answer.as_bool().map(|v| v == *expected).unwrap_or(false),
            QuizQuestion::Order { steps, .. } => answer
                .as_array()
                .map(|arr| {
                    arr.len() == steps.len()
                        && arr
                            .iter()
                            .enumerate()
                            .all(|(i, v)| v.as_u64() == Some(i as u64))
                })
                .unwrap_or(false),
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
    pub cover_image_url: Option<String>,
    pub cover_width: Option<u32>,
    pub cover_height: Option<u32>,
    pub has_quiz: bool,
    pub quiz_question_count: usize,
    pub exercises: Vec<ExerciseMeta>,
    pub mission: Option<FieldMission>,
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
    pub fruits: Vec<FruitEntry>,
    pub animals: Vec<AnimalEntry>,
    pub wild_plants: Vec<WildPlantEntry>,
    pub climates: Vec<ClimateZone>,
    pub diagnostics_categories: Vec<DiagnosticCategory>,
    pub diagnostics_cases: Vec<DiagnosticCase>,
    pub calendar_months: Vec<MonthGuide>,
    pub sheets: Vec<MemoSheet>,
    pub dashboard_catalog_json: String,
    pub revision_bank_json: String,
    pub search_index_json: String,
    pub crops_json: String,
    pub fruits_json: String,
    pub animals_json: String,
    pub wild_plants_json: String,
    pub climates_json: String,
    pub calendar_json: String,
    pub diagnostics_json: String,
    pub offline_urls_json: String,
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
        let mut glossary = glossary_manifest.entries;

        let raw_crops = CONTENT_DIR
            .get_file("crops.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/crops.toml introuvable")?;
        let crops_manifest: CropsManifest = toml::from_str(raw_crops)
            .map_err(|e| format!("Erreur de parsing dans content/crops.toml: {e}"))?;
        let climates = crops_manifest.climates;
        let mut crops = crops_manifest.crops;

        let raw_fruits = CONTENT_DIR
            .get_file("fruits.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/fruits.toml introuvable")?;
        let fruits_manifest: FruitsManifest = toml::from_str(raw_fruits)
            .map_err(|e| format!("Erreur de parsing dans content/fruits.toml: {e}"))?;
        let mut fruits = fruits_manifest.fruits;

        let raw_animals = CONTENT_DIR
            .get_file("animals.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/animals.toml introuvable")?;
        let animals_manifest: AnimalsManifest = toml::from_str(raw_animals)
            .map_err(|e| format!("Erreur de parsing dans content/animals.toml: {e}"))?;
        let mut animals = animals_manifest.animals;

        let raw_wild_plants = CONTENT_DIR
            .get_file("wild_plants.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/wild_plants.toml introuvable")?;
        let wild_plants_manifest: WildPlantsManifest = toml::from_str(raw_wild_plants)
            .map_err(|e| format!("Erreur de parsing dans content/wild_plants.toml: {e}"))?;
        let mut wild_plants = wild_plants_manifest.wild_plants;

        let raw_diagnostics = CONTENT_DIR
            .get_file("diagnostics.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/diagnostics.toml introuvable")?;
        let diagnostics_manifest: DiagnosticsManifest = toml::from_str(raw_diagnostics)
            .map_err(|e| format!("Erreur de parsing dans content/diagnostics.toml: {e}"))?;
        let diagnostics_categories = diagnostics_manifest.categories;
        let mut diagnostics_cases = diagnostics_manifest.cases;

        let raw_calendar = CONTENT_DIR
            .get_file("calendar.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/calendar.toml introuvable")?;
        let calendar_manifest: CalendarManifest = toml::from_str(raw_calendar)
            .map_err(|e| format!("Erreur de parsing dans content/calendar.toml: {e}"))?;
        let calendar_months = calendar_manifest.months;

        let raw_sheets = CONTENT_DIR
            .get_file("sheets.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/sheets.toml introuvable")?;
        let sheets_manifest: SheetsManifest = toml::from_str(raw_sheets)
            .map_err(|e| format!("Erreur de parsing dans content/sheets.toml: {e}"))?;
        let sheets = sheets_manifest.sheets;

        let mut modules = Vec::new();
        let mut chapters_by_slug = HashMap::new();
        let mut published_order = Vec::new();
        let mut valid_chapters = HashSet::new();
        let mut valid_exercises = HashSet::new();
        let mut referenced_images = HashSet::new();
        let mut chapter_raw_markdowns: Vec<(String, String)> = Vec::new();
        referenced_images.insert("hero-potager.webp".to_string());
        for img in [
            "science-ions-charges.webp",
            "science-echelle-ph.webp",
            "science-humus-compost.webp",
            "science-roche-silice.webp",
            "science-molecules-plante.webp",
            "science-capillarite-osmose.webp",
            "schema-unites-jardinier.webp",
            "geste-semer-trois-modes.webp",
            "geste-plomber-capillarite.webp",
            "geste-eclaircir-ciseaux.webp",
            "geste-repiquer-profondeur.webp",
            "geste-sarcler-vs-biner.webp",
            "geste-butter-butte.webp",
            "geste-pincer-gourmand.webp",
            "geste-terreau-semis-vs-universel.webp",
            "geste-demarrer-petit-planches.webp",
            "carence-azote-feuilles.webp",
            "carence-fer-chlorose.webp",
            "carence-phosphore-pourpre.webp",
            "carence-potassium-bordures.webp",
            "carence-calcium-cul-noir.webp",
            "atelier-microclimats-terrain.webp",
            "repiquage-tomate.webp",
            "repiquage-laitue.webp",
            "repiquage-poireau.webp",
            "repiquage-chou.webp",
            "repiquage-fraisier.webp",
            "atelier-plante-graine.webp",
            "atelier-plante-noye.webp",
            "atelier-plante-file.webp",
            "atelier-plante-carence.webp",
            "atelier-plante-floraison.webp",
            "atelier-compost-vert.webp",
            "atelier-compost-brun.webp",
            "atelier-compost-ideal.webp",
            "atelier-godet-trapu.webp",
            "atelier-godet-file.webp",
            "atelier-godet-fonte.webp",
            "atelier-arrosage-sec.webp",
            "atelier-arrosage-fin.webp",
            "atelier-arrosage-paille.webp",
        ] {
            referenced_images.insert(img.to_string());
        }

        // Resolve and validate glossary images before chapter rendering so inline tooltips inherit fingerprinted URLs.
        for g in &mut glossary {
            if !g.image.is_empty() {
                let img_path = format!("img/{}", g.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour le terme glossaire '{}' : static/{img_path}",
                        g.term
                    ));
                }
                g.image_url = asset_url(&img_path);
                referenced_images.insert(g.image.clone());
            }
            g.initial_letter = slugify(&g.term)
                .chars()
                .find(|c| c.is_ascii_alphabetic())
                .map(|c| c.to_ascii_uppercase().to_string())
                .unwrap_or_else(|| "#".to_string());
        }
        glossary.sort_by_key(|g| slugify(&g.term));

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
                    chapter_raw_markdowns.push((ch.slug.clone(), md_raw.to_string()));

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
                    let (cover_image_url, cover_width, cover_height) =
                        if let Some(cov) = ch.cover_image.as_deref() {
                            let img_path = format!("img/{cov}");
                            if !asset_exists(&img_path) {
                                return Err(format!(
                                    "Image de couverture introuvable pour {}: static/{img_path}",
                                    ch.slug
                                ));
                            }
                            referenced_images.insert(cov.to_string());
                            let url = asset_url(&img_path);
                            match webp_dimensions(cov) {
                                Some((w, h)) => (Some(url), Some(w), Some(h)),
                                None => (Some(url), None, None),
                            }
                        } else {
                            (None, None, None)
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
                        for q in &parsed.questions {
                            if let Some(img) = q.image() {
                                if !asset_exists(&format!("img/{img}")) {
                                    return Err(format!(
                                        "Image de quiz introuvable dans {quiz_rel} ({}): static/img/{img}",
                                        q.id()
                                    ));
                                }
                                referenced_images.insert(img.to_string());
                            }
                        }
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
                        cover_image_url,
                        cover_width,
                        cover_height,
                        has_quiz: quiz.is_some(),
                        quiz_question_count,
                        exercises: ch.exercises.clone(),
                        mission: ch.mission.clone(),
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
                        cover_image_url: None,
                        cover_width: None,
                        cover_height: None,
                        has_quiz: false,
                        quiz_question_count: 0,
                        exercises: Vec::new(),
                        mission: None,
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
        for c in &mut crops {
            if !seen_crop_slugs.insert(c.slug.clone()) {
                return Err(format!("Slug de légume dupliqué : {}", c.slug));
            }
            if !valid_chapters.contains(&c.chapter_slug) {
                return Err(format!(
                    "Fiche légume '{}' pointe vers un chapitre invalide : {}",
                    c.name, c.chapter_slug
                ));
            }
            if !c.image.is_empty() {
                let img_path = format!("img/{}", c.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour le légume '{}' : static/{img_path}",
                        c.name
                    ));
                }
                c.image_url = asset_url(&img_path);
                referenced_images.insert(c.image.clone());
            }
        }

        // Resolve clickable links for companions/avoid and annotate inline glossary tooltips on crop cards
        for c in &mut crops {
            c.companion_links = c
                .companions
                .iter()
                .map(|label| CropLink {
                    label: label.clone(),
                    slug: resolve_crop_slug(label, &seen_crop_slugs)
                        .filter(|s| s != &c.slug)
                        .unwrap_or_default(),
                })
                .collect();
            c.avoid_links = c
                .avoid
                .iter()
                .map(|label| CropLink {
                    label: label.clone(),
                    slug: resolve_crop_slug(label, &seen_crop_slugs)
                        .filter(|s| s != &c.slug)
                        .unwrap_or_default(),
                })
                .collect();
            c.key_gesture_html =
                annotate_inline_glossary(&escape_html(&c.key_gesture), &c.chapter_slug, &glossary);
            c.main_issue_html =
                annotate_inline_glossary(&escape_html(&c.main_issue), &c.chapter_slug, &glossary);
            c.harvest_tip_html =
                annotate_inline_glossary(&escape_html(&c.harvest_tip), &c.chapter_slug, &glossary);
            c.storage_tip_html =
                annotate_inline_glossary(&escape_html(&c.storage_tip), &c.chapter_slug, &glossary);
            c.companions_reason_html = annotate_inline_glossary(
                &escape_html(&c.companions_reason),
                &c.chapter_slug,
                &glossary,
            );
            c.avoid_reason_html =
                annotate_inline_glossary(&escape_html(&c.avoid_reason), &c.chapter_slug, &glossary);
        }

        let mut seen_fruit_slugs = HashSet::new();
        for f in &mut fruits {
            if !seen_fruit_slugs.insert(f.slug.clone()) {
                return Err(format!("Slug de fruit dupliqué : {}", f.slug));
            }
            if !valid_chapters.contains(&f.chapter_slug) {
                return Err(format!(
                    "Fiche fruit '{}' pointe vers un chapitre invalide : {}",
                    f.name, f.chapter_slug
                ));
            }
            if !f.image.is_empty() {
                let img_path = format!("img/{}", f.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour le fruit '{}' : static/{img_path}",
                        f.name
                    ));
                }
                f.image_url = asset_url(&img_path);
                referenced_images.insert(f.image.clone());
            }
        }

        for f in &mut fruits {
            f.companion_links = f
                .companions
                .iter()
                .map(|label| CropLink {
                    label: label.clone(),
                    slug: resolve_fruit_slug(label, &seen_fruit_slugs)
                        .filter(|s| s != &f.slug)
                        .unwrap_or_default(),
                })
                .collect();
            f.key_gesture_html =
                annotate_inline_glossary(&escape_html(&f.key_gesture), &f.chapter_slug, &glossary);
            f.main_issue_html =
                annotate_inline_glossary(&escape_html(&f.main_issue), &f.chapter_slug, &glossary);
            f.harvest_tip_html =
                annotate_inline_glossary(&escape_html(&f.harvest_tip), &f.chapter_slug, &glossary);
            f.storage_tip_html =
                annotate_inline_glossary(&escape_html(&f.storage_tip), &f.chapter_slug, &glossary);
            f.companions_reason_html = annotate_inline_glossary(
                &escape_html(&f.companions_reason),
                &f.chapter_slug,
                &glossary,
            );
            f.avoid_reason_html =
                annotate_inline_glossary(&escape_html(&f.avoid_reason), &f.chapter_slug, &glossary);
        }

        let mut seen_animal_slugs = HashSet::new();
        for a in &mut animals {
            if !seen_animal_slugs.insert(a.slug.clone()) {
                return Err(format!("Slug d'animal dupliqué : {}", a.slug));
            }
            if !valid_chapters.contains(&a.chapter_slug) {
                return Err(format!(
                    "Fiche animal '{}' pointe vers un chapitre invalide : {}",
                    a.name, a.chapter_slug
                ));
            }
            if !a.image.is_empty() {
                let img_path = format!("img/{}", a.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour l'animal '{}' : static/{img_path}",
                        a.name
                    ));
                }
                a.image_url = asset_url(&img_path);
                referenced_images.insert(a.image.clone());
            }
        }

        for a in &mut animals {
            a.companion_links = a
                .companions
                .iter()
                .map(|label| CropLink {
                    label: label.clone(),
                    slug: resolve_animal_slug(label, &seen_animal_slugs)
                        .filter(|s| s != &a.slug)
                        .unwrap_or_default(),
                })
                .collect();
            a.key_gesture_html =
                annotate_inline_glossary(&escape_html(&a.key_gesture), &a.chapter_slug, &glossary);
            a.vigilance_html =
                annotate_inline_glossary(&escape_html(&a.vigilance), &a.chapter_slug, &glossary);
            a.garden_synergy_html = annotate_inline_glossary(
                &escape_html(&a.garden_synergy),
                &a.chapter_slug,
                &glossary,
            );
            a.regulation_html =
                annotate_inline_glossary(&escape_html(&a.regulation), &a.chapter_slug, &glossary);
            a.companions_reason_html = annotate_inline_glossary(
                &escape_html(&a.companions_reason),
                &a.chapter_slug,
                &glossary,
            );
            a.avoid_reason_html =
                annotate_inline_glossary(&escape_html(&a.avoid_reason), &a.chapter_slug, &glossary);
        }

        let mut seen_wild_slugs = HashSet::new();
        for w in &mut wild_plants {
            if !seen_wild_slugs.insert(w.slug.clone()) {
                return Err(format!("Slug de plante sauvage dupliqué : {}", w.slug));
            }
            if !valid_chapters.contains(&w.chapter_slug) {
                return Err(format!(
                    "Fiche plante sauvage '{}' pointe vers un chapitre invalide : {}",
                    w.name, w.chapter_slug
                ));
            }
            if !w.image.is_empty() {
                let img_path = format!("img/{}", w.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour la plante sauvage '{}' : static/{img_path}",
                        w.name
                    ));
                }
                w.image_url = asset_url(&img_path);
                referenced_images.insert(w.image.clone());
            }
            w.identification_html = annotate_inline_glossary(
                &escape_html(&w.identification),
                &w.chapter_slug,
                &glossary,
            );
            w.uses_html =
                annotate_inline_glossary(&escape_html(&w.uses), &w.chapter_slug, &glossary);
            w.preparation_html =
                annotate_inline_glossary(&escape_html(&w.preparation), &w.chapter_slug, &glossary);
            w.safety_warning_html = annotate_inline_glossary(
                &escape_html(&w.safety_warning),
                &w.chapter_slug,
                &glossary,
            );
        }

        let mut seen_diag_cats = HashSet::new();
        for cat in &diagnostics_categories {
            if !seen_diag_cats.insert(cat.id.as_str()) {
                return Err(format!("Catégorie diagnostic dupliquée : {}", cat.id));
            }
        }
        let mut seen_diag_cases = HashSet::new();
        for d in &mut diagnostics_cases {
            if !seen_diag_cases.insert(d.id.clone()) {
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
            if !d.image.is_empty() {
                let img_path = format!("img/{}", d.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour le cas diagnostic '{}' : static/{img_path}",
                        d.id
                    ));
                }
                d.image_url = asset_url(&img_path);
                referenced_images.insert(d.image.clone());
            }
            d.symptom_html =
                annotate_inline_glossary(&escape_html(&d.symptom), &d.chapter_slug, &glossary);
            d.quick_check_html =
                annotate_inline_glossary(&escape_html(&d.quick_check), &d.chapter_slug, &glossary);
            d.cause_html =
                annotate_inline_glossary(&escape_html(&d.cause), &d.chapter_slug, &glossary);
            d.action_now_html =
                annotate_inline_glossary(&escape_html(&d.action_now), &d.chapter_slug, &glossary);
            d.prevention_html =
                annotate_inline_glossary(&escape_html(&d.prevention), &d.chapter_slug, &glossary);
        }

        let mut seen_months = HashSet::new();
        for mg in &calendar_months {
            if !(1..=12).contains(&mg.number) || !seen_months.insert(mg.number) {
                return Err(format!(
                    "Mois invalide ou dupliqué dans calendar.toml : {}",
                    mg.number
                ));
            }
            if !valid_chapters.contains(&mg.chapter_slug) {
                return Err(format!(
                    "Mois '{}' pointe vers un chapitre invalide : {}",
                    mg.name, mg.chapter_slug
                ));
            }
        }
        if calendar_months.len() != 12 {
            return Err(format!(
                "content/calendar.toml doit contenir 12 mois (trouvé {})",
                calendar_months.len()
            ));
        }

        let mut seen_sheet_ids = HashSet::new();
        for s in &sheets {
            if !seen_sheet_ids.insert(s.id.as_str()) {
                return Err(format!("Identifiant de fiche dupliqué : {}", s.id));
            }
        }

        // Strict validation of every internal Markdown link across all published chapters.
        for (ch_slug, md_raw) in &chapter_raw_markdowns {
            validate_internal_markdown_links(
                md_raw,
                ch_slug,
                &valid_chapters,
                &seen_glossary_slugs,
                &seen_crop_slugs,
                &seen_diag_cases,
                &seen_sheet_ids,
            )?;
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
                "keywords": format!("{} {} {} {} {} {}", c.family, c.companions.join(" "), c.companions_reason, c.avoid_reason, c.main_issue, c.storage_tip),
            }));
        }
        for f in &fruits {
            search_items.push(serde_json::json!({
                "kind": "fruit",
                "badge": format!("Fruit · {}", f.category_label),
                "title": f.name,
                "snippet": format!("{} — {}", f.scale_label, f.summary),
                "url": format!("/fruits#fruit-{}", f.slug),
                "keywords": format!("{} {} {} {} {} {} {} {}", f.latin_name, f.family, f.category_label, f.pollination_label, f.hardiness_label, f.rootstock_form, f.main_issue, f.storage_tip),
            }));
        }
        for a in &animals {
            search_items.push(serde_json::json!({
                "kind": "animal",
                "badge": format!("Animal · {}", a.category_label),
                "title": a.name,
                "snippet": format!("{} — {}", a.scale_label, a.role_summary),
                "url": format!("/animaux#animal-{}", a.slug),
                "keywords": format!("{} {} {} {} {} {} {}", a.latin_name, a.category_label, a.origin, a.manure_or_service, a.production, a.regulation, a.vigilance),
            }));
        }
        for w in &wild_plants {
            search_items.push(serde_json::json!({
                "kind": "sauvage",
                "badge": format!("Plante sauvage · {}", w.category_label),
                "title": w.name,
                "snippet": format!("{} — {}", w.edibility_label, w.uses),
                "url": format!("/plantes-sauvages#sauvage-{}", w.slug),
                "keywords": format!("{} {} {} {} {} {} {}", w.latin_name, w.family, w.category_label, w.parts_used, w.identification, w.toxic_lookalikes.join(" "), w.safety_warning),
            }));
        }
        for s in &sheets {
            search_items.push(serde_json::json!({
                "kind": "fiche",
                "badge": "Fiche imprimable",
                "title": format!("Fiche {} : {}", s.number, s.title),
                "snippet": s.search_summary,
                "url": format!("/fiches#{}", s.id),
                "keywords": format!("{} {}", s.title, s.search_summary),
            }));
        }
        for mg in &calendar_months {
            search_items.push(serde_json::json!({
                "kind": "agenda",
                "badge": format!("Agenda · {}", mg.season),
                "title": format!("{} au potager : {}", mg.name, mg.headline),
                "snippet": mg.summary,
                "url": format!("/ce-mois?mois={}", mg.number),
                "keywords": format!("{} {} {}", mg.name, mg.season, mg.tasks.join(" ")),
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
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Guide débutant • Jour 1",
            "title": "Les 10 gestes fondamentaux & Guide d'achat Jour 1",
            "snippet": "Semer, plomber, éclaircir, repiquer, tester un sol ressuyé, sarcler, butter, pincer, pièges de jardinerie et budgets Année 1.",
            "url": "/premiers-gestes",
            "keywords": "premiers gestes debutant semer plomber eclaircir repiquer ressuye sarcler biner butter pincer gourmand terreau jardinerie budget",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Zéro prérequis • Sciences",
            "title": "Bases de physique-chimie & unités du jardinier",
            "snippet": "Ions, cations, anions, pH, humus, silice, glucose, cellulose, capillarité, osmose, bars, microns et conversions L/m² et kg/ha.",
            "url": "/bases-sciences",
            "keywords": "bases sciences physique chimie ion cation anion ph humus silice cellulose amidon osmose bar micron unites conversion npk brouette",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Simulateur de synthèse",
            "title": "Défi « 12 mois au potager »",
            "snippet": "Pilotez 4 planches permanentes de janvier à décembre : santé du sol, eau, biodiversité et récoltes.",
            "url": "/defi",
            "keywords": "defi simulateur 12 mois saison potager jeu synthese",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Certification A4",
            "title": "Grand Examen Final « Maître du Sol Vivant »",
            "snippet": "30 questions équilibrées sur les 25 modules pour obtenir votre diplôme imprimable A4.",
            "url": "/examen",
            "keywords": "examen diplome certificat evaluation 30 questions maitre sol vivant",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Répertoire pratique",
            "title": "Les 90 ateliers interactifs",
            "snippet": "Simulateurs, diagnostics guidés, calculateurs d'arrosage, NPK, pépinière, plan de culture, savonnerie, levain, vannerie et autonomie.",
            "url": "/ateliers",
            "keywords": "ateliers interactifs simulateurs calculateurs exercices pratiques autonomie savon levain feu eau",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Bibliothèque",
            "title": "Ressources, livres & instituts de référence",
            "snippet": "Ouvrages fondamentaux de maraîchage bio-intensif, guides techniques ITAB/INRAE et ressources semencières.",
            "url": "/ressources",
            "keywords": "ressources livres bibliographie itab inrae references ouvrages semences",
        }));

        // Offline course manifest for the 1-click "Télécharger tout le cours hors-ligne" button in /carnet.
        let mut offline_urls: Vec<String> = vec![
            "/".into(),
            "/premiers-gestes".into(),
            "/bases-sciences".into(),
            "/ce-mois".into(),
            "/ateliers".into(),
            "/legumes".into(),
            "/fruits".into(),
            "/animaux".into(),
            "/plantes-sauvages".into(),
            "/diagnostic".into(),
            "/glossaire".into(),
            "/fiches".into(),
            "/ressources".into(),
            "/defi".into(),
            "/examen".into(),
            "/search-index.json".into(),
            asset_url("css/fonts.css"),
            asset_url("css/style.css"),
            asset_url("css/print.css"),
            asset_url("js/app.js"),
            asset_url("js/search.js"),
            asset_url("js/quiz.js"),
            asset_url("js/agronomy-math.js"),
            asset_url("js/widget-common.js"),
            asset_url("js/page-ateliers.js"),
            asset_url("js/page-crops.js"),
            asset_url("js/page-fruits.js"),
            asset_url("js/page-animals.js"),
            asset_url("js/page-wild-plants.js"),
            asset_url("js/page-diagnostic.js"),
            asset_url("js/page-sheets.js"),
            asset_url("js/page-agenda.js"),
            asset_url("js/page-carnet.js"),
            asset_url("js/page-challenge.js"),
            asset_url("js/page-examen.js"),
        ];
        for slug in &published_order {
            offline_urls.push(format!("/cours/{slug}"));
            if let Some(ch) = chapters_by_slug.get(slug) {
                for ex in &ch.summary.exercises {
                    let u = asset_url(&format!("js/{}", ex.script));
                    if !offline_urls.contains(&u) {
                        offline_urls.push(u);
                    }
                }
            }
        }
        let offline_urls_json = escape_json_for_script(
            &serde_json::to_string(&offline_urls).unwrap_or_else(|_| "[]".into()),
        );

        let search_index_json =
            serde_json::to_string(&search_items).unwrap_or_else(|_| "[]".into());
        let crops_json =
            escape_json_for_script(&serde_json::to_string(&crops).unwrap_or_else(|_| "[]".into()));
        let fruits_json =
            escape_json_for_script(&serde_json::to_string(&fruits).unwrap_or_else(|_| "[]".into()));
        let animals_json = escape_json_for_script(
            &serde_json::to_string(&animals).unwrap_or_else(|_| "[]".into()),
        );
        let wild_plants_json = escape_json_for_script(
            &serde_json::to_string(&wild_plants).unwrap_or_else(|_| "[]".into()),
        );
        let climates_json = escape_json_for_script(
            &serde_json::to_string(&climates).unwrap_or_else(|_| "[]".into()),
        );
        let calendar_json = escape_json_for_script(
            &serde_json::to_string(&calendar_months).unwrap_or_else(|_| "[]".into()),
        );
        let diagnostics_json = escape_json_for_script(
            &serde_json::to_string(&diagnostics_cases).unwrap_or_else(|_| "[]".into()),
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
            fruits,
            animals,
            wild_plants,
            climates,
            diagnostics_categories,
            diagnostics_cases,
            calendar_months,
            sheets,
            dashboard_catalog_json,
            revision_bank_json,
            search_index_json,
            crops_json,
            fruits_json,
            animals_json,
            wild_plants_json,
            climates_json,
            calendar_json,
            diagnostics_json,
            offline_urls_json,
        })
    }

    pub fn published_chapters(&self) -> Vec<&ChapterPage> {
        self.published_order
            .iter()
            .filter_map(|slug| self.chapters_by_slug.get(slug))
            .collect()
    }
}

/// Validates every internal Markdown link `[...](/...)` inside chapter prose so dead links fail fast.
fn validate_internal_markdown_links(
    md: &str,
    chapter_slug: &str,
    valid_chapters: &HashSet<String>,
    glossary_slugs: &HashSet<&str>,
    crop_slugs: &HashSet<String>,
    diag_ids: &HashSet<String>,
    sheet_ids: &HashSet<&str>,
) -> Result<(), String> {
    let mut rest = md;
    while let Some(pos) = rest.find("](/") {
        let after = &rest[pos + 2..];
        let Some(end) = after.find(')') else {
            break;
        };
        let target = after[..end].trim();
        let (path, frag) = match target.split_once('#') {
            Some((p, f)) => (p, Some(f)),
            None => (target, None),
        };
        let path_no_query = path.split('?').next().unwrap_or(path);

        if let Some(slug) = path_no_query.strip_prefix("/cours/") {
            if !valid_chapters.contains(slug) {
                return Err(format!(
                    "Lien interne cassé dans le chapitre {chapter_slug} : {target}"
                ));
            }
        } else if path_no_query == "/glossaire" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("terme-") {
                    if !glossary_slugs.contains(slug) {
                        return Err(format!(
                            "Lien glossaire cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/legumes" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("legume-") {
                    if !crop_slugs.contains(slug) {
                        return Err(format!(
                            "Lien légume cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/diagnostic" {
            if let Some(f) = frag {
                if let Some(id) = f.strip_prefix("cas-") {
                    if !diag_ids.contains(id) {
                        return Err(format!(
                            "Lien diagnostic cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/fiches" {
            if let Some(f) = frag {
                if !sheet_ids.contains(f) {
                    return Err(format!(
                        "Lien fiche cassé dans le chapitre {chapter_slug} : {target}"
                    ));
                }
            }
        } else if !matches!(
            path_no_query,
            "/" | "/ce-mois"
                | "/ateliers"
                | "/ressources"
                | "/carnet"
                | "/compte"
                | "/defi"
                | "/bases-sciences"
                | "/premiers-gestes"
                | "/examen"
                | "/fruits"
                | "/animaux"
                | "/plantes-sauvages"
        ) {
            return Err(format!(
                "Route interne inconnue dans le chapitre {chapter_slug} : {target}"
            ));
        }

        rest = &after[end + 1..];
    }
    Ok(())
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
        if matches!(ch, 'œ' | 'Œ') {
            out.push_str("oe");
            prev_dash = false;
            continue;
        }
        if matches!(ch, 'æ' | 'Æ') {
            out.push_str("ae");
            prev_dash = false;
            continue;
        }
        let lower = match ch {
            'à' | 'â' | 'ä' | 'À' | 'Â' | 'Ä' => 'a',
            'é' | 'è' | 'ê' | 'ë' | 'É' | 'È' | 'Ê' | 'Ë' => 'e',
            'î' | 'ï' | 'Î' | 'Ï' => 'i',
            'ô' | 'ö' | 'Ô' | 'Ö' => 'o',
            'ù' | 'û' | 'ü' | 'Ù' | 'Û' | 'Ü' => 'u',
            'ç' | 'Ç' => 'c',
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
    if html_out.contains("<table>") {
        html_out = html_out
            .replace("<table>", "<div class=\"dash-table-wrap\"><table>")
            .replace("</table>", "</table></div>");
    }
    html_out
}

/// Renders a `:::cartes` block into a responsive illustrated HTML card deck (replacing text-heavy
/// comparison charts with real typography, clickable links, dark-mode support, and silent watercolor vignettes).
fn render_visual_cards_block(
    header_args: &str,
    lines: &[&str],
    chapter_slug: &str,
    chapter_images: &mut Vec<String>,
) -> Result<String, String> {
    let mut cols: usize = 2;
    let mut deck_id = String::new();
    for tok in header_args.split_whitespace() {
        if let Some(v) = tok.strip_prefix("cols=") {
            if let Ok(n) = v.parse::<usize>() {
                cols = n.clamp(2, 3);
            }
        } else if let Some(v) = tok.strip_prefix("id=") {
            deck_id = v.trim().to_string();
        }
    }

    #[derive(Default)]
    struct CardSpec {
        image: String,
        alt: String,
        title: String,
        meta: String,
        badge: String,
        tone: String,
        body: String,
    }

    let mut deck_title = String::new();
    let mut deck_subtitle = String::new();
    let mut cards: Vec<CardSpec> = Vec::new();
    let mut footer_md = String::new();

    enum Mode {
        Header,
        CardMeta,
        CardBody,
        Footer,
    }
    let mut mode = Mode::Header;

    for raw in lines {
        let trimmed = raw.trim();
        if trimmed == "---" {
            cards.push(CardSpec::default());
            mode = Mode::CardMeta;
            continue;
        }
        if trimmed == "===" {
            mode = Mode::Footer;
            continue;
        }
        match mode {
            Mode::Header => {
                if let Some(v) = trimmed.strip_prefix("@titre ") {
                    deck_title = v.trim().to_string();
                } else if let Some(v) = trimmed.strip_prefix("@soustitre ") {
                    deck_subtitle = v.trim().to_string();
                }
            }
            Mode::CardMeta => {
                if trimmed.is_empty() {
                    mode = Mode::CardBody;
                    continue;
                }
                if let Some(card) = cards.last_mut() {
                    if let Some((k, v)) = trimmed.split_once(':') {
                        let val = v.trim().to_string();
                        match k.trim() {
                            "image" => card.image = val,
                            "alt" => card.alt = val,
                            "titre" => card.title = val,
                            "meta" => card.meta = val,
                            "badge" => card.badge = val,
                            "ton" => card.tone = val,
                            _ => {
                                card.body.push_str(raw);
                                card.body.push('\n');
                                mode = Mode::CardBody;
                            }
                        }
                    } else {
                        card.body.push_str(raw);
                        card.body.push('\n');
                        mode = Mode::CardBody;
                    }
                }
            }
            Mode::CardBody => {
                if let Some(card) = cards.last_mut() {
                    card.body.push_str(raw);
                    card.body.push('\n');
                }
            }
            Mode::Footer => {
                footer_md.push_str(raw);
                footer_md.push('\n');
            }
        }
    }

    let mut html = String::with_capacity(2048);
    let id_attr = if deck_id.is_empty() {
        String::new()
    } else {
        format!(" data-cards-id=\"{}\"", escape_html(&deck_id))
    };
    let aria_attr = if deck_title.is_empty() {
        String::new()
    } else {
        format!(" aria-label=\"{}\"", escape_html(&deck_title))
    };
    html.push_str(&format!(
        "<section class=\"vcard-deck vcard-cols-{cols}\"{id_attr}{aria_attr}>"
    ));

    if !deck_title.is_empty() || !deck_subtitle.is_empty() {
        html.push_str("<header class=\"vcard-deck-head\">");
        if !deck_title.is_empty() {
            html.push_str(&format!(
                "<p class=\"vcard-deck-title\">{}</p>",
                escape_html(&deck_title)
            ));
        }
        if !deck_subtitle.is_empty() {
            html.push_str(&format!(
                "<p class=\"vcard-deck-subtitle\">{}</p>",
                escape_html(&deck_subtitle)
            ));
        }
        html.push_str("</header>");
    }

    html.push_str("<div class=\"vcard-grid\">");
    for card in cards {
        let tone_cls = match card.tone.as_str() {
            "ochre" => " vcard-tone-ochre",
            "forest" => " vcard-tone-forest",
            "slate" => " vcard-tone-slate",
            "terracotta" => " vcard-tone-terracotta",
            _ => "",
        };
        html.push_str(&format!("<article class=\"vcard{tone_cls}\">"));
        html.push_str("<div class=\"vcard-head\">");
        if !card.badge.is_empty() {
            html.push_str(&format!(
                "<span class=\"vcard-badge\">{}</span>",
                escape_html(&card.badge)
            ));
        }
        if !card.title.is_empty() {
            html.push_str(&format!(
                "<h4 class=\"vcard-title\">{}</h4>",
                escape_html(&card.title)
            ));
        }
        if !card.meta.is_empty() {
            html.push_str(&format!(
                "<p class=\"vcard-meta\">{}</p>",
                escape_html(&card.meta)
            ));
        }
        html.push_str("</div>");

        if !card.image.is_empty() {
            let file = card.image.as_str();
            if !asset_exists(&format!("img/{file}")) {
                return Err(format!(
                    "Vignette de carte introuvable dans le chapitre {chapter_slug} : static/img/{file}"
                ));
            }
            chapter_images.push(file.to_string());
            let dims_attr = webp_dimensions(file)
                .map(|(w, h)| format!(" width=\"{w}\" height=\"{h}\""))
                .unwrap_or_default();
            let img_src = asset_url(&format!("img/{file}"));
            let alt = if card.alt.is_empty() {
                card.title.as_str()
            } else {
                card.alt.as_str()
            };
            html.push_str(&format!(
                "<div class=\"vcard-art\"><img src=\"{}\" alt=\"{}\"{dims_attr} loading=\"lazy\" decoding=\"async\"></div>",
                escape_html(&img_src),
                escape_html(alt),
            ));
        }

        if !card.body.trim().is_empty() {
            let body_html = markdown_to_html(&card.body);
            html.push_str(&format!("<div class=\"vcard-body\">{body_html}</div>"));
        }
        html.push_str("</article>");
    }
    html.push_str("</div>");

    if !footer_md.trim().is_empty() {
        let foot_html = markdown_to_html(&footer_md);
        html.push_str(&format!(
            "<div class=\"vcard-deck-footer\">{foot_html}</div>"
        ));
    }
    html.push_str("</section>");
    Ok(html)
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

        // Illustrated HTML cards deck: :::cartes id=... cols=2|3 ... :::
        if let Some(rest) = trimmed.strip_prefix(":::cartes") {
            let mut block_lines = Vec::new();
            for inner in lines.by_ref() {
                if inner.trim() == ":::" {
                    break;
                }
                block_lines.push(inner);
            }
            let rendered = render_visual_cards_block(
                rest.trim(),
                &block_lines,
                chapter_slug,
                &mut chapter_images,
            )?;
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((format!("<p>{token}</p>"), rendered));
            preprocessed.push_str(&format!("\n{token}\n\n"));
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
            let img_src = asset_url(&format!("img/{file}"));
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((
                format!("<p>{token}</p>"),
                format!(
                    "<figure class=\"plate-figure\"><img src=\"{}\" alt=\"{}\"{dims_attr} loading=\"lazy\" decoding=\"async\"><figcaption>{}</figcaption></figure>",
                    escape_html(&img_src),
                    escape_html(alt),
                    escape_html(caption)
                ),
            ));
            preprocessed.push_str(&format!("\n{token}\n\n"));
            continue;
        }

        // Annotated watercolor didactic plate directive: {{svg:id}} or {{schema:id}}
        if let Some(id) = trimmed
            .strip_prefix("{{svg:")
            .or_else(|| trimmed.strip_prefix("{{schema:"))
            .and_then(|s| s.strip_suffix("}}"))
        {
            let id_clean = id.trim();
            let Some(diag) = lookup_diagram(id_clean) else {
                return Err(format!(
                    "Schéma didactique inconnu dans le chapitre {chapter_slug} : {id_clean}"
                ));
            };
            if !asset_exists(&format!("img/{}", diag.file)) {
                return Err(format!(
                    "Planche de schéma introuvable dans le chapitre {chapter_slug} : static/img/{}",
                    diag.file
                ));
            }
            chapter_images.push(diag.file.to_string());
            let dims_attr = webp_dimensions(diag.file)
                .map(|(w, h)| format!(" width=\"{w}\" height=\"{h}\""))
                .unwrap_or_default();
            let img_src = asset_url(&format!("img/{}", diag.file));
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((
                format!("<p>{token}</p>"),
                format!(
                    "<figure class=\"plate-figure diagram-plate\" data-diagram-id=\"{id_esc}\"><img src=\"{src}\" alt=\"{alt}\"{dims_attr} loading=\"lazy\" decoding=\"async\"><figcaption>{cap}</figcaption></figure>",
                    id_esc = escape_html(diag.id),
                    src = escape_html(&img_src),
                    alt = escape_html(diag.alt),
                    cap = escape_html(diag.caption),
                ),
            ));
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
            let raw_title = h2_text.trim();
            let plain_title = raw_title.replace("**", "").replace(['*', '`'], "");
            let base_id = slugify(&plain_title);
            let count = seen_ids.entry(base_id.clone()).or_insert(0);
            *count += 1;
            let id = if *count == 1 {
                base_id
            } else {
                format!("{base_id}-{count}")
            };
            toc.push(TocItem {
                id: id.clone(),
                text: plain_title,
            });
            let rendered_h2 = markdown_to_html(raw_title);
            let inner_h2 = rendered_h2
                .trim()
                .strip_prefix("<p>")
                .and_then(|s| s.strip_suffix("</p>"))
                .unwrap_or_else(|| rendered_h2.trim());
            let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
            post_replacements.push((
                format!("<p>{token}</p>"),
                format!("<h2 id=\"{}\">{inner_h2}</h2>", escape_html(&id)),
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
    // Build candidate (pattern, case_sensitive, entry) tuples prioritizing terms belonging to this chapter.
    let mut ordered_entries: Vec<&GlossaryEntry> = glossary.iter().collect();
    ordered_entries.sort_by_key(|g| if g.chapter_slug == chapter_slug { 0 } else { 1 });

    let mut candidates: Vec<(String, bool, &GlossaryEntry)> = Vec::new();
    fn push_pattern<'a>(
        candidates: &mut Vec<(String, bool, &'a GlossaryEntry)>,
        pat: &str,
        entry: &'a GlossaryEntry,
    ) {
        let p_len = pat.chars().count();
        if p_len < 2 {
            return;
        }
        let case_sensitive = p_len < 4;
        candidates.push((pat.to_string(), case_sensitive, entry));
        if pat.contains('\'') {
            candidates.push((pat.replace('\'', "\u{2019}"), case_sensitive, entry));
            candidates.push((pat.replace('\'', "&#x27;"), case_sensitive, entry));
        }
    }
    for entry in ordered_entries {
        let base = entry.term.split('(').next().unwrap_or(&entry.term).trim();
        push_pattern(&mut candidates, base, entry);
        for alias in &entry.aliases {
            push_pattern(&mut candidates, alias.trim(), entry);
        }
    }
    // Prefer longer patterns first within the same priority so multi-word phrases match before sub-words
    candidates.sort_by(|a, b| {
        let prio_a = if a.2.chapter_slug == chapter_slug {
            0
        } else {
            1
        };
        let prio_b = if b.2.chapter_slug == chapter_slug {
            0
        } else {
            1
        };
        prio_a
            .cmp(&prio_b)
            .then_with(|| b.0.chars().count().cmp(&a.0.chars().count()))
    });

    let mut annotated_slugs: HashSet<&str> = HashSet::new();
    let max_terms_per_chapter = 40usize;

    // Walk HTML segments: only rewrite text nodes when outside forbidden parent tags.
    let mut out = String::with_capacity(html.len() + 2048);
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
                    | "h5"
                    | "h6"
                    | "code"
                    | "pre"
                    | "svg"
                    | "figure"
                    | "button"
                    | "script"
                    | "noscript"
                    | "style"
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
    c.is_alphanumeric() || c == '-' || c == '/'
}

fn replace_glossary_in_text<'a>(
    text: &str,
    candidates: &[(String, bool, &'a GlossaryEntry)],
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

    for (pattern, case_sensitive, entry) in candidates {
        if annotated_slugs.len() >= limit {
            break;
        }
        if annotated_slugs.contains(entry.slug.as_str()) {
            continue;
        }
        let haystack = if *case_sensitive {
            text
        } else {
            lower_text.as_str()
        };
        let needle = if *case_sensitive {
            pattern.clone()
        } else {
            pattern.to_lowercase()
        };
        if needle.len() != pattern.len() || needle.is_empty() {
            continue;
        }
        let mut search_from = 0;
        while let Some(rel_idx) = haystack[search_from..].find(&needle) {
            let start = search_from + rel_idx;
            let mut end = start + needle.len();
            if !text.is_char_boundary(start) || !text.is_char_boundary(end) {
                break;
            }
            let before_ok = text[..start]
                .chars()
                .next_back()
                .map(|c| !is_word_char(c))
                .unwrap_or(true);

            // Allow optional French plural suffix ('s' or 'x') on words >= 4 chars
            if !*case_sensitive && !needle.ends_with('s') && !needle.ends_with('x') {
                if let Some(next_ch) = text[end..].chars().next() {
                    if matches!(next_ch, 's' | 'S' | 'x' | 'X') {
                        let after_plural_end = end + next_ch.len_utf8();
                        let plural_boundary_ok = text[after_plural_end..]
                            .chars()
                            .next()
                            .map(|c| !is_word_char(c))
                            .unwrap_or(true);
                        if plural_boundary_ok {
                            end = after_plural_end;
                        }
                    }
                }
            }

            let after_ok = text[end..]
                .chars()
                .next()
                .map(|c| !is_word_char(c))
                .unwrap_or(true);

            if before_ok && after_ok {
                annotated_slugs.insert(entry.slug.as_str());
                let matched = &text[start..end];
                let img_attr = if entry.image_url.is_empty() {
                    String::new()
                } else {
                    format!(" data-glossary-img=\"{}\"", escape_html(&entry.image_url))
                };
                let btn = format!(
                    "<button type=\"button\" class=\"glossary-inline-term\" data-glossary-slug=\"{}\" data-glossary-term=\"{}\" data-glossary-def=\"{}\" data-glossary-chapter=\"{}\" data-glossary-ch-num=\"{}\"{}>{}</button>",
                    escape_html(&entry.slug),
                    escape_html(&entry.term),
                    escape_html(&entry.definition),
                    escape_html(&entry.chapter_slug),
                    escape_html(&entry.chapter_number),
                    img_attr,
                    matched
                );
                // Recursively scan both prefix and suffix so earlier terms in the node are not skipped
                let prefix =
                    replace_glossary_in_text(&text[..start], candidates, annotated_slugs, limit);
                let suffix =
                    replace_glossary_in_text(&text[end..], candidates, annotated_slugs, limit);
                let mut result = String::with_capacity(prefix.len() + btn.len() + suffix.len());
                result.push_str(&prefix);
                result.push_str(&btn);
                result.push_str(&suffix);
                return result;
            }
            search_from = start + needle.len();
        }
    }

    text.to_string()
}

fn resolve_crop_slug(label: &str, valid_slugs: &HashSet<String>) -> Option<String> {
    let key = slugify(label);
    if valid_slugs.contains(&key) {
        return Some(key);
    }
    let mapped = match key.as_str() {
        "haricot" | "haricots" => "haricot-vert",
        "pois" | "petits-pois" => "petit-pois",
        "chou" | "choux" => "chou-pomme-kale",
        "courge" | "courges" | "courge-coureuse" => "courge-potimarron",
        "fraisier" | "fraisiers" => "fraise",
        "ail" | "echalote" | "echalotes" => "ail-echalote",
        "basilic" => "basilic-annuelles",
        "persil" | "ciboulette" => "persil-ciboulette",
        "thym" | "sauge" | "sarriette" | "romarin" | "aromatiques-vivaces" => "aromatiques-vivaces",
        "aneth" | "coriandre" => "aneth-coriandre",
        "mais" | "mais-doux" => "mais-doux",
        "poivron" | "piment" => "poivron-piment",
        "roquette" | "mesclun" => "roquette-mesclun",
        "rhubarbe" => "rhubarbe-vivaces",
        "cassis" | "groseillier" => "cassis-groseillier",
        "chicoree" | "scarole" => "chicoree-scarole",
        "pommes-de-terre" => "pomme-de-terre",
        "tomates" => "tomate",
        "carottes" => "carotte",
        "oignons" => "oignon",
        "poireaux" => "poireau",
        "laitues" => "laitue",
        "epinards" => "epinard",
        "feves" => "feve",
        "navets" => "navet",
        "betteraves" => "betterave",
        "blettes" => "blette",
        "courgettes" => "courgette",
        "concombres" => "concombre",
        "aubergines" => "aubergine",
        _ => "",
    };
    if !mapped.is_empty() && valid_slugs.contains(mapped) {
        return Some(mapped.to_string());
    }
    None
}

fn resolve_fruit_slug(label: &str, valid_slugs: &HashSet<String>) -> Option<String> {
    let key = slugify(label);
    if valid_slugs.contains(&key) {
        return Some(key);
    }
    let mapped = match key.as_str() {
        "fraise" | "fraises" | "fraisier" => "fraisier",
        "framboise" | "framboises" | "framboisier" => "framboisier",
        "cassis" | "groseillier" | "cassis-groseillier-a-grappes" => "cassis-groseillier",
        "groseillier-a-maquereau" => "groseillier-maquereau",
        "casseille-josta" | "josta" => "casseille",
        "murier-sans-epines" | "mure-sans-epines" => "mure-sans-epines",
        "myrtillier-arbustif-corymbe" | "myrtillier-arbustif" | "myrtille" => "myrtillier",
        "baie-de-mai-camerisier" | "camerisier" | "haskap" => "baie-de-mai",
        "amelanchier" => "amelanchier",
        "sureau-noir-fruitier" | "sureau" => "sureau-noir",
        "argousier" => "argousier",
        "aronia-noir" | "aronia" => "aronia",
        "baie-de-goji" | "goji" => "goji",
        "vigne-raisin-de-table" | "raisin" | "vigne" => "vigne",
        "kiwi" | "kiwai" | "kiwi-kiwai" => "kiwi-kiwai",
        "passiflore-comestible-fruit-de-la-passion" | "fruit-de-la-passion" => "passiflore",
        "pommier" | "pomme" => "pommier",
        "poirier" | "poire" => "poirier",
        "cognassier" | "coing" => "cognassier",
        "neflier-commun" | "neflier" => "neflier",
        "nashi-poire-asiatique" | "nashi" => "nashi",
        "cerisier-bigarreau-griottier" | "cerisier" => "cerisier",
        "prunier-mirabelle-quetsche-reine-claude" | "prunier" => "prunier",
        "pecher-brugnonier" | "pecher" => "pecher",
        "abricotier" => "abricotier",
        "figuier" => "figuier",
        "plaqueminier-kaki" | "kaki" => "plaqueminier-kaki",
        "grenadier" => "grenadier",
        "asiminier-paw-paw" | "asiminier" | "paw-paw" => "asiminier",
        "feijoa-goyavier-du-bresil" | "feijoa" => "feijoa",
        "olivier" => "olivier",
        "murier-noir-murier-blanc-arbre" | "murier-arbre" => "murier-arbre",
        "jujubier" | "jujubier-datte-chinoise" => "jujubier",
        "citronnier-4-saisons-meyer" | "citronnier" => "citronnier",
        "yuzu-mandarinier-satsuma" | "yuzu" | "mandarinier" => "yuzu-mandarinier",
        "kumquat" => "kumquat",
        "noisetier" => "noisetier",
        "noyer-commun" | "noyer" => "noyer",
        "chataignier" => "chataignier",
        "amandier" => "amandier",
        _ => "",
    };
    if !mapped.is_empty() && valid_slugs.contains(mapped) {
        return Some(mapped.to_string());
    }
    None
}

fn resolve_animal_slug(label: &str, valid_slugs: &HashSet<String>) -> Option<String> {
    let key = slugify(label);
    if valid_slugs.contains(&key) {
        return Some(key);
    }
    let mapped = match key.as_str() {
        "poule-pondeuse-rustique" | "poule" | "poules" => "poule-pondeuse",
        "canard-coureur" | "canards-coureurs" => "canard-coureur-indien",
        "oie" | "oies" | "oie-fermiere-desherbeuse" => "oie-fermiere",
        "caille" | "cailles" | "caille-du-japon" => "caille-japon",
        "lapin" | "lapins" => "lapin-fermier",
        "pigeon" | "pigeons" | "pigeon-de-colombier" => "pigeon-fermier",
        "chevre" | "chevres" => "chevre-laitiere",
        "brebis" | "mouton" | "brebis-mouton-rustique" => "brebis-mouton",
        "vache" | "vache-laitiere-rustique" => "vache-laitiere",
        "ane" | "anes" => "ane-maraicher",
        "cheval" | "chevaux" => "cheval-de-trait",
        "abeille" | "abeilles" => "abeille-domestique",
        "osmie" | "osmies" => "osmie-rousse",
        "bourdon" | "bourdons" => "bourdon-terrestre",
        "ver-de-terre" | "vers-de-terre" | "lombric" | "ver-de-terre-anecique" => {
            "ver-de-terre-anecique"
        }
        "coccinelle-a-sept-points" | "coccinelles" => "coccinelle",
        "syrphe-ceinture" | "syrphes" => "syrphe",
        "chrysope-verte" | "chrysopes" => "chrysope",
        "carabe" | "carabes" => "carabe-dore",
        "perce-oreilles" | "forficule" => "perce-oreille",
        "herisson-d-europe" | "herissons" => "herisson",
        "crapaud" | "crapauds" | "grenouille" => "crapaud-commun",
        "mesange-charbonniere" | "mesanges" => "mesange",
        "chauve-souris-pipistrelle" | "chauve-souris" | "pipistrelle-commune" => "pipistrelle",
        _ => "",
    };
    if !mapped.is_empty() && valid_slugs.contains(mapped) {
        return Some(mapped.to_string());
    }
    None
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
        assert_eq!(
            slugify("Œillet d'Inde & Cœur de bœuf"),
            "oeillet-d-inde-coeur-de-boeuf"
        );
    }

    #[test]
    fn annotate_inline_glossary_matches_plurals_and_short_acronyms() {
        let glossary = vec![
            GlossaryEntry {
                slug: "mycorhize".into(),
                term: "Mycorhize".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Association symbiotique champignon-racine.".into(),
                chapter_number: "1.1".into(),
                chapter_slug: "le-sol-vivant".into(),
                image: "reseau-mycorhizes.webp".into(),
                image_url: "/static/img/reseau-mycorhizes.webp?v=test".into(),
                aliases: vec![],
                initial_letter: "M".into(),
            },
            GlossaryEntry {
                slug: "faim-d-azote".into(),
                term: "Faim d'azote".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Blocage temporaire de l'azote.".into(),
                chapter_number: "6.1".into(),
                chapter_slug: "pailler-et-arroser".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec![],
                initial_letter: "F".into(),
            },
            GlossaryEntry {
                slug: "ph-du-sol".into(),
                term: "pH (potentiel Hydrogène)".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Mesure l'acidité du sol de 0 à 14.".into(),
                chapter_number: "1.1".into(),
                chapter_slug: "le-sol-vivant".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["pH".into()],
                initial_letter: "P".into(),
            },
        ];
        let html = "<p>La faim d\u{2019}azote et les mycorhizes aident la plante quand le pH est neutre (pas le philo).</p>";
        let out = annotate_inline_glossary(html, "le-sol-vivant", &glossary);
        assert!(out.contains("data-glossary-img=\"/static/img/reseau-mycorhizes.webp?v=test\""));
        assert!(out.contains(">faim d\u{2019}azote</button>"));
        assert!(out.contains(">mycorhizes</button>"));
        assert!(out.contains(">pH</button>"));
        assert!(out.contains("(pas le philo)"));
    }
}
