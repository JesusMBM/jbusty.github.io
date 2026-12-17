//! Research guide generator and dist packager.
//!
//! This replaces `research/generate.mjs` and `scripts/package-research.mjs`.
//! Honeyquest is written to `public/honeyquest/` and packaged at `dist/honeyquest/`.
//! Connected guides are written to `connected-sites/<slug>/` and packaged at
//! `dist/research/<slug>/`. The two standalone dossiers are copied from
//! `research/<slug>/` without regenerating their published HTML.

mod calc;
mod html;
mod load;
mod package;
mod share;
mod validate;

pub use calc::{estimate_cost, CostEstimate, CostModel, LongContext, Scenario};
pub use html::{escape, guide_url, reading_minutes, render_guide};
pub use load::{load_guides, Guide, Section, Source};
pub use package::{
    generate_guides, generated_output_dir, package_dist, run, CONNECTED_SITES, STANDALONE_DOSSIERS,
};
pub use validate::validate_guides;

use std::path::{Path, PathBuf};

pub fn workspace_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .canonicalize()
        .unwrap_or_else(|_| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../.."))
}

pub fn find_root(start: &Path) -> Option<PathBuf> {
    let mut current = start.to_path_buf();
    loop {
        if current.join("research").join("content").is_dir() {
            return Some(current);
        }
        if !current.pop() {
            return None;
        }
    }
}
