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
    #[serde(skip)]
    pub definition_html: String,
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
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(skip)]
    pub companion_links: Vec<CropLink>,
    #[serde(skip)]
    pub avoid_links: Vec<CropLink>,
    #[serde(skip)]
    pub mode_html: String,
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
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(skip)]
    pub companion_links: Vec<CropLink>,
    #[serde(skip)]
    pub summary_html: String,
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
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(skip)]
    pub companion_links: Vec<CropLink>,
    #[serde(skip)]
    pub role_summary_html: String,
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
    #[serde(default)]
    pub aliases: Vec<String>,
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
struct MushroomsManifest {
    pub mushrooms: Vec<MushroomEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MushroomEntry {
    pub slug: String,
    pub name: String,
    pub latin_name: String,
    pub family: String,
    pub category: String,
    pub category_label: String,
    pub edibility: String,
    pub edibility_label: String,
    pub difficulty: String,
    pub hymenium: String,
    pub hymenium_label: String,
    pub spore_color: String,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    pub season_months: Vec<u8>,
    pub habitat: String,
    pub identification: String,
    pub cooking_notes: String,
    pub toxic_lookalikes: Vec<String>,
    pub safety_warning: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(skip)]
    pub identification_html: String,
    #[serde(skip)]
    pub cooking_notes_html: String,
    #[serde(skip)]
    pub safety_warning_html: String,
}

#[derive(Debug, Clone, Deserialize)]
struct TreesManifest {
    pub trees: Vec<TreeEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TreeEntry {
    pub slug: String,
    pub name: String,
    pub latin_name: String,
    pub family: String,
    pub category: String,
    pub category_label: String,
    pub durability_class: String,
    pub durability_label: String,
    pub pci_label: String,
    pub height_label: String,
    pub hardiness_label: String,
    pub soil_climate: String,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub image_url: String,
    pub uses: Vec<String>,
    pub identification: String,
    pub management: String,
    pub ecological_role: String,
    pub safety_warning: String,
    pub chapter_slug: String,
    pub chapter_number: String,
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(skip)]
    pub identification_html: String,
    #[serde(skip)]
    pub management_html: String,
    #[serde(skip)]
    pub ecological_role_html: String,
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
    pub subtitle_html: String,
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
    pub mission_steps_html: Vec<String>,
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
    pub mushrooms: Vec<MushroomEntry>,
    pub trees: Vec<TreeEntry>,
    pub climates: Vec<ClimateZone>,
    pub diagnostics_categories: Vec<DiagnosticCategory>,
    pub diagnostics_cases: Vec<DiagnosticCase>,
    pub calendar_months: Vec<MonthGuide>,
    pub sheets: Vec<MemoSheet>,
    pub dashboard_catalog_json: String,
    pub revision_bank_json: String,
    pub search_index_json: String,
    pub lexicon_index_json: String,
    pub crops_json: String,
    pub fruits_json: String,
    pub animals_json: String,
    pub wild_plants_json: String,
    pub mushrooms_json: String,
    pub trees_json: String,
    pub climates_json: String,
    pub calendar_json: String,
    pub diagnostics_json: String,
    pub offline_urls_json: String,
    pub lexicon_matcher: LexiconMatcher,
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

        let raw_mushrooms = CONTENT_DIR
            .get_file("mushrooms.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/mushrooms.toml introuvable")?;
        let mushrooms_manifest: MushroomsManifest = toml::from_str(raw_mushrooms)
            .map_err(|e| format!("Erreur de parsing dans content/mushrooms.toml: {e}"))?;
        let mut mushrooms = mushrooms_manifest.mushrooms;

        let raw_trees = CONTENT_DIR
            .get_file("trees.toml")
            .and_then(|f| f.contents_utf8())
            .ok_or("content/trees.toml introuvable")?;
        let trees_manifest: TreesManifest = toml::from_str(raw_trees)
            .map_err(|e| format!("Erreur de parsing dans content/trees.toml: {e}"))?;
        let mut trees = trees_manifest.trees;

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
            "science-electricite-energie.webp",
            "science-thermique-paroi.webp",
            "science-calories-alimentation.webp",
            "science-conservation-ph-aw.webp",
            "science-biologie-cellule-microbes.webp",
            "science-genetique-mendel.webp",
            "science-cycles-carbone-azote.webp",
            "science-mecanique-leviers-poulies.webp",
            "science-hydraulique-pression-pertes.webp",
            "geste-semer-trois-modes.webp",
            "geste-plomber-capillarite.webp",
            "geste-eclaircir-ciseaux.webp",
            "geste-repiquer-profondeur.webp",
            "geste-sarcler-vs-biner.webp",
            "geste-butter-butte.webp",
            "geste-pincer-gourmand.webp",
            "geste-terreau-semis-vs-universel.webp",
            "geste-demarrer-petit-planches.webp",
            "geste-coupe-bourgeon-exterieur.webp",
            "geste-pralinage-racines.webp",
            "geste-affutage-pierre-eau.webp",
            "geste-battage-faux-enclumette.webp",
            "geste-noeud-chaise-cabestan.webp",
            "geste-scie-coupe-droite.webp",
            "geste-vat-multimetre.webp",
            "geste-percer-cheviller.webp",
            "geste-etancheite-filasse-ptfe.webp",
            "geste-port-charge-dos-droit.webp",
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

        // Build unified lexicon matcher across glossary, crops, fruits, animals, wild plants, mushrooms, and trees.
        let lexicon_matcher = LexiconMatcher::new(
            &glossary,
            &crops,
            &fruits,
            &animals,
            &wild_plants,
            &mushrooms,
            &trees,
        );

        // Annotate glossary definitions with clickable links to other glossary terms, plants, and animals.
        for g in &mut glossary {
            g.definition_html = lexicon_matcher
                .annotate_html(&escape_html(&g.definition), Some(("glossary", &g.slug)));
        }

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

                    // Enhance every prose occurrence of glossary terms, vegetables, fruits, animals & wild plants.
                    let html_body = lexicon_matcher.annotate_html(&raw_html, None);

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
                        subtitle_html: lexicon_matcher
                            .annotate_html(&escape_html(&ch.subtitle), None),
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

                    let mission_steps_html = ch
                        .mission
                        .as_ref()
                        .map(|mission| {
                            mission
                                .steps
                                .iter()
                                .map(|step| lexicon_matcher.annotate_html(&escape_html(step), None))
                                .collect()
                        })
                        .unwrap_or_default();

                    chapters_by_slug.insert(
                        ch.slug.clone(),
                        ChapterPage {
                            summary: summary.clone(),
                            html_body,
                            mission_steps_html,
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
                        subtitle_html: escape_html(&ch.subtitle),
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

        // Resolve clickable links for companions/avoid and annotate inline lexicon tooltips on crop cards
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
            let ex = Some(("crop", c.slug.as_str()));
            c.mode_html = lexicon_matcher.annotate_html(&escape_html(&c.mode), ex);
            c.key_gesture_html = lexicon_matcher.annotate_html(&escape_html(&c.key_gesture), ex);
            c.main_issue_html = lexicon_matcher.annotate_html(&escape_html(&c.main_issue), ex);
            c.harvest_tip_html = lexicon_matcher.annotate_html(&escape_html(&c.harvest_tip), ex);
            c.storage_tip_html = lexicon_matcher.annotate_html(&escape_html(&c.storage_tip), ex);
            c.companions_reason_html =
                lexicon_matcher.annotate_html(&escape_html(&c.companions_reason), ex);
            c.avoid_reason_html = lexicon_matcher.annotate_html(&escape_html(&c.avoid_reason), ex);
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
            let ex = Some(("fruit", f.slug.as_str()));
            f.summary_html = lexicon_matcher.annotate_html(&escape_html(&f.summary), ex);
            f.key_gesture_html = lexicon_matcher.annotate_html(&escape_html(&f.key_gesture), ex);
            f.main_issue_html = lexicon_matcher.annotate_html(&escape_html(&f.main_issue), ex);
            f.harvest_tip_html = lexicon_matcher.annotate_html(&escape_html(&f.harvest_tip), ex);
            f.storage_tip_html = lexicon_matcher.annotate_html(&escape_html(&f.storage_tip), ex);
            f.companions_reason_html =
                lexicon_matcher.annotate_html(&escape_html(&f.companions_reason), ex);
            f.avoid_reason_html = lexicon_matcher.annotate_html(&escape_html(&f.avoid_reason), ex);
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
            let ex = Some(("animal", a.slug.as_str()));
            a.role_summary_html = lexicon_matcher.annotate_html(&escape_html(&a.role_summary), ex);
            a.key_gesture_html = lexicon_matcher.annotate_html(&escape_html(&a.key_gesture), ex);
            a.vigilance_html = lexicon_matcher.annotate_html(&escape_html(&a.vigilance), ex);
            a.garden_synergy_html =
                lexicon_matcher.annotate_html(&escape_html(&a.garden_synergy), ex);
            a.regulation_html = lexicon_matcher.annotate_html(&escape_html(&a.regulation), ex);
            a.companions_reason_html =
                lexicon_matcher.annotate_html(&escape_html(&a.companions_reason), ex);
            a.avoid_reason_html = lexicon_matcher.annotate_html(&escape_html(&a.avoid_reason), ex);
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
            let ex = Some(("wild_plant", w.slug.as_str()));
            w.identification_html =
                lexicon_matcher.annotate_html(&escape_html(&w.identification), ex);
            w.uses_html = lexicon_matcher.annotate_html(&escape_html(&w.uses), ex);
            w.preparation_html = lexicon_matcher.annotate_html(&escape_html(&w.preparation), ex);
            w.safety_warning_html =
                lexicon_matcher.annotate_html(&escape_html(&w.safety_warning), ex);
        }

        let mut seen_mush_slugs = HashSet::new();
        for m in &mut mushrooms {
            if !seen_mush_slugs.insert(m.slug.clone()) {
                return Err(format!("Slug de champignon dupliqué : {}", m.slug));
            }
            if !valid_chapters.contains(&m.chapter_slug) {
                return Err(format!(
                    "Fiche champignon '{}' pointe vers un chapitre invalide : {}",
                    m.name, m.chapter_slug
                ));
            }
            if !m.image.is_empty() {
                let img_path = format!("img/{}", m.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour le champignon '{}' : static/{img_path}",
                        m.name
                    ));
                }
                m.image_url = asset_url(&img_path);
                referenced_images.insert(m.image.clone());
            }
            let ex = Some(("mushroom", m.slug.as_str()));
            m.identification_html =
                lexicon_matcher.annotate_html(&escape_html(&m.identification), ex);
            m.cooking_notes_html =
                lexicon_matcher.annotate_html(&escape_html(&m.cooking_notes), ex);
            m.safety_warning_html =
                lexicon_matcher.annotate_html(&escape_html(&m.safety_warning), ex);
        }

        let mut seen_tree_slugs = HashSet::new();
        for t in &mut trees {
            if !seen_tree_slugs.insert(t.slug.clone()) {
                return Err(format!("Slug d'arbre dupliqué : {}", t.slug));
            }
            if !valid_chapters.contains(&t.chapter_slug) {
                return Err(format!(
                    "Fiche arbre '{}' pointe vers un chapitre invalide : {}",
                    t.name, t.chapter_slug
                ));
            }
            if !t.image.is_empty() {
                let img_path = format!("img/{}", t.image);
                if !asset_exists(&img_path) {
                    return Err(format!(
                        "Illustration introuvable pour l'arbre '{}' : static/{img_path}",
                        t.name
                    ));
                }
                t.image_url = asset_url(&img_path);
                referenced_images.insert(t.image.clone());
            }
            let ex = Some(("tree", t.slug.as_str()));
            t.identification_html =
                lexicon_matcher.annotate_html(&escape_html(&t.identification), ex);
            t.management_html = lexicon_matcher.annotate_html(&escape_html(&t.management), ex);
            t.ecological_role_html =
                lexicon_matcher.annotate_html(&escape_html(&t.ecological_role), ex);
            t.safety_warning_html =
                lexicon_matcher.annotate_html(&escape_html(&t.safety_warning), ex);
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
            d.symptom_html = lexicon_matcher.annotate_html(&escape_html(&d.symptom), None);
            d.quick_check_html = lexicon_matcher.annotate_html(&escape_html(&d.quick_check), None);
            d.cause_html = lexicon_matcher.annotate_html(&escape_html(&d.cause), None);
            d.action_now_html = lexicon_matcher.annotate_html(&escape_html(&d.action_now), None);
            d.prevention_html = lexicon_matcher.annotate_html(&escape_html(&d.prevention), None);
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
        let link_targets = LinkValidationTargets {
            chapters: &valid_chapters,
            glossary: &seen_glossary_slugs,
            crops: &seen_crop_slugs,
            fruits: &seen_fruit_slugs,
            animals: &seen_animal_slugs,
            wild_plants: &seen_wild_slugs,
            mushrooms: &seen_mush_slugs,
            trees: &seen_tree_slugs,
            diagnostics: &seen_diag_cases,
            sheets: &seen_sheet_ids,
        };
        for (ch_slug, md_raw) in &chapter_raw_markdowns {
            validate_internal_markdown_links(md_raw, ch_slug, &link_targets)?;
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
        for m in &mushrooms {
            search_items.push(serde_json::json!({
                "kind": "champignon",
                "badge": format!("Champignon · {}", m.category_label),
                "title": m.name,
                "snippet": format!("{} · {} — {}", m.edibility_label, m.hymenium_label, m.habitat),
                "url": format!("/champignons#champignon-{}", m.slug),
                "keywords": format!("{} {} {} {} {} {} {} {}", m.latin_name, m.family, m.category_label, m.hymenium_label, m.spore_color, m.identification, m.toxic_lookalikes.join(" "), m.safety_warning),
            }));
        }
        for t in &trees {
            search_items.push(serde_json::json!({
                "kind": "arbre",
                "badge": format!("Arbre · {}", t.category_label),
                "title": t.name,
                "snippet": format!("{} · {} — {}", t.durability_label, t.pci_label, t.uses.join(" · ")),
                "url": format!("/arbres#arbre-{}", t.slug),
                "keywords": format!("{} {} {} {} {} {} {} {} {}", t.latin_name, t.family, t.category_label, t.durability_label, t.soil_climate, t.uses.join(" "), t.identification, t.management, t.safety_warning),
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
            "title": "Les 20 gestes fondamentaux (Potager, Verger & Atelier) & Guide Jour 1",
            "snippet": "10 gestes du potager + 10 gestes du verger et de l'atelier (taille, pralinage, affûtage, faux, nœuds, VAT, perçage, plomberie, port de charge).",
            "url": "/premiers-gestes",
            "keywords": "premiers gestes debutant semer plomber eclaircir repiquer ressuye sarcler biner butter pincer affutage faux noeuds vat multimetre plomberie",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Zéro prérequis • Sciences",
            "title": "Bases de sciences du jardinier & de l'autonomie (16 planches)",
            "snippet": "Ions, pH, humus, silice, osmose, électricité DC/AC, thermique, calories, pH 4,6, biologie cellulaire, génétique de Mendel, cycles C/N, mécanique simple et hydraulique.",
            "url": "/bases-sciences",
            "keywords": "bases sciences physique chimie biologie cellule genetique mendel cycle carbone azote mecanique levier poulie hydraulique pression perte charge ion ph humus",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Simulateur • 4 scénarios",
            "title": "Simulateur « Défi » : Potager, Micro-ferme, Maraîchage pro (BFR) & Crise 15 j",
            "snippet": "Pilotez 4 planches, une micro-ferme autonome, la trésorerie BFR d'une ferme pro ou 15 jours hors-réseau en gestion de crise.",
            "url": "/defi",
            "keywords": "defi simulateur 12 mois saison potager micro-ferme tresorerie bfr crise 15 jours hors-reseau",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Certification A4",
            "title": "Grand Examen Final (36/72 q.) & 7 Diplômes de Spécialité",
            "snippet": "Mode Express 36 questions, Grand Examen Encyclopédique 72 questions et 7 diplômes de spécialité par cycle imprimables au format A4.",
            "url": "/examen",
            "keywords": "examen diplome certificat evaluation 36 72 questions specialite cycle maitre sol vivant",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Répertoire pratique",
            "title": "Les 180 ateliers & calculateurs interactifs",
            "snippet": "Simulateurs, diagnostics guidés, calculateurs d'arrosage, NPK, génétique, serre, pâturage, outillage, silos, BFR, four à pain, galénique, chaux, remorque et santé rurale.",
            "url": "/ateliers",
            "keywords": "ateliers interactifs simulateurs calculateurs exercices pratiques autonomie savon levain feu eau bfr genetique chaux bms remorque serre paturage",
        }));
        search_items.push(serde_json::json!({
            "kind": "atelier",
            "badge": "Bibliothèque",
            "title": "Ressources, livres & portails techniques de référence",
            "snippet": "Ouvrages fondamentaux, guides techniques ITAB/INRAE et portails publics (Géoportail, BRGM, Géorisques, FNPF, ADEME, CSTB).",
            "url": "/ressources",
            "keywords": "ressources livres bibliographie itab inrae geoportail brgm georisques fnpf ademe references ouvrages semences",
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
            "/champignons".into(),
            "/arbres".into(),
            "/diagnostic".into(),
            "/glossaire".into(),
            "/fiches".into(),
            "/ressources".into(),
            "/defi".into(),
            "/examen".into(),
            "/search-index.json".into(),
            "/lexique-index.json".into(),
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
            asset_url("js/page-mushrooms.js"),
            asset_url("js/page-trees.js"),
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
        let lexicon_index_json = build_lexicon_index_json(
            &lexicon_matcher,
            &glossary,
            &crops,
            &fruits,
            &animals,
            &wild_plants,
            &mushrooms,
            &trees,
        );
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
        let mushrooms_json = escape_json_for_script(
            &serde_json::to_string(&mushrooms).unwrap_or_else(|_| "[]".into()),
        );
        let trees_json =
            escape_json_for_script(&serde_json::to_string(&trees).unwrap_or_else(|_| "[]".into()));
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
            mushrooms,
            trees,
            climates,
            diagnostics_categories,
            diagnostics_cases,
            calendar_months,
            sheets,
            dashboard_catalog_json,
            revision_bank_json,
            search_index_json,
            lexicon_index_json,
            crops_json,
            fruits_json,
            animals_json,
            wild_plants_json,
            mushrooms_json,
            trees_json,
            climates_json,
            calendar_json,
            diagnostics_json,
            offline_urls_json,
            lexicon_matcher,
        })
    }

    pub fn published_chapters(&self) -> Vec<&ChapterPage> {
        self.published_order
            .iter()
            .filter_map(|slug| self.chapters_by_slug.get(slug))
            .collect()
    }
}

struct LinkValidationTargets<'a> {
    chapters: &'a HashSet<String>,
    glossary: &'a HashSet<&'a str>,
    crops: &'a HashSet<String>,
    fruits: &'a HashSet<String>,
    animals: &'a HashSet<String>,
    wild_plants: &'a HashSet<String>,
    mushrooms: &'a HashSet<String>,
    trees: &'a HashSet<String>,
    diagnostics: &'a HashSet<String>,
    sheets: &'a HashSet<&'a str>,
}

/// Validates every internal Markdown link `[...](/...)` inside chapter prose so dead links fail fast.
fn validate_internal_markdown_links(
    md: &str,
    chapter_slug: &str,
    targets: &LinkValidationTargets<'_>,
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
            if !targets.chapters.contains(slug) {
                return Err(format!(
                    "Lien interne cassé dans le chapitre {chapter_slug} : {target}"
                ));
            }
        } else if path_no_query == "/glossaire" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("terme-") {
                    if !targets.glossary.contains(slug) {
                        return Err(format!(
                            "Lien glossaire cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/legumes" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("legume-") {
                    if !targets.crops.contains(slug) {
                        return Err(format!(
                            "Lien légume cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/fruits" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("fruit-") {
                    if !targets.fruits.contains(slug) {
                        return Err(format!(
                            "Lien fruit cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/animaux" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("animal-") {
                    if !targets.animals.contains(slug) {
                        return Err(format!(
                            "Lien animal cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/plantes-sauvages" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("sauvage-") {
                    if !targets.wild_plants.contains(slug) {
                        return Err(format!(
                            "Lien plante sauvage cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/champignons" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("champignon-") {
                    if !targets.mushrooms.contains(slug) {
                        return Err(format!(
                            "Lien champignon cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/arbres" {
            if let Some(f) = frag {
                if let Some(slug) = f.strip_prefix("arbre-") {
                    if !targets.trees.contains(slug) {
                        return Err(format!(
                            "Lien arbre cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/diagnostic" {
            if let Some(f) = frag {
                if let Some(id) = f.strip_prefix("cas-") {
                    if !targets.diagnostics.contains(id) {
                        return Err(format!(
                            "Lien diagnostic cassé dans le chapitre {chapter_slug} : {target}"
                        ));
                    }
                }
            }
        } else if path_no_query == "/fiches" {
            if let Some(f) = frag {
                if !targets.sheets.contains(f) {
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
                        "<aside class=\"callout {kind_class}\"><div class=\"callout-title\"><span class=\"callout-icon\" aria-hidden=\"true\">{icon}</span> <span class=\"callout-title-text\">{}</span></div><div class=\"callout-body\">{inner_html}</div></aside>",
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

#[derive(Debug, Clone)]
struct CompiledLexiconRule {
    tokens: Vec<String>,
    raw_first: String,
    case_sensitive: bool,
    kind: &'static str,
    slug: String,
    priority: u8,
    char_len: usize,
    is_verb_single: bool,
}

#[derive(Debug, Clone)]
pub struct LexiconMatcher {
    by_first_word: HashMap<String, Vec<CompiledLexiconRule>>,
}

impl LexiconMatcher {
    pub fn new(
        glossary: &[GlossaryEntry],
        crops: &[CropEntry],
        fruits: &[FruitEntry],
        animals: &[AnimalEntry],
        wild_plants: &[WildPlantEntry],
        mushrooms: &[MushroomEntry],
        trees: &[TreeEntry],
    ) -> Self {
        let mut by_first_word: HashMap<String, Vec<CompiledLexiconRule>> = HashMap::new();
        let mut seen_keys: HashSet<(String, String, String)> = HashSet::new();

        // Priority order on exact same pattern length: glossary (0) < wild_plant (1) < mushroom (2) < tree (2) < animal (3) < crop (4) < fruit (5)
        for g in glossary {
            let base = g.term.split('(').next().unwrap_or(&g.term).trim();
            add_pattern_to_index(
                &mut by_first_word,
                &mut seen_keys,
                base,
                "glossary",
                &g.slug,
                0,
            );
            for alias in &g.aliases {
                add_pattern_to_index(
                    &mut by_first_word,
                    &mut seen_keys,
                    alias.trim(),
                    "glossary",
                    &g.slug,
                    0,
                );
            }
        }

        for w in wild_plants {
            for pat in wild_plant_patterns(w) {
                add_pattern_to_index(
                    &mut by_first_word,
                    &mut seen_keys,
                    &pat,
                    "wild_plant",
                    &w.slug,
                    1,
                );
            }
        }

        for m in mushrooms {
            for pat in mushroom_patterns(m) {
                add_pattern_to_index(
                    &mut by_first_word,
                    &mut seen_keys,
                    &pat,
                    "mushroom",
                    &m.slug,
                    2,
                );
            }
        }

        for t in trees {
            for pat in tree_patterns(t) {
                add_pattern_to_index(&mut by_first_word, &mut seen_keys, &pat, "tree", &t.slug, 2);
            }
        }

        for a in animals {
            for pat in animal_patterns(a) {
                add_pattern_to_index(
                    &mut by_first_word,
                    &mut seen_keys,
                    &pat,
                    "animal",
                    &a.slug,
                    3,
                );
            }
        }

        for c in crops {
            for pat in crop_patterns(c) {
                add_pattern_to_index(&mut by_first_word, &mut seen_keys, &pat, "crop", &c.slug, 4);
            }
        }

        for f in fruits {
            for pat in fruit_patterns(f) {
                add_pattern_to_index(
                    &mut by_first_word,
                    &mut seen_keys,
                    &pat,
                    "fruit",
                    &f.slug,
                    4,
                );
            }
        }

        for rules in by_first_word.values_mut() {
            rules.sort_by(|a, b| {
                b.tokens
                    .len()
                    .cmp(&a.tokens.len())
                    .then_with(|| b.char_len.cmp(&a.char_len))
                    .then_with(|| a.priority.cmp(&b.priority))
            });
        }

        Self { by_first_word }
    }

    /// Annotates EVERY prose occurrence of glossary terms, vegetables, fruits, animals, and wild plants
    /// (including French plurals, agreements, and conjugated verb forms), skipping forbidden HTML tags.
    pub fn annotate_html(&self, html: &str, exclude_self: Option<(&str, &str)>) -> String {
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
                    "a" | "title"
                        | "header"
                        | "nav"
                        | "footer"
                        | "h1"
                        | "h2"
                        | "h3"
                        | "h4"
                        | "h5"
                        | "h6"
                        | "code"
                        | "pre"
                        | "svg"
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
                if skip_depth > 0 {
                    out.push_str(text);
                } else {
                    self.annotate_text_node(text, exclude_self, &mut out);
                }
            }
        }
        out
    }

    fn annotate_text_node(&self, text: &str, exclude_self: Option<(&str, &str)>, out: &mut String) {
        if text.trim().is_empty() {
            out.push_str(text);
            return;
        }
        let tokens = tokenize_text_node(text);
        if tokens.is_empty() {
            out.push_str(text);
            return;
        }

        let mut cursor = 0usize;
        let mut ti = 0usize;
        while ti < tokens.len() {
            let tok = &tokens[ti];
            let mut matched_rule: Option<(&CompiledLexiconRule, usize)> = None;

            if let Some(rules) = self.by_first_word.get(&tok.lower) {
                for rule in rules {
                    if let Some((ex_kind, ex_slug)) = exclude_self {
                        if rule.kind == ex_kind && rule.slug == ex_slug {
                            continue;
                        }
                    }
                    let needed = rule.tokens.len();
                    if ti + needed > tokens.len() {
                        continue;
                    }
                    if rule.case_sensitive {
                        if needed == 1 {
                            if tok.raw != rule.raw_first {
                                continue;
                            }
                        } else if !tokens_match_exact_case(text, &tokens[ti..ti + needed], rule) {
                            continue;
                        }
                    } else if needed == 1 {
                        // First-word bucket already matched either exact or inflected form.
                        if !rule.is_verb_single
                            && !single_token_matches_rule(&tok.lower, &rule.tokens[0])
                        {
                            continue;
                        }
                    } else if !multi_tokens_match(text, &tokens[ti..ti + needed], rule) {
                        continue;
                    }

                    matched_rule = Some((rule, needed));
                    break;
                }
            }

            if let Some((rule, count)) = matched_rule {
                let match_start = tokens[ti].start;
                let match_end = tokens[ti + count - 1].end;
                out.push_str(&text[cursor..match_start]);
                let matched_slice = &text[match_start..match_end];
                out.push_str("<button type=\"button\" class=\"glossary-inline-term glossary-kind-");
                out.push_str(rule.kind);
                out.push_str("\" data-ref-kind=\"");
                out.push_str(rule.kind);
                out.push_str("\" data-ref-slug=\"");
                out.push_str(&escape_html(&rule.slug));
                out.push_str("\">");
                out.push_str(matched_slice);
                out.push_str("</button>");
                cursor = match_end;
                ti += count;
            } else {
                ti += 1;
            }
        }
        out.push_str(&text[cursor..]);
    }
}

struct TextToken<'a> {
    start: usize,
    end: usize,
    raw: &'a str,
    lower: String,
}

fn is_token_char(c: char) -> bool {
    c.is_alphanumeric() || c == '-' || c == 'µ'
}

/// Short acronyms (`pH`, `CAH`, `AB`) and 1–2 letter chemical/scientific symbols
/// (`Ca`, `Cl`, `Fe`, `Aw`, `Bt`, `F1`) stay case-sensitive so `CA` (chiffre d'affaires)
/// or `cL`/`CL` never false-link. Ordinary 3+ letter nouns (`Fer`, `eau`, `ion`) match
/// regardless of capitalisation so chapter prose can link them.
fn is_case_sensitive_short_pattern(raw: &str) -> bool {
    let letters: Vec<char> = raw.chars().filter(|c| c.is_alphabetic()).collect();
    if letters.is_empty() {
        return raw.chars().count() < 4;
    }
    let all_upper = letters.iter().all(|c| c.is_uppercase());
    let capitalized = letters[0].is_uppercase() && letters.iter().skip(1).all(|c| c.is_lowercase());
    let short_symbol = capitalized && letters.len() <= 2;
    let mixed_acronym = letters.iter().any(|c| c.is_uppercase()) && !all_upper && !capitalized;
    all_upper || short_symbol || mixed_acronym
}

fn html_entity_len(s: &str) -> Option<usize> {
    if !s.starts_with('&') {
        return None;
    }
    let max_scan = s.len().min(12);
    for (j, &b) in s.as_bytes()[..max_scan].iter().enumerate().skip(1) {
        if b == b';' && j >= 2 {
            return Some(j + 1);
        }
        if !(b.is_ascii_alphanumeric() || b == b'#') {
            return None;
        }
    }
    None
}

fn tokenize_text_node(text: &str) -> Vec<TextToken<'_>> {
    let mut tokens = Vec::new();
    let mut i = 0;
    let len = text.len();
    while i < len {
        let rest = &text[i..];
        if let Some(ent_len) = html_entity_len(rest) {
            i += ent_len;
            continue;
        }
        let Some(ch) = rest.chars().next() else {
            break;
        };
        if is_token_char(ch) {
            let start = i;
            i += ch.len_utf8();
            while i < len {
                let r = &text[i..];
                if html_entity_len(r).is_some() {
                    break;
                }
                let Some(nc) = r.chars().next() else {
                    break;
                };
                if is_token_char(nc) {
                    i += nc.len_utf8();
                } else {
                    break;
                }
            }
            let raw_full = &text[start..i];
            let trimmed_start_offset = raw_full
                .find(|c: char| c != '-' && c != '/')
                .unwrap_or(raw_full.len());
            let trimmed_end_len = raw_full
                .rfind(|c: char| c != '-' && c != '/')
                .map(|idx| idx + raw_full[idx..].chars().next().map_or(0, char::len_utf8))
                .unwrap_or(0);
            if trimmed_start_offset < trimmed_end_len {
                let s = start + trimmed_start_offset;
                let e = start + trimmed_end_len;
                let raw = &text[s..e];
                tokens.push(TextToken {
                    start: s,
                    end: e,
                    raw,
                    lower: raw.to_lowercase(),
                });
            }
        } else {
            i += ch.len_utf8();
        }
    }
    tokens
}

fn is_join_separator(sep: &str) -> bool {
    let mut s = sep;
    while !s.is_empty() {
        if let Some(rest) = s
            .strip_prefix("&#x27;")
            .or_else(|| s.strip_prefix("&#39;"))
            .or_else(|| s.strip_prefix("&nbsp;"))
        {
            s = rest;
            continue;
        }
        let Some(c) = s.chars().next() else {
            break;
        };
        if c.is_whitespace() || c == '\'' || c == '\u{2019}' || c == '\u{00A0}' || c == '/' {
            s = &s[c.len_utf8()..];
        } else {
            return false;
        }
    }
    true
}

fn tokens_match_exact_case(
    text: &str,
    slice: &[TextToken<'_>],
    rule: &CompiledLexiconRule,
) -> bool {
    if slice.len() != rule.tokens.len() {
        return false;
    }
    if slice[0].raw != rule.raw_first {
        return false;
    }
    for k in 1..slice.len() {
        let sep = &text[slice[k - 1].end..slice[k].start];
        if !is_join_separator(sep) {
            return false;
        }
        if slice[k].lower != rule.tokens[k] {
            return false;
        }
    }
    true
}

fn multi_tokens_match(text: &str, slice: &[TextToken<'_>], rule: &CompiledLexiconRule) -> bool {
    if slice.len() != rule.tokens.len() {
        return false;
    }
    for k in 1..slice.len() {
        let sep = &text[slice[k - 1].end..slice[k].start];
        if !is_join_separator(sep) {
            return false;
        }
        if !single_token_matches_rule(&slice[k].lower, &rule.tokens[k]) {
            return false;
        }
    }
    true
}

fn single_token_matches_rule(cand_lower: &str, base_lower: &str) -> bool {
    if cand_lower == base_lower {
        return true;
    }
    let base_chars = base_lower.chars().count();
    if base_chars < 4 {
        return false;
    }
    for form in expand_french_noun_adj_forms(base_lower) {
        if cand_lower == form {
            return true;
        }
    }
    false
}

fn is_french_conjugatable_verb(lower: &str) -> bool {
    matches!(
        lower,
        "occulter"
            | "repiquer"
            | "greffer"
            | "bêcher"
            | "pailler"
            | "palisser"
            | "tuteurer"
            | "sarcler"
            | "biner"
            | "butter"
            | "pincer"
            | "étêter"
            | "plomber"
            | "borner"
            | "habiller"
            | "décompacter"
            | "éclaircir"
            | "marcotter"
            | "bouturer"
            | "composter"
            | "polliniser"
            | "semer"
            | "pré-germer"
    )
}

fn expand_french_verb_forms(infinitive: &str) -> Vec<String> {
    let mut forms = vec![infinitive.to_string()];
    if let Some(stem) = infinitive.strip_suffix("er") {
        let stem_c = stem.ends_with('c');
        let stem_g = stem.ends_with('g');
        // Stem-changing verbs like semer -> sème / sèmera
        let accented_stem = if infinitive == "semer" {
            Some("sèm".to_string())
        } else {
            None
        };
        let pres_stem = accented_stem.as_deref().unwrap_or(stem);

        let avoid_bare_e = matches!(
            infinitive,
            "bêcher" | "pailler" | "borner" | "butter" | "pincer"
        );
        if !avoid_bare_e {
            forms.push(format!("{pres_stem}e"));
            forms.push(format!("{pres_stem}es"));
        }
        forms.push(format!("{pres_stem}ent"));
        forms.push(format!("{stem}ez"));
        forms.push(format!("{stem}ions"));
        forms.push(format!("{stem}iez"));
        if stem_c {
            let c_stem = &stem[..stem.len() - 1];
            forms.push(format!("{c_stem}çons"));
            forms.push(format!("{c_stem}çais"));
            forms.push(format!("{c_stem}çait"));
            forms.push(format!("{c_stem}çaient"));
            forms.push(format!("{c_stem}çant"));
        } else if stem_g {
            forms.push(format!("{stem}eons"));
            forms.push(format!("{stem}eais"));
            forms.push(format!("{stem}eait"));
            forms.push(format!("{stem}eaient"));
            forms.push(format!("{stem}eant"));
        } else {
            forms.push(format!("{stem}ons"));
            forms.push(format!("{stem}ais"));
            forms.push(format!("{stem}ait"));
            forms.push(format!("{stem}aient"));
            forms.push(format!("{stem}ant"));
        }
        let fut_stem = accented_stem.as_deref().unwrap_or(stem);
        forms.push(format!("{fut_stem}erai"));
        forms.push(format!("{fut_stem}eras"));
        forms.push(format!("{fut_stem}era"));
        forms.push(format!("{fut_stem}erons"));
        forms.push(format!("{fut_stem}erez"));
        forms.push(format!("{fut_stem}eront"));
        forms.push(format!("{stem}é"));
        forms.push(format!("{stem}ée"));
        forms.push(format!("{stem}és"));
        forms.push(format!("{stem}ées"));
    } else if let Some(stem) = infinitive.strip_suffix("ir") {
        forms.push(format!("{stem}is"));
        forms.push(format!("{stem}it"));
        forms.push(format!("{stem}issons"));
        forms.push(format!("{stem}issez"));
        forms.push(format!("{stem}issent"));
        forms.push(format!("{stem}issais"));
        forms.push(format!("{stem}issait"));
        forms.push(format!("{stem}issaient"));
        forms.push(format!("{stem}issant"));
        forms.push(format!("{stem}irai"));
        forms.push(format!("{stem}ira"));
        forms.push(format!("{stem}iront"));
        forms.push(format!("{stem}i"));
        forms.push(format!("{stem}ie"));
        forms.push(format!("{stem}ies"));
    }
    forms
}

fn expand_french_noun_adj_forms(word: &str) -> Vec<String> {
    let mut forms = vec![word.to_string()];
    if word.chars().count() < 4 {
        return forms;
    }
    if word.ends_with("eau") || word.ends_with("eu") || matches!(word, "chou" | "caillou" | "hibou")
    {
        forms.push(format!("{word}x"));
    } else if let Some(stem) = word.strip_suffix("al") {
        forms.push(format!("{stem}aux"));
        forms.push(format!("{word}e"));
        forms.push(format!("{word}es"));
    } else if let Some(stem) = word.strip_suffix("if") {
        forms.push(format!("{word}s"));
        forms.push(format!("{stem}ive"));
        forms.push(format!("{stem}ives"));
    } else if let Some(stem) = word.strip_suffix("eux") {
        forms.push(format!("{stem}euse"));
        forms.push(format!("{stem}euses"));
    } else if word.ends_with('é') {
        forms.push(format!("{word}s"));
        forms.push(format!("{word}e"));
        forms.push(format!("{word}es"));
    } else if let Some(stem) = word.strip_suffix("er") {
        forms.push(format!("{word}s"));
        forms.push(format!("{stem}ère"));
        forms.push(format!("{stem}ères"));
    } else if let Some(stem) = word.strip_suffix("eur") {
        forms.push(format!("{word}s"));
        forms.push(format!("{stem}rice"));
        forms.push(format!("{stem}rices"));
        forms.push(format!("{stem}euse"));
        forms.push(format!("{stem}euses"));
    } else if word.ends_with('s') || word.ends_with('x') || word.ends_with('z') {
        // Also allow singular if pattern itself was given in plural (e.g. "fanes" -> "fane")
        if let Some(sing) = word.strip_suffix('s') {
            if sing.chars().count() >= 4 {
                forms.push(sing.to_string());
            }
        }
    } else {
        forms.push(format!("{word}s"));
    }
    forms
}

fn add_pattern_to_index(
    by_first_word: &mut HashMap<String, Vec<CompiledLexiconRule>>,
    seen_keys: &mut HashSet<(String, String, String)>,
    pattern: &str,
    kind: &'static str,
    slug: &str,
    priority: u8,
) {
    let trimmed = pattern.trim();
    let char_len = trimmed.chars().count();
    if char_len < 2 {
        return;
    }
    let toks = tokenize_text_node(trimmed);
    if toks.is_empty() {
        return;
    }
    let token_lowers: Vec<String> = toks.iter().map(|t| t.lower.clone()).collect();
    let raw_first = toks[0].raw.to_string();
    let case_sensitive = token_lowers.len() == 1 && is_case_sensitive_short_pattern(&raw_first);

    let key = (token_lowers.join(" "), kind.to_string(), slug.to_string());
    if !seen_keys.insert(key) {
        return;
    }

    let is_verb_single =
        token_lowers.len() == 1 && !case_sensitive && is_french_conjugatable_verb(&token_lowers[0]);

    let first_variants: Vec<String> = if case_sensitive {
        vec![token_lowers[0].clone()]
    } else if is_verb_single {
        expand_french_verb_forms(&token_lowers[0])
    } else {
        expand_french_noun_adj_forms(&token_lowers[0])
    };

    let rule = CompiledLexiconRule {
        tokens: token_lowers,
        raw_first,
        case_sensitive,
        kind,
        slug: slug.to_string(),
        priority,
        char_len,
        is_verb_single,
    };

    for variant in first_variants {
        by_first_word.entry(variant).or_default().push(rule.clone());
    }
}

fn crop_patterns(c: &CropEntry) -> Vec<String> {
    let mut out: Vec<String> = c.aliases.clone();
    let base = c.name.split('(').next().unwrap_or(&c.name).trim();
    out.push(base.to_string());
    match c.slug.as_str() {
        "radis" => out.extend(
            ["radis", "radis noir", "radis de 18 jours"]
                .into_iter()
                .map(String::from),
        ),
        "laitue" => out.extend(
            ["laitue", "batavia", "romaine"]
                .into_iter()
                .map(String::from),
        ),
        "roquette-mesclun" => out.extend(["roquette", "mesclun"].into_iter().map(String::from)),
        "haricot-vert" => out.extend(
            ["haricot", "haricot vert", "haricot nain", "haricot à rames"]
                .into_iter()
                .map(String::from),
        ),
        "feve" => out.push("fève".into()),
        "petit-pois" => out.extend(["petit pois", "pois"].into_iter().map(String::from)),
        "courgette" => out.push("courgette".into()),
        "concombre" => out.extend(["concombre", "cornichon"].into_iter().map(String::from)),
        "courge-potimarron" => out.extend(
            ["courge", "potimarron", "butternut"]
                .into_iter()
                .map(String::from),
        ),
        "tomate" => out.extend(["tomate", "tomate cerise"].into_iter().map(String::from)),
        "poivron-piment" => out.extend(["poivron", "piment"].into_iter().map(String::from)),
        "aubergine" => out.push("aubergine".into()),
        "pomme-de-terre" => out.push("pomme de terre".into()),
        "carotte" => out.push("carotte".into()),
        "panais" => out.push("panais".into()),
        "fenouil" => out.push("fenouil".into()),
        "betterave" => out.push("betterave".into()),
        "blette" => out.extend(["blette", "poirée"].into_iter().map(String::from)),
        "epinard" => out.push("épinard".into()),
        "mache" => out.extend(["mâche", "doucette"].into_iter().map(String::from)),
        "oignon" => out.push("oignon".into()),
        "ail-echalote" => out.extend(["ail", "échalote"].into_iter().map(String::from)),
        "poireau" => out.push("poireau".into()),
        "chou-pomme-kale" => out.extend(
            ["chou", "chou pommé", "chou kale", "kale"]
                .into_iter()
                .map(String::from),
        ),
        "brocoli" => out.push("brocoli".into()),
        "navet" => out.push("navet".into()),
        "fraise" => {}      // Handled via fruit "fraisier"
        "framboisier" => {} // Handled via fruit "framboisier"
        "basilic-annuelles" => out.push("basilic".into()),
        "persil-ciboulette" => out.extend(["persil", "ciboulette"].into_iter().map(String::from)),
        "aromatiques-vivaces" => out.extend(
            ["thym", "romarin", "sauge", "origan"]
                .into_iter()
                .map(String::from),
        ),
        "rhubarbe-vivaces" => out.push("rhubarbe".into()),
        "celeri" => out.extend(
            ["céleri", "céleri-rave", "céleri-branche"]
                .into_iter()
                .map(String::from),
        ),
        "chou-fleur" => out.push("chou-fleur".into()),
        "chou-bruxelles" => out.push("chou de Bruxelles".into()),
        "melon" => out.push("melon".into()),
        "patate-douce" => out.push("patate douce".into()),
        "asperge" => out.push("asperge".into()),
        "artichaut" => out.push("artichaut".into()),
        "chicoree-scarole" => out.extend(
            ["chicorée", "scarole", "frisée"]
                .into_iter()
                .map(String::from),
        ),
        "cassis-groseillier" => {} // Handled via fruit "cassis-groseillier"
        "mais-doux" => out.extend(["maïs", "maïs doux"].into_iter().map(String::from)),
        "oseille" => out.push("oseille".into()),
        "aneth-coriandre" => out.extend(["aneth", "coriandre"].into_iter().map(String::from)),
        "topinambour" => out.push("topinambour".into()),
        "claytone-cuba" => out.extend(
            ["claytone", "claytone de Cuba", "pourpier d'hiver"]
                .into_iter()
                .map(String::from),
        ),
        "tetragone" => out.extend(
            ["tétragone", "tétragone cornue"]
                .into_iter()
                .map(String::from),
        ),
        "pois-chiche-lentille" => {
            out.extend(["pois chiche", "lentille"].into_iter().map(String::from))
        }
        _ => {}
    }
    // Avoid overlapping fruit slugs that exist in both crops & fruits
    if matches!(
        c.slug.as_str(),
        "fraise" | "framboisier" | "cassis-groseillier"
    ) {
        out.clear();
    }
    out
}

fn fruit_patterns(f: &FruitEntry) -> Vec<String> {
    let mut out: Vec<String> = f.aliases.clone();
    let base = f.name.split('(').next().unwrap_or(&f.name).trim();
    if !base.contains('&') {
        out.push(base.to_string());
    }
    match f.slug.as_str() {
        "fraisier" => out.extend(["fraisier", "fraise"].into_iter().map(String::from)),
        "framboisier" => out.extend(["framboisier", "framboise"].into_iter().map(String::from)),
        "cassis-groseillier" => out.extend(
            ["cassis", "cassissier", "groseillier", "groseille"]
                .into_iter()
                .map(String::from),
        ),
        "groseillier-maquereau" => out.push("groseillier à maquereau".into()),
        "casseille" => out.extend(["casseille", "josta"].into_iter().map(String::from)),
        "mure-sans-epines" => out.push("mûrier sans épines".into()),
        "myrtillier" => out.extend(["myrtillier", "myrtille"].into_iter().map(String::from)),
        "baie-de-mai" => out.extend(
            ["baie de mai", "camérisier", "haskap"]
                .into_iter()
                .map(String::from),
        ),
        "amelanchier" => out.push("amélanchier".into()),
        "sureau-noir" => {} // Handled via wild_plant "sureau-noir"
        "argousier" => out.push("argousier".into()),
        "aronia" => out.push("aronia".into()),
        "goji" => out.extend(["goji", "baie de goji"].into_iter().map(String::from)),
        "vigne" => out.extend(["vigne", "raisin"].into_iter().map(String::from)),
        "kiwi-kiwai" => out.extend(["kiwi", "kiwaï"].into_iter().map(String::from)),
        "passiflore" => out.extend(
            ["passiflore", "fruit de la passion"]
                .into_iter()
                .map(String::from),
        ),
        "pommier" => out.push("pommier".into()),
        "poirier" => out.push("poirier".into()),
        "cognassier" => out.extend(["cognassier", "coing"].into_iter().map(String::from)),
        "neflier" => out.extend(["néflier", "nèfle"].into_iter().map(String::from)),
        "nashi" => out.push("nashi".into()),
        "cerisier" => out.extend(["cerisier", "cerise"].into_iter().map(String::from)),
        "prunier" => out.extend(
            ["prunier", "prune", "mirabelle", "quetsche"]
                .into_iter()
                .map(String::from),
        ),
        "pecher" => out.extend(["pêcher", "brugnonier"].into_iter().map(String::from)),
        "abricotier" => out.extend(["abricotier", "abricot"].into_iter().map(String::from)),
        "figuier" => out.extend(["figuier", "figue"].into_iter().map(String::from)),
        "plaqueminier-kaki" => out.extend(["plaqueminier", "kaki"].into_iter().map(String::from)),
        "grenadier" => out.push("grenadier".into()),
        "asiminier" => out.extend(["asiminier", "paw-paw"].into_iter().map(String::from)),
        "feijoa" => out.push("feijoa".into()),
        "olivier" => out.push("olivier".into()),
        "murier-arbre" => out.extend(
            ["mûrier noir", "mûrier blanc"]
                .into_iter()
                .map(String::from),
        ),
        "jujubier" => out.push("jujubier".into()),
        "citronnier" => out.push("citronnier".into()),
        "yuzu-mandarinier" => out.extend(["yuzu", "mandarinier"].into_iter().map(String::from)),
        "kumquat" => out.push("kumquat".into()),
        "noisetier" => out.extend(["noisetier", "noisette"].into_iter().map(String::from)),
        "noyer" => out.push("noyer".into()),
        "chataignier" => out.extend(["châtaignier", "châtaigne"].into_iter().map(String::from)),
        "amandier" => out.extend(["amandier", "amande"].into_iter().map(String::from)),
        _ => {}
    }
    if f.slug == "sureau-noir" {
        out.clear();
    }
    out
}

fn animal_patterns(a: &AnimalEntry) -> Vec<String> {
    let mut out: Vec<String> = a.aliases.clone();
    let base = a.name.split('(').next().unwrap_or(&a.name).trim();
    if !base.contains('&') {
        out.push(base.to_string());
    }
    match a.slug.as_str() {
        "poule-pondeuse" => out.extend(["poule", "poule pondeuse"].into_iter().map(String::from)),
        "canard-coureur-indien" => out.extend(
            ["canard coureur", "canard coureur indien", "coureur indien"]
                .into_iter()
                .map(String::from),
        ),
        "oie-fermiere" => out.extend(["oie", "oie fermière"].into_iter().map(String::from)),
        "caille-japon" => out.extend(["caille", "caille du Japon"].into_iter().map(String::from)),
        "lapin-fermier" => out.extend(["lapin", "lapin fermier"].into_iter().map(String::from)),
        "pigeon-fermier" => out.push("pigeon".into()),
        "chevre-laitiere" => {
            out.extend(["chèvre", "chèvre laitière"].into_iter().map(String::from))
        }
        "brebis-mouton" => out.extend(["brebis", "mouton"].into_iter().map(String::from)),
        "vache-laitiere" => out.extend(["vache", "vache laitière"].into_iter().map(String::from)),
        "ane-maraicher" => out.push("âne maraîcher".into()),
        "cheval-de-trait" => out.push("cheval de trait".into()),
        "abeille-domestique" => out.extend(
            ["abeille", "abeille domestique"]
                .into_iter()
                .map(String::from),
        ),
        "osmie-rousse" => out.extend(["osmie", "osmie rousse"].into_iter().map(String::from)),
        "bourdon-terrestre" => out.extend(
            ["bourdon", "bourdon terrestre"]
                .into_iter()
                .map(String::from),
        ),
        "ver-de-terre-anecique" => out.extend(
            [
                "ver de terre",
                "vers de terre",
                "lombric",
                "anécique",
                "épigé",
                "endogé",
            ]
            .into_iter()
            .map(String::from),
        ),
        "coccinelle" => out.extend(
            ["coccinelle", "coccinelle à sept points"]
                .into_iter()
                .map(String::from),
        ),
        "syrphe" => out.extend(["syrphe", "syrphe ceinturé"].into_iter().map(String::from)),
        "chrysope" => out.extend(["chrysope", "chrysope verte"].into_iter().map(String::from)),
        "carabe-dore" => out.extend(["carabe", "carabe doré"].into_iter().map(String::from)),
        "perce-oreille" => out.extend(["perce-oreille", "forficule"].into_iter().map(String::from)),
        "herisson" => out.extend(
            ["hérisson", "hérisson d'Europe"]
                .into_iter()
                .map(String::from),
        ),
        "crapaud-commun" => out.extend(
            ["crapaud", "crapaud commun", "grenouille"]
                .into_iter()
                .map(String::from),
        ),
        "mesange" => out.extend(
            ["mésange", "mésange charbonnière", "mésange bleue"]
                .into_iter()
                .map(String::from),
        ),
        "pipistrelle" => out.extend(
            ["chauve-souris", "pipistrelle"]
                .into_iter()
                .map(String::from),
        ),
        _ => {}
    }
    out
}

fn wild_plant_patterns(w: &WildPlantEntry) -> Vec<String> {
    let mut out: Vec<String> = w.aliases.clone();
    let base = w.name.split('(').next().unwrap_or(&w.name).trim();
    if !base.contains('&') && base.to_lowercase() != "souci officinal" {
        out.push(base.to_string());
    }
    match w.slug.as_str() {
        "ortie-dioique" => out.extend(["ortie", "grande ortie"].into_iter().map(String::from)),
        "pissenlit" => out.extend(["pissenlit", "dent-de-lion"].into_iter().map(String::from)),
        "plantain-lanceole" => out.extend(
            ["plantain", "plantain lancéolé", "grand plantain"]
                .into_iter()
                .map(String::from),
        ),
        "ail-des-ours" => out.push("ail des ours".into()),
        "alliaire-officinale" => {
            out.extend(["alliaire", "herbe à ail"].into_iter().map(String::from))
        }
        "chenopode-blanc" => out.extend(
            ["chénopode", "chénopode blanc", "épinard sauvage"]
                .into_iter()
                .map(String::from),
        ),
        "stellaire-moyenne" => out.extend(
            ["mouron blanc", "stellaire moyenne"]
                .into_iter()
                .map(String::from),
        ),
        "berce-commune" => out.extend(["berce", "berce commune"].into_iter().map(String::from)),
        "egopode-podagraire" => out.extend(
            ["égopode", "herbe aux goutteux"]
                .into_iter()
                .map(String::from),
        ),
        "petite-oseille" => out.push("petite oseille".into()),
        "pourpier-maraicher" => out.extend(
            ["pourpier", "pourpier sauvage", "pourpier maraîcher"]
                .into_iter()
                .map(String::from),
        ),
        "lierre-terrestre" => out.extend(
            ["lierre terrestre", "gléchome"]
                .into_iter()
                .map(String::from),
        ),
        "sureau-noir" => out.extend(["sureau", "sureau noir"].into_iter().map(String::from)),
        "ronce-commune" => out.extend(["ronce", "ronce commune"].into_iter().map(String::from)),
        "eglantier" => out.extend(["églantier", "cynorrhodon"].into_iter().map(String::from)),
        "aubepine" => out.push("aubépine".into()),
        "noisetier-sauvage" => out.push("coudrier".into()),
        "chene-glands" => out.extend(["chêne", "gland"].into_iter().map(String::from)),
        "tilleul" => out.push("tilleul".into()),
        "paquerette" => out.push("pâquerette".into()),
        "violette-odorante" => out.push("violette odorante".into()),
        "reine-des-pres" => out.extend(["reine-des-prés", "ulmaire"].into_iter().map(String::from)),
        "achillee-millefeuille" => out.extend(
            ["achillée", "achillée millefeuille"]
                .into_iter()
                .map(String::from),
        ),
        "millepertuis-perfore" => out.push("millepertuis".into()),
        "camomille-matricaire" => out.extend(
            ["camomille", "camomille matricaire"]
                .into_iter()
                .map(String::from),
        ),
        "consoude-officinale" => out.extend(
            ["consoude", "consoude officinale"]
                .into_iter()
                .map(String::from),
        ),
        "mauve-sylvestre" => out.push("mauve sylvestre".into()),
        "souci-calendula" => out.extend(
            ["souci officinal", "calendula"]
                .into_iter()
                .map(String::from),
        ),
        "thym-serpolet" => out.extend(["thym serpolet", "serpolet"].into_iter().map(String::from)),
        "prele-des-champs" => {
            out.extend(["prêle", "prêle des champs"].into_iter().map(String::from))
        }
        "saule-osier" => out.extend(
            ["osier", "saule des vanniers", "saule blanc"]
                .into_iter()
                .map(String::from),
        ),
        "lierre-grimpant" => out.push("lierre grimpant".into()),
        "bouleau-verruqueux" => out.push("bouleau".into()),
        "clematite-vigne-blanche" => out.extend(
            ["clématite", "clématite vigne-blanche"]
                .into_iter()
                .map(String::from),
        ),
        "noyer-commun" => out.push("brou de noix".into()),
        "amadouvier" => out.push("amadouvier".into()),
        "chiendent-rampant" => out.extend(
            ["chiendent", "chiendent rampant"]
                .into_iter()
                .map(String::from),
        ),
        "liseron-des-champs" => out.extend(
            ["liseron", "liseron des champs", "liseron des haies"]
                .into_iter()
                .map(String::from),
        ),
        "rumex-patience" => out.extend(["rumex", "patience sauvage"].into_iter().map(String::from)),
        _ => {}
    }
    out
}

fn mushroom_patterns(m: &MushroomEntry) -> Vec<String> {
    let mut out: Vec<String> = m.aliases.clone();
    let base = m.name.split('(').next().unwrap_or(&m.name).trim();
    if !base.contains('&') && base.len() >= 4 {
        out.push(base.to_string());
    }
    out
}

fn tree_patterns(t: &TreeEntry) -> Vec<String> {
    let mut out: Vec<String> = t
        .aliases
        .iter()
        .filter(|a| a.trim().chars().count() >= 4)
        .cloned()
        .collect();
    let base = t.name.split('(').next().unwrap_or(&t.name).trim();
    if !base.contains('&') && base.chars().count() >= 4 {
        out.push(base.to_string());
    }
    out
}

fn crop_category_fr(cat: &str) -> &'static str {
    match cat {
        "racine" => "Légume-racine ou tubercule",
        "feuille" => "Légume-feuille",
        "fruit" => "Légume-fruit",
        "graine" => "Légume-graine",
        "bulbe" => "Légume-bulbe",
        "vivace" => "Légume ou petit fruit vivace",
        "aromatique" => "Plante aromatique",
        _ => "Légume potager",
    }
}

fn build_crop_summary_text(c: &CropEntry) -> String {
    format!(
        "{} de la famille des {} (niveau {}). Installation : {}. Espacement : {} · Soleil : {} · Eau : {}. Geste clé : {}",
        crop_category_fr(&c.category),
        c.family,
        c.difficulty,
        c.mode,
        c.spacing,
        c.sun_hours,
        c.water_need,
        c.key_gesture
    )
}

fn build_fruit_summary_text(f: &FruitEntry) -> String {
    format!(
        "{} ({}, famille des {}, rusticité {}, {}). {} Geste clé : {}",
        f.category_label,
        f.latin_name,
        f.family,
        f.hardiness_label,
        f.pollination_label,
        f.summary,
        f.key_gesture
    )
}

fn build_animal_summary_text(a: &AnimalEntry) -> String {
    format!(
        "{} ({}). {} Geste clé : {}",
        a.category_label, a.latin_name, a.role_summary, a.key_gesture
    )
}

fn build_wild_plant_summary_text(w: &WildPlantEntry) -> String {
    format!(
        "Plante sauvage ({}, famille des {}) — {}. Identification : {} Usages : {}",
        w.latin_name, w.family, w.edibility_label, w.identification, w.uses
    )
}

fn build_mushroom_summary_text(m: &MushroomEntry) -> String {
    format!(
        "Champignon ({}, famille des {}) — {}. Hyménium : {} · Sporée : {}. Identification : {} Sécurité : {}",
        m.latin_name, m.family, m.edibility_label, m.hymenium_label, m.spore_color, m.identification, m.safety_warning
    )
}

fn build_tree_summary_text(t: &TreeEntry) -> String {
    format!(
        "Arbre / essence ({}, famille des {}) — {} · {}. Usages : {}. Conduite : {} Sécurité : {}",
        t.latin_name,
        t.family,
        t.durability_label,
        t.pci_label,
        t.uses.join(", "),
        t.management,
        t.safety_warning
    )
}

#[allow(clippy::too_many_arguments)]
fn build_lexicon_index_json(
    matcher: &LexiconMatcher,
    glossary: &[GlossaryEntry],
    crops: &[CropEntry],
    fruits: &[FruitEntry],
    animals: &[AnimalEntry],
    wild_plants: &[WildPlantEntry],
    mushrooms: &[MushroomEntry],
    trees: &[TreeEntry],
) -> String {
    let mut map = serde_json::Map::new();

    for g in glossary {
        let key = format!("glossary:{}", g.slug);
        map.insert(
            key,
            serde_json::json!({
                "kind": "glossary",
                "kind_label": format!("Glossaire · {}", g.category_label),
                "slug": g.slug,
                "title": g.term,
                "image_url": g.image_url,
                "body_html": g.definition_html,
                "detail_url": format!("/glossaire#terme-{}", g.slug),
                "detail_label": "Voir dans le glossaire →",
                "chapter_slug": g.chapter_slug,
                "chapter_number": g.chapter_number,
            }),
        );
    }

    for c in crops {
        let key = format!("crop:{}", c.slug);
        let summary_raw = build_crop_summary_text(c);
        let body_html = matcher.annotate_html(&escape_html(&summary_raw), Some(("crop", &c.slug)));
        map.insert(
            key,
            serde_json::json!({
                "kind": "crop",
                "kind_label": format!("Légume · {}", c.family),
                "slug": c.slug,
                "title": c.name,
                "image_url": c.image_url,
                "body_html": body_html,
                "detail_url": format!("/legumes#legume-{}", c.slug),
                "detail_label": "Voir la fiche légume →",
                "chapter_slug": c.chapter_slug,
                "chapter_number": c.chapter_number,
            }),
        );
    }

    for f in fruits {
        let key = format!("fruit:{}", f.slug);
        let summary_raw = build_fruit_summary_text(f);
        let body_html = matcher.annotate_html(&escape_html(&summary_raw), Some(("fruit", &f.slug)));
        map.insert(
            key,
            serde_json::json!({
                "kind": "fruit",
                "kind_label": format!("Fruit · {}", f.category_label),
                "slug": f.slug,
                "title": f.name,
                "image_url": f.image_url,
                "body_html": body_html,
                "detail_url": format!("/fruits#fruit-{}", f.slug),
                "detail_label": "Voir la fiche fruit →",
                "chapter_slug": f.chapter_slug,
                "chapter_number": f.chapter_number,
            }),
        );
    }

    for a in animals {
        let key = format!("animal:{}", a.slug);
        let summary_raw = build_animal_summary_text(a);
        let body_html =
            matcher.annotate_html(&escape_html(&summary_raw), Some(("animal", &a.slug)));
        map.insert(
            key,
            serde_json::json!({
                "kind": "animal",
                "kind_label": format!("Animal · {}", a.category_label),
                "slug": a.slug,
                "title": a.name,
                "image_url": a.image_url,
                "body_html": body_html,
                "detail_url": format!("/animaux#animal-{}", a.slug),
                "detail_label": "Voir la fiche animal →",
                "chapter_slug": a.chapter_slug,
                "chapter_number": a.chapter_number,
            }),
        );
    }

    for w in wild_plants {
        let key = format!("wild_plant:{}", w.slug);
        let summary_raw = build_wild_plant_summary_text(w);
        let body_html =
            matcher.annotate_html(&escape_html(&summary_raw), Some(("wild_plant", &w.slug)));
        map.insert(
            key,
            serde_json::json!({
                "kind": "wild_plant",
                "kind_label": format!("Plante sauvage · {}", w.category_label),
                "slug": w.slug,
                "title": w.name,
                "image_url": w.image_url,
                "body_html": body_html,
                "detail_url": format!("/plantes-sauvages#sauvage-{}", w.slug),
                "detail_label": "Voir la fiche plante sauvage →",
                "chapter_slug": w.chapter_slug,
                "chapter_number": w.chapter_number,
            }),
        );
    }

    for m in mushrooms {
        let key = format!("mushroom:{}", m.slug);
        let summary_raw = build_mushroom_summary_text(m);
        let body_html =
            matcher.annotate_html(&escape_html(&summary_raw), Some(("mushroom", &m.slug)));
        map.insert(
            key,
            serde_json::json!({
                "kind": "mushroom",
                "kind_label": format!("Champignon · {}", m.category_label),
                "slug": m.slug,
                "title": m.name,
                "image_url": m.image_url,
                "body_html": body_html,
                "detail_url": format!("/champignons#champignon-{}", m.slug),
                "detail_label": "Voir la fiche champignon →",
                "chapter_slug": m.chapter_slug,
                "chapter_number": m.chapter_number,
            }),
        );
    }

    for t in trees {
        let key = format!("tree:{}", t.slug);
        let summary_raw = build_tree_summary_text(t);
        let body_html = matcher.annotate_html(&escape_html(&summary_raw), Some(("tree", &t.slug)));
        map.insert(
            key,
            serde_json::json!({
                "kind": "tree",
                "kind_label": format!("Arbre · {}", t.category_label),
                "slug": t.slug,
                "title": t.name,
                "image_url": t.image_url,
                "body_html": body_html,
                "detail_url": format!("/arbres#arbre-{}", t.slug),
                "detail_label": "Voir la fiche arbre →",
                "chapter_slug": t.chapter_slug,
                "chapter_number": t.chapter_number,
            }),
        );
    }

    serde_json::Value::Object(map).to_string()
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
        "ver-de-terre"
        | "vers-de-terre"
        | "lombric"
        | "ver-de-terre-anecique"
        | "ver-de-terre-aneciques-epiges-endoges" => "ver-de-terre-anecique",
        "nematode-auxiliaire-vs-parasite" | "nematodes" => "nematode",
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
    fn lexicon_matcher_links_repeated_occurrences_plurals_and_conjugations() {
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
                definition_html: String::new(),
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
                definition_html: String::new(),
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
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "occultation".into(),
                term: "Occultation".into(),
                category_key: "gestes".into(),
                category_label: "Outils & Gestes".into(),
                definition: "Priver l'herbe de lumière.".into(),
                chapter_number: "3.1".into(),
                chapter_slug: "tracer-une-planche".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["occulter".into()],
                initial_letter: "O".into(),
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "repiquage".into(),
                term: "Repiquage".into(),
                category_key: "gestes".into(),
                category_label: "Outils & Gestes".into(),
                definition: "Replanter un jeune plant.".into(),
                chapter_number: "5.2".into(),
                chapter_slug: "semis-en-godets".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["repiquer".into()],
                initial_letter: "R".into(),
                definition_html: String::new(),
            },
        ];
        let matcher = LexiconMatcher::new(&glossary, &[], &[], &[], &[], &[], &[]);
        let html = "<p>La faim d\u{2019}azote et les mycorhizes aident la plante quand le pH est neutre (pas le philo). Plus loin, les mycorhizes reviennent quand vous occultez et repiquez une planche occultée.</p>";
        let out = matcher.annotate_html(html, None);
        assert!(out.contains("data-ref-kind=\"glossary\" data-ref-slug=\"faim-d-azote\">faim d\u{2019}azote</button>"));
        assert_eq!(out.matches(">mycorhizes</button>").count(), 2);
        assert!(out.contains("data-ref-slug=\"ph-du-sol\">pH</button>"));
        assert!(out.contains("(pas le philo)"));
        assert!(out.contains("data-ref-slug=\"occultation\">occultez</button>"));
        assert!(out.contains("data-ref-slug=\"occultation\">occultée</button>"));
        assert!(out.contains("data-ref-slug=\"repiquage\">repiquez</button>"));

        // Self-exclusion avoids linking a term inside its own definition
        let self_out =
            matcher.annotate_html("Les mycorhizes et le pH.", Some(("glossary", "mycorhize")));
        assert!(!self_out.contains("data-ref-slug=\"mycorhize\""));
        assert!(self_out.contains("data-ref-slug=\"ph-du-sol\""));
    }

    #[test]
    fn lexicon_matcher_links_slash_separated_terms_and_figure_captions() {
        let glossary = vec![
            GlossaryEntry {
                slug: "plant".into(),
                term: "Plant (jeune plant)".into(),
                category_key: "botanique".into(),
                category_label: "Botanique".into(),
                definition: "Jeune plant prêt à être repiqué.".into(),
                chapter_number: "5.3".into(),
                chapter_slug: "plants-legumes-premieres-recoltes".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["plants".into()],
                initial_letter: "P".into(),
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "bulbe".into(),
                term: "Bulbe".into(),
                category_key: "botanique".into(),
                category_label: "Botanique".into(),
                definition: "Organe de réserve souterrain.".into(),
                chapter_number: "5.3".into(),
                chapter_slug: "plants-legumes-premieres-recoltes".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["bulbes".into()],
                initial_letter: "B".into(),
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "rapport-cn".into(),
                term: "Rapport C/N (Carbone / Azote)".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Équilibre carbone/azote.".into(),
                chapter_number: "3.2".into(),
                chapter_slug: "reussir-son-compost".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["C/N".into()],
                initial_letter: "R".into(),
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "compost".into(),
                term: "Compost".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Amendement organique mûr.".into(),
                chapter_number: "3.2".into(),
                chapter_slug: "reussir-son-compost".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec![],
                initial_letter: "C".into(),
                definition_html: String::new(),
            },
        ];
        let matcher = LexiconMatcher::new(&glossary, &[], &[], &[], &[], &[], &[]);
        let slash = matcher.annotate_html("<p>plants/bulbes et un C/N équilibré.</p>", None);
        assert!(slash.contains("data-ref-slug=\"plant\">plants</button>"));
        assert!(slash.contains("data-ref-slug=\"bulbe\">bulbes</button>"));
        assert!(slash.contains("data-ref-slug=\"rapport-cn\">C/N</button>"));

        let caption = matcher.annotate_html(
            "<figure class=\"plate-figure\"><img src=\"/x.webp\" alt=\"tas\"><figcaption>Planche 1 — Un compost mûr.</figcaption></figure>",
            None,
        );
        assert!(caption.contains("data-ref-slug=\"compost\">compost</button>"));
        assert!(caption.contains("alt=\"tas\""));
    }

    #[test]
    fn lexicon_matcher_links_short_common_nouns_but_keeps_acronyms_case_sensitive() {
        let glossary = vec![
            GlossaryEntry {
                slug: "fer".into(),
                term: "Fer (Fe)".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Oligo-élément.".into(),
                chapter_number: "1.3".into(),
                chapter_slug: "chimie-vie-du-sol".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["fer".into()],
                initial_letter: "F".into(),
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "eau".into(),
                term: "Eau (H₂O)".into(),
                category_key: "ecologie".into(),
                category_label: "Eau".into(),
                definition: "Molécule H₂O.".into(),
                chapter_number: "1.3".into(),
                chapter_slug: "chimie-vie-du-sol".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["eau".into(), "eaux".into()],
                initial_letter: "E".into(),
                definition_html: String::new(),
            },
            GlossaryEntry {
                slug: "ph-du-sol".into(),
                term: "pH (potentiel Hydrogène)".into(),
                category_key: "sol".into(),
                category_label: "Sol".into(),
                definition: "Mesure l'acidité.".into(),
                chapter_number: "1.3".into(),
                chapter_slug: "chimie-vie-du-sol".into(),
                image: String::new(),
                image_url: String::new(),
                aliases: vec!["pH".into()],
                initial_letter: "P".into(),
                definition_html: String::new(),
            },
        ];
        let matcher = LexiconMatcher::new(&glossary, &[], &[], &[], &[], &[], &[]);
        let out = matcher.annotate_html(
            "<p>Le fer et l'eau, les eaux de pluie, pas le philo, avec un pH neutre.</p>",
            None,
        );
        assert!(out.contains("data-ref-slug=\"fer\">fer</button>"));
        assert!(out.contains("data-ref-slug=\"eau\">eau</button>"));
        assert!(out.contains("data-ref-slug=\"eau\">eaux</button>"));
        assert!(out.contains("data-ref-slug=\"ph-du-sol\">pH</button>"));
        assert!(out.contains("philo"));
        assert!(!out.contains("data-ref-slug=\"ph-du-sol\">philo"));
    }

    #[test]
    fn callout_title_wraps_text_for_inline_glossary_terms() {
        let md = ":::attention Attention à la putréfaction (fermentation putride) !\nCorps.\n:::\n";
        let (html, _, _, _) =
            render_chapter_markdown(md, "test-chap", &HashSet::new()).expect("render");
        assert!(html.contains(
            "<div class=\"callout-title\"><span class=\"callout-icon\" aria-hidden=\"true\">⚠</span> <span class=\"callout-title-text\">Attention à la putréfaction (fermentation putride) !</span></div>"
        ));

        let glossary = vec![GlossaryEntry {
            slug: "fermentation".into(),
            term: "Fermentation".into(),
            category_key: "sol".into(),
            category_label: "Sol".into(),
            definition: "Transformation microbienne.".into(),
            chapter_number: "9.3".into(),
            chapter_slug: "mythes-et-science-potager".into(),
            image: String::new(),
            image_url: String::new(),
            aliases: vec![],
            initial_letter: "F".into(),
            definition_html: String::new(),
        }];
        let matcher = LexiconMatcher::new(&glossary, &[], &[], &[], &[], &[], &[]);
        let annotated = matcher.annotate_html(&html, None);
        assert!(annotated.contains(
            "<span class=\"callout-title-text\">Attention à la putréfaction (<button type=\"button\" class=\"glossary-inline-term glossary-kind-glossary\" data-ref-kind=\"glossary\" data-ref-slug=\"fermentation\">fermentation</button> putride) !</span></div>"
        ));
    }

    #[test]
    fn lexicon_matcher_skips_chrome_homonyms_and_case_mismatched_symbols() {
        let mk = |slug: &str, term: &str, aliases: &[&str]| GlossaryEntry {
            slug: slug.into(),
            term: term.into(),
            category_key: "sol".into(),
            category_label: "Sol".into(),
            definition: "Def.".into(),
            chapter_number: "1.1".into(),
            chapter_slug: "le-sol-vivant".into(),
            image: String::new(),
            image_url: String::new(),
            aliases: aliases.iter().map(|s| (*s).into()).collect(),
            initial_letter: "A".into(),
            definition_html: String::new(),
        };
        let glossary = vec![
            mk("borner", "Borner", &[]),
            mk("buttage", "Buttage", &["butter"]),
            mk("pincement-etetage", "Pincement", &["pincer"]),
            mk("calcium", "Calcium (Ca²⁺)", &["Ca"]),
            mk("chlorure", "Chlorure", &["Cl⁻"]),
            mk("compost", "Compost", &[]),
        ];
        let matcher = LexiconMatcher::new(&glossary, &[], &[], &[], &[], &[], &[]);
        let html = "<header><p>Compost</p></header><nav>Compost</nav><main><p>La borne positive, une pince à sertir, une butte de culture, un CA de 40 k€, 25 cL d'eau, chaux CL 90, mais on peut borner, butter, pincer, Ca et du compost.</p></main><footer><p>Compost</p></footer>";
        let out = matcher.annotate_html(html, None);
        assert!(out.contains("<header><p>Compost</p></header>"));
        assert!(out.contains("<nav>Compost</nav>"));
        assert!(out.contains("<footer><p>Compost</p></footer>"));
        assert!(!out.contains(">borne</button>"));
        assert!(!out.contains(">pince</button>"));
        assert!(!out.contains(">butte</button>"));
        assert!(!out.contains(">CA</button>"));
        assert!(!out.contains(">cL</button>"));
        assert!(!out.contains(">CL</button>"));
        assert!(out.contains("data-ref-slug=\"borner\">borner</button>"));
        assert!(out.contains("data-ref-slug=\"buttage\">butter</button>"));
        assert!(out.contains("data-ref-slug=\"pincement-etetage\">pincer</button>"));
        assert!(out.contains("data-ref-slug=\"calcium\">Ca</button>"));
        assert!(out.contains("data-ref-slug=\"compost\">compost</button>"));
    }
}
