# Jesus Bustillos-Molina — portfolio

Leptos client-side app compiled to WebAssembly with [Trunk](https://trunkrs.dev/). The GitHub Pages artifact is `dist/`, served from `/jbusty.github.io/`.

## Prerequisites

- Rustup with the stable toolchain
- The `wasm32-unknown-unknown` target: `rustup target add wasm32-unknown-unknown`
- Trunk 0.22.x (`cargo install trunk --locked`, or a [prebuilt release](https://github.com/trunk-rs/trunk/releases/tag/v0.22.2))

On Windows, `cargo` and `rustc` live in `%USERPROFILE%\.cargo\bin`. Add that directory to `PATH`. `wasm32-unknown-unknown` does not need the MSVC linker. Installing Trunk from source does. If `cargo install trunk` cannot link, download `trunk-x86_64-pc-windows-msvc.zip` and run that `trunk.exe`.

## Build and run

From the repository root:

```bash
cargo test --workspace
trunk build --release
```

`trunk build --release` writes `dist/`, including the portfolio wasm bundle and the research pages under `dist/research/`. That directory is what GitHub Pages publishes.

Local production preview (assets are prefixed with `/jbusty.github.io/`):

```bash
trunk build --release
```

Serve the parent of a `jbusty.github.io` folder whose contents are `dist/`, then open `http://127.0.0.1:4173/jbusty.github.io/`.

Day-to-day development without the project base path:

```bash
trunk serve --public-url /
```

## Layout

- `crates/site` — Leptos CSR crate. `main.rs` mounts `App` into `#root`.
- `crates/site/src/sections` and `crates/site/src/motion` — UI modules. Until those `mod.rs` files exist, the crate compiles against stubs.
- `crates/site/styles` — stylesheet directory. Link `site.css` from `index.html` with `<link data-trunk rel="css" href="crates/site/styles/site.css" />` when it is added.
- `crates/research-pack` — native helper. A `Cargo.toml` there joins the workspace through `members = ["crates/*"]`.
