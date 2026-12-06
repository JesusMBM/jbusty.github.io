use std::collections::HashSet;

use serde_json::Value;

use crate::load::Guide;

const INTERACTIVE_KINDS: &[&str] = &[
    "openness",
    "lifecycle",
    "decoys",
    "cost",
    "comparison",
    "quiz",
];

pub fn validate_guides(guides: &[Guide]) -> Vec<String> {
    let mut errors = Vec::new();
    if guides.len() < 7 {
        errors.push(format!(
            "Expected at least seven guides, found {}",
            guides.len()
        ));
    }
    for guide in guides {
        validate_guide(guide, &mut errors);
    }
    errors
}

fn validate_guide(guide: &Guide, errors: &mut Vec<String>) {
    let file = &guide.file_name;
    if guide.summary.is_empty() || guide.takeaways.len() < 2 || guide.glossary.len() < 3 {
        errors.push(format!(
            "{file}: summary, takeaways, or glossary is incomplete"
        ));
    }
    if !valid_reviewed(&guide.reviewed) {
        errors.push(format!(
            "{file}: reviewed date {} is not 2026-MM-DD",
            guide.reviewed
        ));
    }

    let mut source_ids = HashSet::new();
    for source in &guide.sources {
        if !source_ids.insert(source.id.as_str()) {
            errors.push(format!("{file}: duplicate source IDs"));
        }
        if !source.url.starts_with("https://") {
            errors.push(format!("{file}: source {} is not https", source.id));
        }
    }

    let mut anchors: HashSet<&str> = guide.sections.iter().map(|section| section.id.as_str()).collect();
    let section_count = guide.sections.len();
    anchors.insert("sources");
    anchors.insert("glossary");
    if anchors.len() != section_count + 2 {
        errors.push(format!("{file}: duplicate section anchor"));
    }

    for section in &guide.sections {
        for block in &section.blocks {
            for source_id in block_source_ids(block) {
                if !source_ids.contains(source_id.as_str()) {
                    errors.push(format!("{file}: missing source {source_id}"));
                }
            }
            if block.get("type").and_then(Value::as_str) == Some("interactive") {
                validate_interactive(file, block, errors);
            }
        }
    }
}

fn validate_interactive(file: &str, block: &Value, errors: &mut Vec<String>) {
    let kind = block.get("kind").and_then(Value::as_str).unwrap_or("");
    if !INTERACTIVE_KINDS.contains(&kind) {
        errors.push(format!("{file}: unexpected interactive kind {kind}"));
        return;
    }
    let data = block.get("data");
    match kind {
        "lifecycle" => expect_items(file, data, 6, errors),
        "openness" => expect_items(file, data, 3, errors),
        "decoys" => expect_items(file, data, 7, errors),
        "cost" | "comparison" => {
            let count = data
                .and_then(|value| value.get("models"))
                .and_then(Value::as_array)
                .map(Vec::len)
                .unwrap_or(0);
            if count < 1 {
                errors.push(format!("{file}: {kind} interactive needs at least one model"));
            }
        }
        _ => {}
    }
}

fn expect_items(file: &str, data: Option<&Value>, expected: usize, errors: &mut Vec<String>) {
    let count = data
        .and_then(|value| value.get("items"))
        .and_then(Value::as_array)
        .map(Vec::len)
        .unwrap_or(0);
    if count != expected {
        errors.push(format!("{file}: expected {expected} items, found {count}"));
    }
}

fn block_source_ids(block: &Value) -> Vec<String> {
    match block.get("sources").and_then(Value::as_array) {
        Some(items) => items
            .iter()
            .filter_map(|item| item.as_str().map(str::to_string))
            .collect(),
        None => Vec::new(),
    }
}

fn valid_reviewed(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 10
        && bytes.starts_with(b"2026-")
        && bytes[7] == b'-'
        && bytes[5..7].iter().all(u8::is_ascii_digit)
        && bytes[8..10].iter().all(u8::is_ascii_digit)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::load::load_guides;
    use crate::workspace_root;

    #[test]
    fn guides_have_checked_sources_unique_anchors_and_teaching_controls() {
        let guides = load_guides(&workspace_root().join("research").join("content"))
            .expect("load research content");
        assert!(
            guides.len() >= 7,
            "Expected at least seven guides, found {}",
            guides.len()
        );
        let errors = validate_guides(&guides);
        assert!(errors.is_empty(), "{}", errors.join("\n"));
    }
}
