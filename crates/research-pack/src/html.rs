use serde_json::Value;

use crate::load::{Guide, Source};

const PORTFOLIO: &str = "https://jesusmbm.github.io/jbusty.github.io/";

pub fn guide_url(slug: &str) -> String {
    if slug == "honeyquest" {
        format!("{PORTFOLIO}honeyquest/")
    } else {
        format!("{PORTFOLIO}research/{slug}/")
    }
}

pub fn escape(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(ch),
        }
    }
    out
}

pub fn reading_minutes(sections: &Value) -> usize {
    let json = serde_json::to_string(sections).unwrap_or_else(|_| "[]".to_string());
    let words = json.split_whitespace().filter(|part| !part.is_empty()).count();
    let minutes = (words as f64 / 200.0).ceil() as usize;
    minutes.max(3)
}

pub fn render_guide(guides: &[Guide], index: usize) -> Result<String, String> {
    let guide = &guides[index];
    let minutes = reading_minutes(&guide.sections_json);
    let next = &guides[(index + 1) % guides.len()];
    let mut nav = String::new();
    for other in guides {
        let current = if other.slug == guide.slug {
            "aria-current=\"page\""
        } else {
            ""
        };
        nav.push_str(&format!(
            "<a data-guide=\"{}\" href=\"{}\" {}>{}</a>",
            escape(&other.slug),
            guide_url(&other.slug),
            current,
            escape(&other.title)
        ));
    }

    let mut toc = String::new();
    for section in &guide.sections {
        toc.push_str(&format!(
            "<a href=\"#{}\">{}</a>",
            escape(&section.id),
            escape(&section.title)
        ));
    }
    toc.push_str("<a href=\"#glossary\">Words explained</a><a href=\"#sources\">Sources and review notes</a>");

    let mut takeaways = String::new();
    for item in &guide.takeaways {
        takeaways.push_str(&format!("<li>{}</li>", escape(item)));
    }

    let mut body = String::new();
    for (section_index, section) in guide.sections.iter().enumerate() {
        body.push_str(&format!("<section id=\"{}\">", escape(&section.id)));
        for alias in &section.aliases {
            body.push_str(&format!(
                "<span id=\"{}\" class=\"anchor-alias\" aria-hidden=\"true\"></span>",
                escape(alias)
            ));
        }
        body.push_str(&format!(
            "<p class=\"section-number\">{:02} / {}</p><h2>{}</h2>",
            section_index + 1,
            escape(&guide.category),
            escape(&section.title)
        ));
        for block in &section.blocks {
            body.push_str(&render_block(block, &guide.sources)?);
        }
        body.push_str("</section>");
    }

    let mut glossary = String::new();
    for (term, definition) in &guide.glossary {
        glossary.push_str(&format!(
            "<div><dt>{}</dt><dd>{}</dd></div>",
            escape(term),
            escape(definition)
        ));
    }

    let mut sources = String::new();
    for source in &guide.sources {
        let published = match source.published.as_deref() {
            Some(published) if !published.is_empty() => {
                format!(" Published or revised: {}.", escape(published))
            }
            _ => String::new(),
        };
        let checked = match source.checked.as_deref() {
            Some(checked) if !checked.is_empty() => checked,
            _ => guide.reviewed.as_str(),
        };
        let note = source.note.as_deref().unwrap_or("");
        sources.push_str(&format!(
            "<li id=\"source-{}\"><a href=\"{}\">{}</a><p>{}{} Checked: {}.</p></li>",
            escape(&source.id),
            escape(&source.url),
            escape(&source.title),
            escape(note),
            published,
            escape(checked)
        ));
    }

    let summary = escape(&guide.summary);
    let title = escape(&guide.title);
    let slug = escape(&guide.slug);
    let category = escape(&guide.category);
    let reviewed = escape(&guide.reviewed);
    let reviewed_label = escape(&guide.reviewed_label);
    let canonical = guide_url(&guide.slug);

    Ok(format!(
        "<!doctype html>\n\
<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#08060f\"><meta name=\"description\" content=\"{summary}\"><link rel=\"canonical\" href=\"{canonical}\"><meta property=\"og:title\" content=\"{title}\"><meta property=\"og:description\" content=\"{summary}\"><meta property=\"og:url\" content=\"{canonical}\"><meta property=\"og:type\" content=\"article\"><meta property=\"og:site_name\" content=\"JBM Research\"><meta name=\"twitter:card\" content=\"summary\"><meta name=\"twitter:title\" content=\"{title}\"><meta name=\"twitter:description\" content=\"{summary}\"><title>{title} \u{2014} Jesus Bustillos-Molina</title><link rel=\"preconnect\" href=\"https://fonts.googleapis.com\"><link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin><link href=\"https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&amp;family=Manrope:wght@400;500;600;700&amp;family=Space+Grotesk:wght@500;600;700&amp;display=swap\" rel=\"stylesheet\"><link rel=\"stylesheet\" href=\"./guide.css\"></head>\n\
<body data-research=\"{slug}\"><div class=\"ambient-backdrop\" aria-hidden=\"true\"></div><div class=\"scroll-progress\" aria-hidden=\"true\"></div><a class=\"skip\" href=\"#main\">Skip to the guide</a>\n\
<header class=\"site-header\"><a class=\"brand\" href=\"{PORTFOLIO}\"><b>JBM</b><span>\u{2190} Portfolio</span></a><details class=\"research-menu\"><summary>All guides</summary><nav aria-label=\"Research guides\">{nav}</nav></details></header>\n\
<main id=\"main\"><section class=\"guide-hero\" id=\"top\"><p class=\"eyebrow\">{category}</p><h1>{title}</h1><p class=\"summary\">{summary}</p><p class=\"byline\">By Jesus Bustillos-Molina \u{00b7} Reviewed <time datetime=\"{reviewed}\">{reviewed_label}</time> \u{00b7} About {minutes} minutes</p><div class=\"takeaways\"><h2>Start here</h2><ul>{takeaways}</ul></div></section>\n\
<section class=\"visual-explainer\" data-explainer=\"{slug}\" aria-label=\"Visual step-by-step explainer\"></section>\n\
<div class=\"reading-layout\"><aside class=\"contents\"><details open><summary>On this page</summary><nav aria-label=\"On this page\">{toc}</nav></details></aside><article class=\"guide-body\">{body}\n\
<section id=\"glossary\"><h2>Words explained</h2><dl class=\"glossary\">{glossary}</dl></section>\n\
<section id=\"sources\"><h2>Sources and review notes</h2><p>{}</p><ol class=\"source-list\">{sources}</ol></section></article></div></main>\n\
<footer><p>JBM / Research explained</p><div><a href=\"{PORTFOLIO}#work\">Back to all research</a><a data-guide=\"{}\" href=\"{}\">Next: {} \u{2192}</a></div></footer><script type=\"module\" src=\"./guide.js\"></script></body></html>",
        escape(&guide.review_note),
        escape(&next.slug),
        guide_url(&next.slug),
        escape(&next.title),
    ))
}

fn render_block(block: &Value, sources: &[Source]) -> Result<String, String> {
    let kind = block
        .get("type")
        .and_then(Value::as_str)
        .ok_or_else(|| "Block is missing a type".to_string())?;
    let html = match kind {
        "p" => format!("<p>{}</p>", escape(&required_string(block, "text")?)),
        "list" => {
            let tag = if block.get("ordered").and_then(Value::as_bool) == Some(true) {
                "ol"
            } else {
                "ul"
            };
            let mut items = String::new();
            for item in array(block, "items")? {
                items.push_str(&format!("<li>{}</li>", escape(&scalar_string(item))));
            }
            format!("<{tag}>{items}</{tag}>")
        }
        "callout" => format!(
            "<aside class=\"callout\"><strong>{}</strong><p>{}</p></aside>",
            escape(&required_string(block, "title")?),
            escape(&required_string(block, "text")?)
        ),
        "table" => render_table(block)?,
        "flow" => {
            let mut steps = String::new();
            for step in array(block, "steps")? {
                steps.push_str(&format!("<li>{}</li>", escape(&scalar_string(step))));
            }
            let note = match block.get("note").and_then(Value::as_str) {
                Some(note) if !note.is_empty() => note.to_string(),
                _ => "Conceptual example.".to_string(),
            };
            format!(
                "<figure class=\"flow\"><figcaption>{}</figcaption><ol>{steps}</ol><p>{}</p></figure>",
                escape(&required_string(block, "title")?),
                escape(&note)
            )
        }
        "cards" => {
            let mut cards = String::new();
            for item in array(block, "items")? {
                cards.push_str(&format!(
                    "<article><h3>{}</h3><p>{}</p></article>",
                    escape(&required_string(item, "title")?),
                    escape(&required_string(item, "text")?)
                ));
            }
            format!("<div class=\"cards\">{cards}</div>")
        }
        "interactive" => {
            let data = block
                .get("data")
                .ok_or_else(|| "Interactive block is missing data".to_string())?;
            let mut json = serde_json::to_string(data)
                .map_err(|err| format!("Could not serialize interactive data: {err}"))?;
            json = json.replace('<', "\\u003c");
            let description = match block.get("description").and_then(Value::as_str) {
                Some(description) if !description.is_empty() => description,
                _ => "",
            };
            format!(
                "<div class=\"interactive\" data-interactive=\"{}\"><h3>{}</h3><p>{}</p><div class=\"interactive-body\"></div><noscript><p>Turn on JavaScript to use this exercise. The explanation and source tables on this page are available without it.</p></noscript><script type=\"application/json\" class=\"interactive-data\">{json}</script></div>",
                escape(&required_string(block, "kind")?),
                escape(&required_string(block, "title")?),
                escape(description)
            )
        }
        "video" => format!(
            "<div class=\"video\"><iframe src=\"{}\" title=\"{}\" loading=\"lazy\" allowfullscreen referrerpolicy=\"strict-origin-when-cross-origin\"></iframe><p><a href=\"{}\">{} \u{2014} open the video</a></p></div>",
            escape(&required_string(block, "embed")?),
            escape(&required_string(block, "title")?),
            escape(&required_string(block, "url")?),
            escape(&required_string(block, "title")?)
        ),
        other => return Err(format!("Unknown block type {other}")),
    };
    Ok(format!("{html}{}", references(block, sources)?))
}

fn render_table(block: &Value) -> Result<String, String> {
    let caption = required_string(block, "caption")?;
    let mut headers = String::new();
    for header in array(block, "headers")? {
        headers.push_str(&format!(
            "<th scope=\"col\">{}</th>",
            escape(&scalar_string(header))
        ));
    }
    let mut rows = String::new();
    for row in array(block, "rows")? {
        let cells = row
            .as_array()
            .ok_or_else(|| "Table row is not an array".to_string())?;
        rows.push_str("<tr>");
        for (index, cell) in cells.iter().enumerate() {
            let text = escape(&scalar_string(cell));
            if index == 0 {
                rows.push_str(&format!("<th scope=\"row\">{text}</th>"));
            } else {
                rows.push_str(&format!("<td>{text}</td>"));
            }
        }
        rows.push_str("</tr>");
    }
    Ok(format!(
        "<div class=\"table-scroll\" tabindex=\"0\" role=\"region\" aria-label=\"{caption}\"><table><caption>{caption}</caption><thead><tr>{headers}</tr></thead><tbody>{rows}</tbody></table></div>",
        caption = escape(&caption)
    ))
}

fn references(block: &Value, sources: &[Source]) -> Result<String, String> {
    let Some(ids) = block.get("sources").and_then(Value::as_array) else {
        return Ok(String::new());
    };
    if ids.is_empty() {
        return Ok(String::new());
    }
    let mut links = Vec::with_capacity(ids.len());
    for id_value in ids {
        let id = id_value
            .as_str()
            .ok_or_else(|| "Source reference is not a string".to_string())?;
        let source = sources
            .iter()
            .find(|source| source.id == id)
            .ok_or_else(|| format!("Missing source {id}"))?;
        let label = match source.short.as_deref() {
            Some(short) if !short.is_empty() => short,
            _ => source.title.as_str(),
        };
        links.push(format!(
            "<a href=\"{}\">{}</a>",
            escape(&source.url),
            escape(label)
        ));
    }
    Ok(format!(
        "<p class=\"references\">Sources: {}</p>",
        links.join(" \u{00b7} ")
    ))
}

fn required_string(value: &Value, key: &str) -> Result<String, String> {
    value
        .get(key)
        .and_then(Value::as_str)
        .map(str::to_string)
        .ok_or_else(|| format!("Missing string field {key}"))
}

fn array<'a>(value: &'a Value, key: &str) -> Result<&'a Vec<Value>, String> {
    value
        .get(key)
        .and_then(Value::as_array)
        .ok_or_else(|| format!("Missing array field {key}"))
}

fn scalar_string(value: &Value) -> String {
    match value {
        Value::String(text) => text.clone(),
        Value::Number(number) => number.to_string(),
        Value::Bool(flag) => flag.to_string(),
        Value::Null => "null".to_string(),
        other => other.to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escapes_the_five_html_characters() {
        assert_eq!(
            escape("a&b<c>d\"e'f"),
            "a&amp;b&lt;c&gt;d&quot;e&#39;f"
        );
    }

    #[test]
    fn honeyquest_stays_on_the_portfolio_and_other_guides_use_pages() {
        let pages = "https://jesusmbm.github.io/jbusty.github.io/";
        assert_eq!(guide_url("honeyquest"), format!("{pages}honeyquest/"));
        assert_eq!(
            guide_url("jbm-agent-architecture"),
            format!("{pages}research/jbm-agent-architecture/")
        );
        let guides = vec![
            miniature(
                "honeyquest",
                "How AI models respond to security decoys",
                "Honeyquest summary.",
            ),
            miniature(
                "jbm-agent-architecture",
                "How an AI agent gets a job done",
                "Architecture summary.",
            ),
        ];
        let honey = render_guide(&guides, 0).unwrap();
        let architecture = render_guide(&guides, 1).unwrap();
        assert_share(
            &honey,
            "How AI models respond to security decoys",
            "Honeyquest summary.",
            &format!("{pages}honeyquest/"),
        );
        assert_share(
            &architecture,
            "How an AI agent gets a job done",
            "Architecture summary.",
            &format!("{pages}research/jbm-agent-architecture/"),
        );
        assert!(architecture.contains(&format!("href=\"{pages}honeyquest/\"")));
        assert!(honey.contains(&format!("<a class=\"brand\" href=\"{pages}\">")));
        assert!(!honey.contains("netlify.app"));
        assert!(!architecture.contains("netlify.app"));
        assert!(!honey.contains("og:title\" content=\"Jesus Bustillos-Molina"));
    }

    fn miniature(slug: &str, title: &str, summary: &str) -> crate::load::Guide {
        crate::load::Guide {
            file_name: format!("{slug}.json"),
            slug: slug.to_string(),
            title: title.to_string(),
            category: "Research".to_string(),
            summary: summary.to_string(),
            reviewed: "2026-12-16".to_string(),
            reviewed_label: "December 16, 2026".to_string(),
            review_note: "Notes.".to_string(),
            takeaways: vec!["Start".to_string()],
            sections: vec![crate::load::Section {
                id: "start".to_string(),
                title: "Start".to_string(),
                aliases: Vec::new(),
                blocks: vec![serde_json::json!({"type": "p", "text": "Body"})],
            }],
            glossary: vec![("Word".to_string(), "Meaning".to_string())],
            sources: Vec::new(),
            sections_json: serde_json::json!([{ "id": "start", "title": "Start" }]),
        }
    }

    fn assert_share(html: &str, title: &str, summary: &str, url: &str) {
        let pages = "https://jesusmbm.github.io/jbusty.github.io/";
        assert_ne!(url, pages);
        assert!(html.contains(&format!("<meta name=\"description\" content=\"{summary}\">")));
        assert!(html.contains(&format!("<link rel=\"canonical\" href=\"{url}\">")));
        assert!(html.contains(&format!("<meta property=\"og:title\" content=\"{title}\">")));
        assert!(html.contains(&format!(
            "<meta property=\"og:description\" content=\"{summary}\">"
        )));
        assert!(html.contains(&format!("<meta property=\"og:url\" content=\"{url}\">")));
        assert!(html.contains("<meta property=\"og:type\" content=\"article\">"));
        assert!(html.contains("<meta property=\"og:site_name\" content=\"JBM Research\">"));
        assert!(html.contains("<meta name=\"twitter:card\" content=\"summary\">"));
        assert!(html.contains(&format!("<meta name=\"twitter:title\" content=\"{title}\">")));
        assert!(html.contains(&format!(
            "<meta name=\"twitter:description\" content=\"{summary}\">"
        )));
        assert!(html.contains(&format!(
            "<title>{title} \u{2014} Jesus Bustillos-Molina</title>"
        )));
    }
}
