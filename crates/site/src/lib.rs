//! Portfolio crate. UI lives in `app`, `data`, and `sections`.
//! `motion` and `ascii` host both the wasm engine and the Leptos wrappers.

pub mod app;
pub mod ascii;
pub mod data;
pub mod motion;
pub mod sections;

pub use app::App;
