use wasm_bindgen::prelude::*;
use web_sys::Element;

/// Marks `el` as the fixed ambient backdrop (`ambient-backdrop`).
#[wasm_bindgen(js_name = mount_ambient_backdrop)]
pub fn mount_ambient_backdrop(el: &Element) -> Result<(), JsValue> {
    add_class(el, "ambient-backdrop");
    el.set_attribute("aria-hidden", "true")?;
    Ok(())
}

pub(crate) fn add_class(el: &Element, name: &str) {
    let current = el.class_name();
    if current.split_whitespace().any(|part| part == name) {
        return;
    }
    if current.is_empty() {
        el.set_class_name(name);
    } else {
        el.set_class_name(&format!("{current} {name}"));
    }
}
