//! Small DOM helpers shared by the motion and ascii modules.

use std::cell::RefCell;

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{
    AddEventListenerOptions, CanvasRenderingContext2d, CssStyleDeclaration, Document, Element,
    Event, EventTarget, HtmlCanvasElement, HtmlElement, Window,
};

pub const QUERY_REDUCED: &str = "(prefers-reduced-motion: reduce)";
pub const QUERY_FINE: &str = "(hover: hover) and (pointer: fine)";

thread_local! {
    static LAST_ERROR: RefCell<String> = const { RefCell::new(String::new()) };
}

pub fn last_error() -> String {
    LAST_ERROR.with(|slot| slot.borrow().clone())
}

pub fn note_error(prefix: &str, err: &JsValue) {
    let detail = err.as_string().unwrap_or_else(|| format!("{err:?}"));
    let line = format!("{prefix}: {detail}");
    LAST_ERROR.with(|slot| *slot.borrow_mut() = line.clone());
    web_sys::console::error_1(&JsValue::from_str(&line));
}

pub fn window() -> Option<Window> {
    web_sys::window()
}

pub fn document() -> Result<Document, JsValue> {
    window()
        .and_then(|win| win.document())
        .ok_or_else(|| JsValue::from_str("document unavailable"))
}

pub fn page_hidden() -> bool {
    document().map(|doc| doc.hidden()).unwrap_or(false)
}

pub fn fine_pointer() -> bool {
    let Some(win) = window() else {
        return false;
    };
    win.match_media(QUERY_FINE)
        .ok()
        .flatten()
        .map(|list| list.matches())
        .unwrap_or(false)
}

pub fn now_ms() -> f64 {
    window()
        .and_then(|win| win.performance())
        .map(|perf| perf.now())
        .unwrap_or(0.0)
}

pub fn viewport() -> (f64, f64) {
    let Some(win) = window() else {
        return (1.0, 1.0);
    };
    let width = win
        .inner_width()
        .ok()
        .and_then(|value| value.as_f64())
        .unwrap_or(1.0)
        .max(1.0);
    let height = win
        .inner_height()
        .ok()
        .and_then(|value| value.as_f64())
        .unwrap_or(1.0)
        .max(1.0);
    (width, height)
}

pub fn elem(tag: &str, class_name: &str) -> Result<Element, JsValue> {
    let el = document()?.create_element(tag)?;
    if !class_name.is_empty() {
        el.set_class_name(class_name);
    }
    Ok(el)
}

pub fn css(el: &Element) -> CssStyleDeclaration {
    el.unchecked_ref::<HtmlElement>().style()
}

pub fn ctx2d(canvas: &HtmlCanvasElement, will_read: bool) -> Result<CanvasRenderingContext2d, JsValue> {
    let opts = js_sys::Object::new();
    js_sys::Reflect::set(&opts, &JsValue::from_str("alpha"), &JsValue::TRUE)?;
    if will_read {
        js_sys::Reflect::set(
            &opts,
            &JsValue::from_str("willReadFrequently"),
            &JsValue::TRUE,
        )?;
    }
    let obj = canvas
        .get_context_with_context_options("2d", &opts)?
        .ok_or_else(|| JsValue::from_str("2d context unavailable"))?;
    obj.dyn_into::<CanvasRenderingContext2d>()
        .map_err(JsValue::from)
}

pub struct Listen {
    target: EventTarget,
    kind: &'static str,
    cb: Closure<dyn FnMut(Event)>,
}

impl Listen {
    pub fn add<F>(target: &EventTarget, kind: &'static str, passive: bool, f: F) -> Result<Self, JsValue>
    where
        F: FnMut(Event) + 'static,
    {
        let cb = Closure::wrap(Box::new(f) as Box<dyn FnMut(Event)>);
        if passive {
            let opts = AddEventListenerOptions::new();
            opts.set_passive(true);
            target.add_event_listener_with_callback_and_add_event_listener_options(
                kind,
                cb.as_ref().unchecked_ref(),
                &opts,
            )?;
        } else {
            target.add_event_listener_with_callback(kind, cb.as_ref().unchecked_ref())?;
        }
        Ok(Self {
            target: target.clone(),
            kind,
            cb,
        })
    }
}

impl Drop for Listen {
    fn drop(&mut self) {
        let _ = self.target.remove_event_listener_with_callback(
            self.kind,
            self.cb.as_ref().unchecked_ref(),
        );
    }
}

pub fn when_fonts_ready(done: fn()) {
    let Ok(doc) = document() else {
        done();
        return;
    };
    let Ok(fonts) = js_sys::Reflect::get(doc.as_ref(), &JsValue::from_str("fonts")) else {
        done();
        return;
    };
    if fonts.is_undefined() || fonts.is_null() {
        done();
        return;
    }
    let Ok(ready) = js_sys::Reflect::get(&fonts, &JsValue::from_str("ready")) else {
        done();
        return;
    };
    let Ok(promise) = ready.dyn_into::<js_sys::Promise>() else {
        done();
        return;
    };
    let cb = Closure::once(move |_: JsValue| done());
    let _ = promise.then(&cb);
    cb.forget();
}
