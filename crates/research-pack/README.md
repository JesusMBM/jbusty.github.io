# research-pack

Rust replacement for `research/generate.mjs` and `scripts/package-research.mjs`.

```text
cargo run -p research-pack -- --dist dist
```

On Windows, put `%USERPROFILE%\.cargo\bin` on `PATH` first. `scripts/package-research.ps1` does that and forwards arguments.

The packager:

1. Reads `research/content/*.json` in filename order.
2. Writes each guide to `connected-sites/<slug>/`, or `public/honeyquest/` for Honeyquest, including `guide.css`, `guide.js`, and `calculations.mjs`.
3. Copies the six connected guides to `<dist>/research/<slug>/`.
4. Copies the standalone dossiers `research/jbm-ai-cybersecurity-frontier` and `research/jbm-cve-ai-correlation` to `<dist>/research/<slug>/` without regenerating their HTML.
5. Copies Honeyquest to `<dist>/honeyquest/` so it is published at `/honeyquest/` after the Trunk build. Same-origin guides are published from `dist/research/<slug>/`, which is `/jbusty.github.io/research/<slug>/` on GitHub Pages.
6. Rewrites each packaged subpage (`dist/research/<slug>/index.html` for the eight research slugs, and `dist/honeyquest/index.html`). The page title, description, canonical, `og:title`, `og:description`, `og:url`, `og:type` (`article`), `og:site_name` (`JBM Research`), `twitter:card` (`summary`), `twitter:title`, and `twitter:description` describe that subpage. `canonical` and `og:url` are `https://jesusmbm.github.io/jbusty.github.io/research/<slug>/`, or `.../honeyquest/` for Honeyquest. Related-guide links in the packaged copy use those Pages URLs. Source files under `connected-sites/` and `public/honeyquest/` are left unchanged.

`cargo test -p research-pack` ports the content checks and the cost-calculator checks, and compares generated HTML with the Node generator.

If `cargo test` cannot link because `kernel32.lib` is missing, `cargo check -p research-pack` still typechecks the crate. Install the Microsoft C++ build tools (the Windows SDK libraries that provide `kernel32.lib`) and rerun the tests. No separate prebuilt binary is required once that linker input is present.
