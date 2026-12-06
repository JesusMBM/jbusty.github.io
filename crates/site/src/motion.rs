//! Motion primitives for the JBM portfolio, callable from Leptos CSR.
//!
//! The ASCII lotus gate and the full-page shader live in [`crate::ascii`].
//! Both honor `prefers-reduced-motion` and [`set_reduced_motion_override`].

mod ambient;
mod magnetic;
mod reveal;
mod scramble;
mod scroll;
mod spotlight;
mod spring;

pub(crate) mod dom;
pub(crate) mod ease;
pub(crate) mod raf;
pub(crate) mod reduced;

pub use ambient::mount_ambient_backdrop;
pub use magnetic::bind_magnetic;
pub use reveal::{bind_reveal, bind_stagger_group};
pub use scramble::scramble_text;
pub use spotlight::bind_spotlight;
pub use scroll::mount_scroll_progress;

use leptos::prelude::*;
use send_wrapper::SendWrapper;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;

/// CSS `cubic-bezier(0.16, 1, 0.3, 1)` — the site's `EASE_OUT_EXPO` curve.
#[wasm_bindgen(js_name = ease_out_expo)]
pub fn ease_out_expo(t: f64) -> f64 {
    ease::ease_out_expo(t)
}

/// `true` when animation must stop.
#[wasm_bindgen(js_name = prefers_reduced_motion)]
pub fn prefers_reduced_motion() -> bool {
    reduced::prefers_reduced_motion()
}

/// Force reduced motion for tests and in-page toggles.
#[wasm_bindgen(js_name = set_reduced_motion_override)]
pub fn set_reduced_motion_override(mode: &str) {
    let value = match mode.trim().to_ascii_lowercase().as_str() {
        "on" | "true" | "reduce" | "reduced" | "1" => Some(true),
        "off" | "false" | "animate" | "0" => Some(false),
        _ => None,
    };
    reduced::set_override(value);
}

#[wasm_bindgen(js_name = motion_debug_anim_frames)]
pub fn motion_debug_anim_frames() -> u32 {
    raf::frames()
}

#[wasm_bindgen(js_name = motion_debug_loops_active)]
pub fn motion_debug_loops_active() -> u32 {
    raf::active_loops()
}

#[wasm_bindgen(js_name = motion_debug_last_error)]
pub fn motion_debug_last_error() -> String {
    dom::last_error()
}

#[derive(Copy, Clone)]
pub struct MotionPrefs {
    pub reduced: ReadSignal<bool>,
    pub fine_pointer: ReadSignal<bool>,
}

pub fn provide_motion_prefs() {
    reduced::install();
    let (reduced_sig, set_reduced) = signal(prefers_reduced_motion());
    let (fine_pointer, set_fine_pointer) = signal(false);
    watch_media("(prefers-reduced-motion: reduce)", set_reduced);
    watch_media("(hover: hover) and (pointer: fine)", set_fine_pointer);
    provide_context(MotionPrefs {
        reduced: reduced_sig,
        fine_pointer,
    });
}

fn watch_media(query: &str, setter: WriteSignal<bool>) {
    let Some(window) = web_sys::window() else {
        return;
    };
    let Ok(Some(list)) = window.match_media(query) else {
        return;
    };
    setter.set(list.matches());

    let on_change = Closure::<dyn FnMut(web_sys::Event)>::new(move |event: web_sys::Event| {
        let Some(target) = event.current_target() else {
            return;
        };
        let Ok(media) = target.dyn_into::<web_sys::MediaQueryList>() else {
            return;
        };
        setter.set(media.matches());
    });

    let target: &web_sys::EventTarget = list.unchecked_ref();
    let _ = target.add_event_listener_with_callback("change", on_change.as_ref().unchecked_ref());
    let keep = SendWrapper::new((list, on_change));
    on_cleanup(move || {
        let (list, on_change) = &*keep;
        let target: &web_sys::EventTarget = list.unchecked_ref();
        let _ = target.remove_event_listener_with_callback("change", on_change.as_ref().unchecked_ref());
    });
}

pub fn track_spotlight_xy(element: &web_sys::HtmlElement, client_x: f64, client_y: f64) {
    let rect = element.get_bounding_client_rect();
    if rect.width() <= 0.0 || rect.height() <= 0.0 {
        return;
    }
    let x = ((client_x - rect.left()) / rect.width()) * 100.0;
    let y = ((client_y - rect.top()) / rect.height()) * 100.0;
    let style = web_sys::HtmlElement::style(element);
    let _ = style.set_property("--spot-x", &format!("{x:.1}%"));
    let _ = style.set_property("--spot-y", &format!("{y:.1}%"));
}

pub fn bind_card_spotlight(event: web_sys::PointerEvent) {
    let Some(target) = event.current_target() else {
        return;
    };
    let Some(element) = target.dyn_ref::<web_sys::HtmlElement>() else {
        return;
    };
    track_spotlight_xy(element, event.client_x() as f64, event.client_y() as f64);
    let _ = bind_spotlight(element);
}

#[component]
pub fn AmbientBackdrop() -> impl IntoView {
    let node = NodeRef::<leptos::html::Div>::new();
    Effect::new(move |_| {
        if let Some(element) = node.get() {
            let _ = mount_ambient_backdrop(&element);
        }
    });
    view! { <div class="ambient-backdrop" aria-hidden="true" node_ref=node></div> }
}

#[component]
pub fn ScrollProgress() -> impl IntoView {
    let node = NodeRef::<leptos::html::Div>::new();
    Effect::new(move |_| {
        if let Some(element) = node.get() {
            let _ = mount_scroll_progress(&element);
        }
    });
    view! {
        <div class="scroll-progress" aria-hidden="true" node_ref=node></div>
    }
}

#[component]
pub fn Magnetic(children: Children) -> impl IntoView {
    let node = NodeRef::<leptos::html::Div>::new();
    Effect::new(move |_| {
        if let Some(element) = node.get() {
            let _ = bind_magnetic(&element, 0.25);
        }
    });
    view! {
        <div class="magnetic" node_ref=node>
            {children()}
        </div>
    }
}

#[component]
pub fn AsciiScramble(text: &'static str) -> impl IntoView {
    let node = NodeRef::<leptos::html::Span>::new();
    Effect::new(move |_| {
        if let Some(element) = node.get() {
            let _ = scramble_text(&element, text, 520.0);
        }
    });
    view! { <span node_ref=node>{text}</span> }
}

#[component]
pub fn Reveal(
    #[prop(optional)] class_name: Option<&'static str>,
    children: Children,
) -> impl IntoView {
    let class_name = class_name.unwrap_or("");
    let node = NodeRef::<leptos::html::Div>::new();
    Effect::new(move |_| {
        if let Some(element) = node.get() {
            let _ = bind_reveal(&element, 0.0, 24.0);
        }
    });
    view! {
        <div class=class_name node_ref=node>
            {children()}
        </div>
    }
}
