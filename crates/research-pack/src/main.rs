use std::env;
use std::path::PathBuf;
use std::process::ExitCode;

use research_pack::{find_root, run, CONNECTED_SITES, STANDALONE_DOSSIERS};

fn main() -> ExitCode {
    match run_cli() {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            eprintln!("error: {err}");
            ExitCode::from(1)
        }
    }
}

fn run_cli() -> Result<(), String> {
    let mut args = env::args().skip(1);
    let mut root: Option<PathBuf> = None;
    let mut dist: Option<PathBuf> = None;
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--help" | "-h" => {
                print_help();
                return Ok(());
            }
            "--root" => {
                root = Some(require_value(&mut args, "--root")?);
            }
            "--dist" => {
                dist = Some(require_value(&mut args, "--dist")?);
            }
            other if other.starts_with('-') => {
                return Err(format!("unknown argument {other}"));
            }
            other => return Err(format!("unexpected argument {other}")),
        }
    }

    let cwd = env::current_dir().map_err(|err| format!("current directory: {err}"))?;
    let root = match root {
        Some(path) => resolve_path(&cwd, path),
        None => find_root(&cwd).ok_or_else(|| {
            "could not find research/content. Pass --root with the repository root.".to_string()
        })?,
    };
    let dist = match dist {
        Some(path) => resolve_path(&cwd, path),
        None => root.join("dist"),
    };

    let count = run(&root, &dist)?;
    println!("Generated {count} complete, source-backed guides.");
    println!(
        "Packaged {} connected research guides and {} standalone dossiers.",
        CONNECTED_SITES.len(),
        STANDALONE_DOSSIERS.len()
    );
    Ok(())
}

fn require_value(args: &mut impl Iterator<Item = String>, flag: &str) -> Result<PathBuf, String> {
    args.next()
        .map(PathBuf::from)
        .ok_or_else(|| format!("{flag} needs a path"))
}

fn resolve_path(cwd: &std::path::Path, path: PathBuf) -> PathBuf {
    if path.is_absolute() {
        path
    } else {
        cwd.join(path)
    }
}

fn print_help() {
    println!(
        "\
research-pack — generate research guides and package them into dist

Usage:
  research-pack [--root DIR] [--dist DIR]

Reads research/content/*.json, writes connected-sites/<slug>/ or
public/honeyquest/, copies guide.css, guide.js, and calculations.mjs,
then packages connected guides and the standalone dossiers into
<dist>/research/<slug>/ and honeyquest into <dist>/honeyquest/.
After the copy, each packaged subpage head is rewritten so its title,
description, canonical, Open Graph, and Twitter tags describe that page
on https://jesusmbm.github.io/jbusty.github.io/. Related-guide links in
those copies point at the same Pages URLs.

--dist defaults to <root>/dist. Run this after the Trunk site build so
the packaged guides land beside the site output."
    );
}
