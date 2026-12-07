use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

use research_pack::generate_guides;

#[test]
fn generated_html_matches_node() {
    let repo = research_pack::workspace_root();
    let temp = std::env::temp_dir().join(format!("research-pack-parity-{}", std::process::id()));
    let _cleanup = Cleanup(temp.clone());
    if temp.exists() {
        fs::remove_dir_all(&temp).unwrap();
    }
    copy_dir(&repo.join("research").join("content"), &temp.join("research").join("content"));
    copy_dir(&repo.join("research").join("assets"), &temp.join("research").join("assets"));
    fs::copy(
        repo.join("research").join("generate.mjs"),
        temp.join("research").join("generate.mjs"),
    )
    .unwrap();

    let node = Command::new("node")
        .arg("research/generate.mjs")
        .current_dir(&temp)
        .output()
        .expect("node is required to compare guide HTML");
    assert!(
        node.status.success(),
        "node generate failed\n{}",
        String::from_utf8_lossy(&node.stderr)
    );
    let node_pages = read_indexes(&temp);
    generate_guides(&temp).expect("rust generate");
    let rust_pages = read_indexes(&temp);
    assert_eq!(
        node_pages.len(),
        rust_pages.len(),
        "page count node {} rust {}",
        node_pages.len(),
        rust_pages.len()
    );
    for (rel, node_html) in &node_pages {
        let rust_html = rust_pages.get(rel).unwrap_or_else(|| panic!("missing {rel}"));
        assert_same(rel, node_html, rust_html);
    }
}

fn read_indexes(root: &Path) -> std::collections::BTreeMap<String, String> {
    let mut pages = std::collections::BTreeMap::new();
    let connected = root.join("connected-sites");
    for entry in fs::read_dir(&connected).unwrap() {
        let entry = entry.unwrap();
        let index = entry.path().join("index.html");
        let rel = format!(
            "connected-sites/{}/index.html",
            entry.file_name().to_string_lossy()
        );
        pages.insert(rel, normalize(&fs::read_to_string(index).unwrap()));
    }
    let honey = root.join("public").join("honeyquest").join("index.html");
    pages.insert(
        "public/honeyquest/index.html".into(),
        normalize(&fs::read_to_string(honey).unwrap()),
    );
    pages
}

fn normalize(html: &str) -> String {
    html.replace("\r\n", "\n")
}

fn assert_same(rel: &str, node: &str, rust: &str) {
    if node == rust {
        return;
    }
    panic!("{rel} diverged\n{}", diverge(node, rust));
}

fn diverge(node: &str, rust: &str) -> String {
    let shared = node
        .bytes()
        .zip(rust.bytes())
        .take_while(|(left, right)| left == right)
        .count();
    let start = floor_char(node, shared.saturating_sub(80));
    let node_end = floor_char_forward(node, (shared + 160).min(node.len()));
    let rust_end = floor_char_forward(rust, (shared + 160).min(rust.len()));
    format!(
        "byte {shared} of node {} / rust {}\nNODE: {}\nRUST: {}",
        node.len(),
        rust.len(),
        &node[start..node_end],
        &rust[floor_char(rust, start)..rust_end]
    )
}

fn floor_char(value: &str, mut index: usize) -> usize {
    if index > value.len() {
        index = value.len();
    }
    while index > 0 && !value.is_char_boundary(index) {
        index -= 1;
    }
    index
}

fn floor_char_forward(value: &str, mut index: usize) -> usize {
    if index > value.len() {
        return value.len();
    }
    while index < value.len() && !value.is_char_boundary(index) {
        index += 1;
    }
    index
}

fn copy_dir(src: &Path, dst: &Path) {
    fs::create_dir_all(dst).unwrap();
    for entry in fs::read_dir(src).unwrap() {
        let entry = entry.unwrap();
        let to = dst.join(entry.file_name());
        if entry.file_type().unwrap().is_dir() {
            copy_dir(&entry.path(), &to);
        } else {
            fs::copy(entry.path(), to).unwrap();
        }
    }
}

struct Cleanup(PathBuf);

impl Drop for Cleanup {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}
