//! Cursor spotlight. Writes `--spot-x` / `--spot-y` for the site's card glow.
//! Fine pointers only. This is a paint-position update, not a running animation.

use std::cell::RefCell;

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Element, EventTarget, PointerEvent};

use super::dom::{self, Listen};

thread_local! {
    static BINDS: RefCell<Vec<Listen>> = const { RefCell::new(Vec::new()) };
}

#[wasm_bindgen(js_name = bind_spotlight)]
pub fn bind_spotlight(el: &Element) -> Result<(), JsValue> {
    if !dom::fine_pointer() {
        return Ok(());
    }
    let target: &EventTarget = el.unchecked_ref();
    let tracked = el.clone();
    let listen = Listen::add(target, "pointermove", true, move |event| {
        let Ok(pointer) = event.dyn_into::<PointerEvent>() else {
            return;
        };
        let rect = tracked.get_bounding_client_rect();
        let width = rect.width();
        let height = rect.height();
        if width <= 1.0 || height <= 1.0 {
            return;
        }
        let x = ((pointer.client_x() as f64 - rect.left()) / width * 100.0).clamp(0.0, 100.0);
        let y = ((pointer.client_y() as f64 - rect.top()) / height * 100.0).clamp(0.0, 100.0);
        let style = dom::css(&tracked);
        let _ = style.set_property("--spot-x", &format!("{x:.2}%"));
        let _ = style.set_property("--spot-y", &format!("{y:.2}%"));
    })?;
    BINDS.with(|slot| slot.borrow_mut().push(listen));
    Ok(())
}
