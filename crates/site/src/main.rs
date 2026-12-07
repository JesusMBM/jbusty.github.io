use leptos::mount::mount_to;
use leptos::prelude::*;
use wasm_bindgen::JsCast;

fn main() {
    console_error_panic_hook::set_once();

    let window = web_sys::window().expect("window");
    let document = window.document().expect("document");
    let root = document
        .get_element_by_id("root")
        .expect("#root mount point");
    let root: web_sys::HtmlElement = root.unchecked_into();

    mount_to(root, || view! { <site::App /> }).forget();
}
