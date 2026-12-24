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
    pub dashboard_catalog_json: String,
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

        let mut modules = Vec::new();
        let mut chapters_by_slug = HashMap::new();
        let mut published_order = Vec::new();
        let mut valid_chapters = HashSet::new();
        let mut valid_exercises = HashSet::new();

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

                    let (html_body, toc, reading_minutes) = render_chapter_markdown(md_raw);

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

        Ok(Self {
            title: manifest.title,
            subtitle: manifest.subtitle,
            modules,
            chapters_by_slug,
            published_order,
            valid_chapters,
            valid_exercises,
            dashboard_catalog_json,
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

/// Converts chapter Markdown with custom callouts, figures, SVGs and interactive JS widgets.
fn render_chapter_markdown(raw: &str) -> (String, Vec<TocItem>, usize) {
    let words = raw.split_whitespace().count();
    let reading_minutes = ((words as f64) / 190.0).ceil().max(1.0) as usize;

    let mut preprocessed = String::with_capacity(raw.len() + 1024);
    let mut post_replacements: Vec<(String, String)> = Vec::new();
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
            let caption = parts.get(1).copied().unwrap_or("").trim();
            let alt = parts.get(2).copied().unwrap_or(caption).trim();
            let dims_attr = crate::assets::webp_dimensions(file)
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
            if let Some(svg_html) = render_svg(id.trim()) {
                let token = format!("MARAICHAGEBLOCK{}END", post_replacements.len());
                post_replacements.push((format!("<p>{token}</p>"), svg_html.to_string()));
                preprocessed.push_str(&format!("\n{token}\n\n"));
                continue;
            }
        }

        // Interactive JS widget directive: {{widget:id|Title}}
        if let Some(inner) = trimmed
            .strip_prefix("{{widget:")
            .and_then(|s| s.strip_suffix("}}"))
        {
            let parts: Vec<&str> = inner.split('|').collect();
            let id = parts.first().copied().unwrap_or("").trim();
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
    (html_body, toc, reading_minutes)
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
