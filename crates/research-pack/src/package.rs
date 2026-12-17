use std::fs;
use std::path::Path;

use crate::html::render_guide;
use crate::load::load_guides;
use crate::share::rewrite_published_share;

pub const CONNECTED_SITES: &[&str] = &[
    "jbm-agent-architecture",
    "jbm-agent-sandbox-review",
    "jbm-open-models-explained",
    "jbm-harness-economics",
    "jbm-secure-sdlc",
    "jbm-satellite-cyber",
];

pub const STANDALONE_DOSSIERS: &[&str] = &[
    "jbm-ai-cybersecurity-frontier",
    "jbm-cve-ai-correlation",
];

const ASSETS: &[&str] = &["guide.css", "guide.js", "calculations.mjs"];

pub fn generated_output_dir(root: &Path, slug: &str) -> std::path::PathBuf {
    if slug == "honeyquest" {
        root.join("public").join("honeyquest")
    } else {
        root.join("connected-sites").join(slug)
    }
}

pub fn generate_guides(root: &Path) -> Result<usize, String> {
    let content = root.join("research").join("content");
    let guides = load_guides(&content)?;
    let mut pages = Vec::with_capacity(guides.len());
    for index in 0..guides.len() {
        pages.push((guides[index].slug.clone(), render_guide(&guides, index)?));
    }
    let asset_dir = root.join("research").join("assets");
    for asset in ASSETS {
        let path = asset_dir.join(asset);
        if !path.is_file() {
            return Err(format!("missing asset {}", path.display()));
        }
    }
    for (slug, html) in &pages {
        let out = generated_output_dir(root, slug);
        fs::create_dir_all(&out).map_err(|err| format!("{}: {err}", out.display()))?;
        let index = out.join("index.html");
        fs::write(&index, html).map_err(|err| format!("{}: {err}", index.display()))?;
        for asset in ASSETS {
            let from = asset_dir.join(asset);
            let to = out.join(asset);
            fs::copy(&from, &to).map_err(|err| format!("{}: {err}", to.display()))?;
        }
    }
    Ok(pages.len())
}

pub fn package_dist(root: &Path, dist: &Path) -> Result<(), String> {
    for slug in CONNECTED_SITES {
        replace_dir(
            &root.join("connected-sites").join(slug),
            &dist.join("research").join(slug),
        )?;
    }
    for slug in STANDALONE_DOSSIERS {
        replace_dir(
            &root.join("research").join(slug),
            &dist.join("research").join(slug),
        )?;
    }
    replace_dir(
        &root.join("public").join("honeyquest"),
        &dist.join("honeyquest"),
    )?;
    rewrite_published_share(dist)?;
    Ok(())
}

/// Generate guides, then copy them and the standalone dossiers into `dist`.
pub fn run(root: &Path, dist: &Path) -> Result<usize, String> {
    let count = generate_guides(root)?;
    package_dist(root, dist)?;
    Ok(count)
}

fn replace_dir(src: &Path, dst: &Path) -> Result<(), String> {
    if !src.is_dir() {
        return Err(format!("missing source directory {}", src.display()));
    }
    if dst.exists() {
        fs::remove_dir_all(dst).map_err(|err| format!("{}: {err}", dst.display()))?;
    }
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent).map_err(|err| format!("{}: {err}", parent.display()))?;
    }
    copy_dir(src, dst)
}

fn copy_dir(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|err| format!("{}: {err}", dst.display()))?;
    for entry in fs::read_dir(src).map_err(|err| format!("{}: {err}", src.display()))? {
        let entry = entry.map_err(|err| format!("{}: {err}", src.display()))?;
        let to = dst.join(entry.file_name());
        let file_type = entry
            .file_type()
            .map_err(|err| format!("{}: {err}", entry.path().display()))?;
        if file_type.is_dir() {
            copy_dir(&entry.path(), &to)?;
        } else {
            fs::copy(entry.path(), &to).map_err(|err| format!("{}: {err}", to.display()))?;
        }
    }
    Ok(())
}
