use std::path::Path;

/// True when another agent has provided this module at the declared path.
fn module_ready(name: &str) -> bool {
    let src = Path::new("src");
    src.join(format!("{name}.rs")).is_file() || src.join(name).join("mod.rs").is_file()
}

fn main() {
    println!("cargo:rustc-check-cfg=cfg(has_sections)");
    println!("cargo:rustc-check-cfg=cfg(has_motion)");
    println!("cargo:rerun-if-changed=src/sections.rs");
    println!("cargo:rerun-if-changed=src/sections/mod.rs");
    println!("cargo:rerun-if-changed=src/motion.rs");
    println!("cargo:rerun-if-changed=src/motion/mod.rs");

    if module_ready("sections") {
        println!("cargo:rustc-cfg=has_sections");
    }
    if module_ready("motion") {
        println!("cargo:rustc-cfg=has_motion");
    }
}
