//! Rewrite packaged GitHub Pages subpages so share previews describe that page.
//!
//! Source guides may still canonicalise to Netlify. This pass runs after the
//! dist copy and does not modify those source files.

use std::fs;
use std::path::Path;

use crate::html::escape;

pub const PAGES_ORIGIN: &str = "https://jesusmbm.github.io/jbusty.github.io/";
pub const PORTFOLIO_URL: &str = PAGES_ORIGIN;
pub const PORTFOLIO_TITLE: &str = "Jesus Bustillos-Molina \u{2014} AI Systems / Cybersecurity";
pub const PORTFOLIO_DESCRIPTION: &str =
    "Jesus Bustillos-Molina \u{2014} Independent research on AI agent architecture, economics, and security.";

pub struct PublishedPage {
    pub slug: &'static str,
    pub title: &'static str,
    pub description: &'static str,
}

impl PublishedPage {
    pub fn url(&self) -> String {
        pages_url(self.slug)
    }

    pub fn index_relative(&self) -> String {
        if self.slug == "honeyquest" {
            "honeyquest/index.html".to_string()
        } else {
            format!("research/{}/index.html", self.slug)
        }
    }
}

pub fn pages_url(slug: &str) -> String {
    if slug == "honeyquest" {
        format!("{PAGES_ORIGIN}honeyquest/")
    } else {
        format!("{PAGES_ORIGIN}research/{slug}/")
    }
}

/// Eight research dossiers/guides plus Honeyquest. Titles and descriptions are
/// owned here so a stale copied head cannot publish the portfolio card.
pub static PUBLISHED_PAGES: &[PublishedPage] = &[
    PublishedPage {
        slug: "jbm-agent-architecture",
        title: "How an AI agent gets a job done \u{2014} Jesus Bustillos-Molina",
        description: "Follow how an AI system chooses a step, uses a tool, and checks the result. Learn what information it needs and where people should set limits.",
    },
    PublishedPage {
        slug: "jbm-agent-sandbox-review",
        title: "What an agent containment failure teaches us \u{2014} Jesus Bustillos-Molina",
        description: "A plain-English review of the OpenAI\u{2013}Hugging Face incident, its evidence limits, and practical lessons for connected agents.",
    },
    PublishedPage {
        slug: "jbm-open-models-explained",
        title: "Open, but how open? \u{2014} Jesus Bustillos-Molina",
        description: "An AI model can be available to use without being available to download, inspect or change. Learn what different kinds of access give you, and what to check before choosing a release.",
    },
    PublishedPage {
        slug: "jbm-harness-economics",
        title: "The hidden cost of AI agents \u{2014} Jesus Bustillos-Molina",
        description: "An automated helper may consult its model many times before finishing a job. See what the meter counts, try a transparent example and compare selected published rates.",
    },
    PublishedPage {
        slug: "jbm-secure-sdlc",
        title: "Building safer software, step by step \u{2014} Jesus Bustillos-Molina",
        description: "How a team checks for security problems while planning, building, releasing, and maintaining software. The common methods are explained with everyday examples.",
    },
    PublishedPage {
        slug: "jbm-satellite-cyber",
        title: "Satellite security starts with the whole system \u{2014} Jesus Bustillos-Molina",
        description: "A space service depends on ground computers, radio links, spacecraft, user devices, and suppliers. Protecting the service means understanding how these parts depend on each other.",
    },
    PublishedPage {
        slug: "jbm-ai-cybersecurity-frontier",
        title: "When AI Agents Become Cyber Capabilities | JBM Research",
        description: "Technical research dossier on AI-agent cyber capabilities, autonomous replication, adaptive worms, vulnerability benchmarks, exploit capability ladders, and defensive controls.",
    },
    PublishedPage {
        slug: "jbm-cve-ai-correlation",
        title: "The rise of CVEs in correlation to AI (cyber) capabilities | JBM Research",
        description: "How published CVEs tripled their 2025 quarterly pace in 2026, how that rise lines up with frontier AI releases and the ARTEX autonomous pentest framework, and why defenders still need weeks to patch what attackers reach in hours.",
    },
    PublishedPage {
        slug: "honeyquest",
        title: "How AI models respond to security decoys \u{2014} Jesus Bustillos-Molina",
        description: "Honeyquest tested which clues 21 AI models would investigate. They often selected planted decoys, while also selecting genuine weaknesses. Here is what those questionnaire choices mean for defenders.",
    },
];

pub fn rewrite_published_share(dist: &Path) -> Result<(), String> {
    for page in PUBLISHED_PAGES {
        let path = dist.join(page.index_relative());
        let html = fs::read_to_string(&path).map_err(|err| format!("{}: {err}", path.display()))?;
        let next = rewrite_published_html(&html, page.slug)?;
        fs::write(&path, next).map_err(|err| format!("{}: {err}", path.display()))?;
    }
    Ok(())
}

pub fn rewrite_published_html(html: &str, slug: &str) -> Result<String, String> {
    let page = page_by_slug(slug).ok_or_else(|| format!("unknown published page {slug}"))?;
    let linked = rewrite_guide_links(html);
    replace_head(&linked, page)
}

fn page_by_slug(slug: &str) -> Option<&'static PublishedPage> {
    PUBLISHED_PAGES.iter().find(|page| page.slug == slug)
}

fn rewrite_guide_links(html: &str) -> String {
    let mut html = rewrite_guide_anchors(html);
    html = rewrite_netlify_hosts(html);
    rewrite_root_relative_guides(&html)
}

fn rewrite_guide_anchors(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut i = 0;
    while i < html.len() {
        let Some(rel) = find_anchor(&html[i..]) else {
            out.push_str(&html[i..]);
            break;
        };
        let start = i + rel;
        out.push_str(&html[i..start]);
        let rest = &html[start..];
        let Some(end_rel) = find_tag_end(rest) else {
            out.push_str(rest);
            break;
        };
        let tag = &rest[..=end_rel];
        if let Some(slug) = attr_value(tag, "data-guide") {
            if let Some(page) = page_by_slug(slug.trim()) {
                out.push_str(&replace_href(tag, &page.url()));
                i = start + tag.len();
                continue;
            }
        }
        out.push_str(tag);
        i = start + tag.len();
    }
    out
}

fn rewrite_netlify_hosts(mut html: String) -> String {
    for page in PUBLISHED_PAGES {
        let pages = page.url();
        let bare = pages.trim_end_matches('/').to_string();
        for scheme in ["https", "http"] {
            let host = format!("{scheme}://{}.netlify.app", page.slug);
            html = html.replace(&format!("{host}/"), &pages);
            html = html.replace(&host, &bare);
        }
    }
    html
}

fn rewrite_root_relative_guides(html: &str) -> String {
    let mut html = html.to_string();
    for page in PUBLISHED_PAGES {
        let path = if page.slug == "honeyquest" {
            "/honeyquest/".to_string()
        } else {
            format!("/research/{}/", page.slug)
        };
        let url = page.url();
        for quote in ['"', '\''] {
            html = html.replace(
                &format!("href={quote}{path}{quote}"),
                &format!("href={quote}{url}{quote}"),
            );
        }
    }
    html
}

fn replace_href(tag: &str, url: &str) -> String {
    if let Some((start, end)) = find_attr_value_bounds(tag, "href") {
        let mut out = String::with_capacity(tag.len() + url.len());
        out.push_str(&tag[..start]);
        out.push_str(url);
        out.push_str(&tag[end..]);
        out
    } else {
        let split = if tag.ends_with("/>") {
            tag.len() - 2
        } else {
            tag.len() - 1
        };
        format!("{} href=\"{url}\"{}", &tag[..split], &tag[split..])
    }
}

fn replace_head(html: &str, page: &PublishedPage) -> Result<String, String> {
    ensure_page_share(page)?;
    let Some(head_at) = find_head_open(html) else {
        return Err(format!("missing <head> for {}", page.slug));
    };
    let Some(open_rel) = find_tag_end(&html[head_at..]) else {
        return Err(format!("unclosed <head> for {}", page.slug));
    };
    let inner_start = head_at + open_rel + 1;
    let Some(close_at) = find_head_close(html, inner_start) else {
        return Err(format!("missing </head> for {}", page.slug));
    };
    let cleaned = strip_share_tags(&html[inner_start..close_at])?;
    let mut out = String::with_capacity(html.len() + 700);
    out.push_str(&html[..inner_start]);
    out.push_str(&cleaned);
    out.push_str(&share_markup(page));
    out.push_str(&html[close_at..]);
    Ok(out)
}

fn ensure_page_share(page: &PublishedPage) -> Result<(), String> {
    let url = page.url();
    let portfolio = PORTFOLIO_URL.trim_end_matches('/');
    if url.trim_end_matches('/') == portfolio {
        return Err(format!("{} share URL is the portfolio homepage", page.slug));
    }
    if url.contains("netlify.app") {
        return Err(format!("{} share URL uses Netlify", page.slug));
    }
    if !url.starts_with(PAGES_ORIGIN) {
        return Err(format!("{} share URL is outside GitHub Pages", page.slug));
    }
    if page.title == PORTFOLIO_TITLE || page.description == PORTFOLIO_DESCRIPTION {
        return Err(format!(
            "{} share text matches the portfolio homepage",
            page.slug
        ));
    }
    Ok(())
}

fn share_markup(page: &PublishedPage) -> String {
    let title = escape(page.title);
    let description = escape(page.description);
    let url = escape(&page.url());
    format!(
        "\n<meta name=\"description\" content=\"{description}\">\
         \n<link rel=\"canonical\" href=\"{url}\">\
         \n<meta property=\"og:title\" content=\"{title}\">\
         \n<meta property=\"og:description\" content=\"{description}\">\
         \n<meta property=\"og:url\" content=\"{url}\">\
         \n<meta property=\"og:type\" content=\"article\">\
         \n<meta property=\"og:site_name\" content=\"JBM Research\">\
         \n<meta name=\"twitter:card\" content=\"summary\">\
         \n<meta name=\"twitter:title\" content=\"{title}\">\
         \n<meta name=\"twitter:description\" content=\"{description}\">\
         \n<title>{title}</title>\n"
    )
}

fn strip_share_tags(head_inner: &str) -> Result<String, String> {
    let mut out = String::with_capacity(head_inner.len());
    let mut i = 0;
    while i < head_inner.len() {
        if !head_inner[i..].starts_with('<') {
            let ch = head_inner[i..].chars().next().unwrap();
            out.push(ch);
            i += ch.len_utf8();
            continue;
        }
        let rest = &head_inner[i..];
        let Some(end_rel) = find_tag_end(rest) else {
            return Err("unclosed tag in head".to_string());
        };
        let tag = &rest[..=end_rel];
        if is_opening(tag, "style") {
            let Some(end) = raw_end(rest, "</style>") else {
                return Err("unclosed style".to_string());
            };
            out.push_str(&rest[..end]);
            i += end;
            continue;
        }
        if is_opening(tag, "script") {
            let Some(end) = raw_end(rest, "</script>") else {
                return Err("unclosed script".to_string());
            };
            out.push_str(&rest[..end]);
            i += end;
            continue;
        }
        if is_opening(tag, "title") {
            let Some(end) = raw_end(rest, "</title>") else {
                return Err("unclosed title".to_string());
            };
            i += end;
            continue;
        }
        if should_drop_tag(tag) {
            i += tag.len();
            continue;
        }
        out.push_str(tag);
        i += tag.len();
    }
    Ok(out)
}

fn is_opening(tag: &str, name: &str) -> bool {
    tag_name(tag).eq_ignore_ascii_case(name) && !tag.trim_start().starts_with("</")
}

fn should_drop_tag(tag: &str) -> bool {
    let name = tag_name(tag);
    if name.eq_ignore_ascii_case("link") {
        return attr_has_token(tag, "rel", "canonical");
    }
    if name.eq_ignore_ascii_case("meta") {
        if attr_eq(tag, "name", "description") {
            return true;
        }
        if let Some(property) = attr_value(tag, "property") {
            let property = property.to_ascii_lowercase();
            if property.starts_with("og:") || property.starts_with("twitter:") {
                return true;
            }
        }
        if let Some(meta_name) = attr_value(tag, "name") {
            if meta_name.to_ascii_lowercase().starts_with("twitter:") {
                return true;
            }
        }
    }
    false
}

fn attr_eq(tag: &str, name: &str, expected: &str) -> bool {
    attr_value(tag, name).is_some_and(|value| value.eq_ignore_ascii_case(expected))
}

fn attr_has_token(tag: &str, name: &str, token: &str) -> bool {
    attr_value(tag, name).is_some_and(|value| {
        value
            .split_whitespace()
            .any(|part| part.eq_ignore_ascii_case(token))
    })
}

fn attr_value<'a>(tag: &'a str, name: &str) -> Option<&'a str> {
    let (start, end) = find_attr_value_bounds(tag, name)?;
    Some(&tag[start..end])
}

fn find_attr_value_bounds(tag: &str, name: &str) -> Option<(usize, usize)> {
    let lower = tag.to_ascii_lowercase();
    let needle = format!("{}=", name.to_ascii_lowercase());
    let mut search = 0;
    while let Some(pos) = lower[search..].find(&needle) {
        let abs = search + pos;
        let boundary_ok = abs == 0
            || lower.as_bytes()[abs - 1].is_ascii_whitespace()
            || lower.as_bytes()[abs - 1] == b'<';
        if !boundary_ok {
            search = abs + 1;
            continue;
        }
        let bytes = tag.as_bytes();
        let i = abs + needle.len();
        if i >= bytes.len() {
            return None;
        }
        let quote = bytes[i];
        if quote == b'"' || quote == b'\'' {
            let start = i + 1;
            let end = tag[start..].find(quote as char)?;
            return Some((start, start + end));
        }
        let start = i;
        let end = tag[start..]
            .find(|ch: char| ch.is_ascii_whitespace() || ch == '>')
            .unwrap_or(tag.len() - start);
        return Some((start, start + end));
    }
    None
}

fn tag_name(tag: &str) -> &str {
    let mut name = tag.trim_start();
    if let Some(rest) = name.strip_prefix('<') {
        name = rest;
    }
    if let Some(rest) = name.strip_prefix('/') {
        name = rest;
    }
    let end = name
        .find(|ch: char| ch.is_ascii_whitespace() || ch == '>' || ch == '/')
        .unwrap_or(name.len());
    &name[..end]
}

fn find_anchor(html: &str) -> Option<usize> {
    let bytes = html.as_bytes();
    let mut i = 0;
    while i + 2 < bytes.len() {
        if bytes[i] == b'<' && bytes[i + 1].eq_ignore_ascii_case(&b'a') {
            let next = bytes[i + 2];
            if next.is_ascii_whitespace() || next == b'>' || next == b'/' {
                return Some(i);
            }
        }
        i += 1;
    }
    None
}

fn find_head_open(html: &str) -> Option<usize> {
    let bytes = html.as_bytes();
    let mut i = 0;
    while i + 5 < bytes.len() {
        if bytes[i] == b'<'
            && bytes[i + 1].eq_ignore_ascii_case(&b'h')
            && bytes[i + 2].eq_ignore_ascii_case(&b'e')
            && bytes[i + 3].eq_ignore_ascii_case(&b'a')
            && bytes[i + 4].eq_ignore_ascii_case(&b'd')
        {
            let next = bytes[i + 5];
            if next == b'>' || next.is_ascii_whitespace() || next == b'/' {
                return Some(i);
            }
        }
        i += 1;
    }
    None
}

fn find_head_close(html: &str, from: usize) -> Option<usize> {
    let bytes = html.as_bytes();
    let mut i = from;
    while i + 7 <= bytes.len() {
        if bytes[i] == b'<'
            && bytes[i + 1] == b'/'
            && bytes[i + 2].eq_ignore_ascii_case(&b'h')
            && bytes[i + 3].eq_ignore_ascii_case(&b'e')
            && bytes[i + 4].eq_ignore_ascii_case(&b'a')
            && bytes[i + 5].eq_ignore_ascii_case(&b'd')
            && bytes[i + 6] == b'>'
        {
            return Some(i);
        }
        i += 1;
    }
    None
}

fn find_tag_end(html: &str) -> Option<usize> {
    let bytes = html.as_bytes();
    let mut i = 0;
    let mut quote = 0u8;
    while i < bytes.len() {
        let byte = bytes[i];
        if quote != 0 {
            if byte == quote {
                quote = 0;
            }
            i += 1;
            continue;
        }
        if byte == b'"' || byte == b'\'' {
            quote = byte;
            i += 1;
            continue;
        }
        if byte == b'>' {
            return Some(i);
        }
        i += 1;
    }
    None
}

fn raw_end(html: &str, closing: &str) -> Option<usize> {
    find_ci_literal(html, closing).map(|index| index + closing.len())
}

fn find_ci_literal(hay: &str, needle: &str) -> Option<usize> {
    let needle = needle.as_bytes();
    let bytes = hay.as_bytes();
    if needle.is_empty() || needle.len() > bytes.len() {
        return None;
    }
    let last = bytes.len() - needle.len();
    let mut i = 0;
    while i <= last {
        if bytes[i..]
            .iter()
            .zip(needle.iter())
            .all(|(left, right)| left.eq_ignore_ascii_case(right))
        {
            return Some(i);
        }
        i += 1;
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::package_dist;
    use std::path::PathBuf;
    use std::time::{SystemTime, UNIX_EPOCH};

    const STALE: &str = r##"<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta
  name="description"
  content="Jesus Bustillos-Molina — Independent research on AI agent architecture, economics, and security.">
<link rel='canonical' href='https://jbm-agent-architecture.netlify.app/'>
<meta property="og:title" content="Jesus Bustillos-Molina — AI Systems / Cybersecurity">
<meta property="og:description" content="Jesus Bustillos-Molina — Independent research on AI agent architecture, economics, and security.">
<meta
  property="og:url"
  content="https://jesusmbm.github.io/jbusty.github.io/">
<meta name="twitter:card" content="summary_large_image">
<title>Jesus Bustillos-Molina — AI Systems / Cybersecurity</title>
<style>body{color:#fff} .keep > b{color:red}</style>
</head>
<body>
<a class="skip" href="#main">Skip to the guide</a>
<a class="brand" href="https://jesusmbm.github.io/jbusty.github.io/"><b>JBM</b><span>← Portfolio</span></a>
<a data-guide="honeyquest" href="https://jesusmbm.github.io/jbusty.github.io/honeyquest/">Honey</a>
<a data-guide="jbm-secure-sdlc" href="https://jesusmbm.github.io/jbusty.github.io/">SDLC home</a>
<a data-guide="jbm-satellite-cyber" href="https://jbm-satellite-cyber.netlify.app/">Satellite</a>
<a href="https://jbm-open-models-explained.netlify.app/">Open models</a>
<a href="/research/jbm-harness-economics/">Costs</a>
<a href="/honeyquest/">Relative honey</a>
<p>BODY-STAYS and the visible guide.</p>
</body></html>"##;

    #[test]
    fn stale_packaged_heads_do_not_share_the_portfolio_or_netlify() {
        let root = temp_dir("share-src");
        let dist = temp_dir("share-dist");
        let _cleanup = Cleanup(vec![root.clone(), dist.clone()]);
        for page in PUBLISHED_PAGES {
            let path = root.join(source_relative(page.slug));
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(&path, STALE).unwrap();
        }
        fs::write(
            dist.join("index.html"),
            format!("<title>{PORTFOLIO_TITLE}</title>"),
        )
        .unwrap();
        package_dist(&root, &dist).unwrap();

        let homepage = fs::read_to_string(dist.join("index.html")).unwrap();
        assert_eq!(homepage, format!("<title>{PORTFOLIO_TITLE}</title>"));

        for page in PUBLISHED_PAGES {
            let html = fs::read_to_string(dist.join(page.index_relative())).unwrap();
            assert_page_share(&html, page);
            assert!(html.contains("Skip to the guide"));
            assert!(html.contains("← Portfolio"));
            assert!(html.contains("BODY-STAYS"));
            assert!(html.contains(".keep > b{color:red}"));
            assert!(html.contains(&format!("href=\"{}\"", pages_url("honeyquest"))));
            assert!(html.contains(&format!("href=\"{}\"", pages_url("jbm-secure-sdlc"))));
            assert!(html.contains(&format!("href=\"{}\"", pages_url("jbm-satellite-cyber"))));
            assert!(html.contains(&format!(
                "href=\"{}\"",
                pages_url("jbm-open-models-explained")
            )));
            assert!(html.contains(&format!("href=\"{}\"", pages_url("jbm-harness-economics"))));
            assert!(html.contains("href=\"https://jesusmbm.github.io/jbusty.github.io/\""));
            assert!(!html.contains("summary_large_image"));
            assert!(!html.contains(PORTFOLIO_TITLE));
            assert!(!html.contains(PORTFOLIO_DESCRIPTION));
            assert!(!html.contains("netlify.app"));
        }
    }

    #[test]
    fn packaging_real_sources_rewrites_every_subpage() {
        let repo = crate::workspace_root();
        let dist = temp_dir("share-real");
        let _cleanup = Cleanup(vec![dist.clone()]);
        package_dist(&repo, &dist).unwrap();
        for page in PUBLISHED_PAGES {
            let html = fs::read_to_string(dist.join(page.index_relative()))
                .unwrap_or_else(|err| panic!("{}: {err}", page.slug));
            assert_page_share(&html, page);
            assert!(
                html.contains("← Portfolio"),
                "{} lost portfolio navigation",
                page.slug
            );
            assert!(!html.contains("netlify.app"), "{}", page.slug);
            assert!(!html.contains(PORTFOLIO_TITLE), "{}", page.slug);
        }
        let frontier =
            fs::read_to_string(dist.join("research/jbm-ai-cybersecurity-frontier/index.html"))
                .unwrap();
        assert!(frontier.contains("When AI Agents Become Cyber Capabilities"));
        assert!(frontier.contains("--bg:#08060f"));
        let honey = fs::read_to_string(dist.join("honeyquest/index.html")).unwrap();
        assert!(honey.contains("Skip to the guide"));
        assert!(honey.contains("A test of what looks worth investigating"));
    }

    fn assert_page_share(html: &str, page: &PublishedPage) {
        let url = page.url();
        assert_eq!(
            html.matches("rel=\"canonical\"").count(),
            1,
            "{}",
            page.slug
        );
        assert_eq!(html.matches("rel='canonical'").count(), 0, "{}", page.slug);
        assert_eq!(
            html.matches("property=\"og:url\"").count(),
            1,
            "{}",
            page.slug
        );
        assert_eq!(
            html.matches("property=\"og:title\"").count(),
            1,
            "{}",
            page.slug
        );
        assert_eq!(tag_attr(html, "rel=\"canonical\"", "href"), url);
        assert_eq!(tag_attr(html, "property=\"og:url\"", "content"), url);
        assert_eq!(
            tag_attr(html, "property=\"og:title\"", "content"),
            page.title
        );
        assert_eq!(
            tag_attr(html, "property=\"og:description\"", "content"),
            page.description
        );
        assert_eq!(
            tag_attr(html, "name=\"description\"", "content"),
            page.description
        );
        assert_eq!(tag_attr(html, "property=\"og:type\"", "content"), "article");
        assert_eq!(
            tag_attr(html, "property=\"og:site_name\"", "content"),
            "JBM Research"
        );
        assert_eq!(
            tag_attr(html, "name=\"twitter:card\"", "content"),
            "summary"
        );
        assert_eq!(
            tag_attr(html, "name=\"twitter:title\"", "content"),
            page.title
        );
        assert_eq!(
            tag_attr(html, "name=\"twitter:description\"", "content"),
            page.description
        );
        assert!(html.contains(&format!("<title>{}</title>", escape(page.title))));
        assert_ne!(
            tag_attr(html, "property=\"og:title\"", "content"),
            PORTFOLIO_TITLE
        );
        assert_ne!(tag_attr(html, "rel=\"canonical\"", "href"), PORTFOLIO_URL);
        assert_ne!(
            tag_attr(html, "property=\"og:url\"", "content"),
            PORTFOLIO_URL
        );
        assert!(!tag_attr(html, "rel=\"canonical\"", "href").contains("netlify.app"));
        assert!(!tag_attr(html, "property=\"og:url\"", "content").contains("netlify.app"));
        assert!(html.matches("<title>").count() == 1);
    }

    fn tag_attr(html: &str, marker: &str, attr: &str) -> String {
        let pos = html
            .find(marker)
            .unwrap_or_else(|| panic!("missing {marker}"));
        let start = html[..pos].rfind('<').unwrap();
        let end = html[pos..].find('>').unwrap() + pos;
        attr_value(&html[start..=end], attr)
            .unwrap_or_else(|| panic!("{marker} missing {attr}"))
            .to_string()
    }

    fn source_relative(slug: &str) -> PathBuf {
        if slug == "honeyquest" {
            PathBuf::from("public/honeyquest/index.html")
        } else if matches!(
            slug,
            "jbm-ai-cybersecurity-frontier" | "jbm-cve-ai-correlation"
        ) {
            PathBuf::from(format!("research/{slug}/index.html"))
        } else {
            PathBuf::from(format!("connected-sites/{slug}/index.html"))
        }
    }

    fn temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let path = std::env::temp_dir().join(format!(
            "research-pack-{label}-{}-{nanos}",
            std::process::id()
        ));
        if path.exists() {
            fs::remove_dir_all(&path).unwrap();
        }
        fs::create_dir_all(&path).unwrap();
        path
    }

    struct Cleanup(Vec<PathBuf>);

    impl Drop for Cleanup {
        fn drop(&mut self) {
            for path in &self.0 {
                let _ = fs::remove_dir_all(path);
            }
        }
    }
}
