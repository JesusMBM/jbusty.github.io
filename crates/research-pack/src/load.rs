use std::fs;
use std::path::Path;

use serde::Deserialize;
use serde_json::Value;

#[derive(Debug, Clone)]
pub struct Source {
    pub id: String,
    pub title: String,
    pub short: Option<String>,
    pub url: String,
    pub note: Option<String>,
    pub published: Option<String>,
    pub checked: Option<String>,
}

#[derive(Debug, Clone)]
pub struct Section {
    pub id: String,
    pub title: String,
    pub aliases: Vec<String>,
    pub blocks: Vec<Value>,
}

#[derive(Debug, Clone)]
pub struct Guide {
    pub file_name: String,
    pub slug: String,
    pub title: String,
    pub category: String,
    pub summary: String,
    pub reviewed: String,
    pub reviewed_label: String,
    pub review_note: String,
    pub takeaways: Vec<String>,
    pub sections: Vec<Section>,
    pub glossary: Vec<(String, String)>,
    pub sources: Vec<Source>,
    /// Original `sections` array, kept so reading time matches `JSON.stringify`.
    pub sections_json: Value,
}

#[derive(Deserialize)]
struct SourceFile {
    id: String,
    title: String,
    #[serde(default)]
    short: Option<String>,
    url: String,
    #[serde(default)]
    note: Option<String>,
    #[serde(default)]
    published: Option<String>,
    #[serde(default)]
    checked: Option<String>,
}

#[derive(Deserialize)]
struct SectionFile {
    id: String,
    title: String,
    #[serde(default)]
    aliases: Vec<String>,
    blocks: Vec<Value>,
}

#[derive(Deserialize)]
struct GuideFile {
    slug: String,
    title: String,
    category: String,
    summary: String,
    reviewed: String,
    #[serde(rename = "reviewedLabel")]
    reviewed_label: String,
    #[serde(rename = "reviewNote")]
    review_note: String,
    takeaways: Vec<String>,
    sections: Vec<SectionFile>,
    glossary: Vec<(String, String)>,
    sources: Vec<SourceFile>,
}

pub fn load_guides(content_dir: &Path) -> Result<Vec<Guide>, String> {
    if !content_dir.is_dir() {
        return Err(format!(
            "missing content directory {}",
            content_dir.display()
        ));
    }
    let mut files = Vec::new();
    for entry in fs::read_dir(content_dir).map_err(|err| format!("{}: {err}", content_dir.display()))?
    {
        let entry = entry.map_err(|err| format!("{}: {err}", content_dir.display()))?;
        let path = entry.path();
        if path.extension().and_then(|ext| ext.to_str()) == Some("json") {
            files.push(path);
        }
    }
    files.sort();

    let mut guides = Vec::with_capacity(files.len());
    for path in files {
        let text = fs::read_to_string(&path).map_err(|err| format!("{}: {err}", path.display()))?;
        let value: Value =
            serde_json::from_str(&text).map_err(|err| format!("{}: {err}", path.display()))?;
        let sections_json = value
            .get("sections")
            .cloned()
            .ok_or_else(|| format!("{}: missing sections", path.display()))?;
        let file: GuideFile = serde_json::from_value(value)
            .map_err(|err| format!("{}: {err}", path.display()))?;
        let file_name = path
            .file_name()
            .and_then(|name| name.to_str())
            .unwrap_or("guide.json")
            .to_string();
        guides.push(Guide {
            file_name,
            slug: file.slug,
            title: file.title,
            category: file.category,
            summary: file.summary,
            reviewed: file.reviewed,
            reviewed_label: file.reviewed_label,
            review_note: file.review_note,
            takeaways: file.takeaways,
            sections: file
                .sections
                .into_iter()
                .map(|section| Section {
                    id: section.id,
                    title: section.title,
                    aliases: section.aliases,
                    blocks: section.blocks,
                })
                .collect(),
            glossary: file.glossary,
            sources: file
                .sources
                .into_iter()
                .map(|source| Source {
                    id: source.id,
                    title: source.title,
                    short: source.short,
                    url: source.url,
                    note: source.note,
                    published: source.published,
                    checked: source.checked,
                })
                .collect(),
            sections_json,
        });
    }
    Ok(guides)
}
