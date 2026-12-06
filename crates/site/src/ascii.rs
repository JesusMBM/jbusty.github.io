//! ASCII lotus gate and full-page shader for the JBM portfolio.

mod atlas;
mod canvas;
mod lotus;
mod paint;
mod sample;
mod session;

pub use canvas::{mount_ascii_canvas, set_ascii_mode, set_ascii_paused, AsciiCanvasHandle};
pub use lotus::{mount_lotus_gate, replay_lotus_gate, LotusGateHandle};

use std::cell::RefCell;
use std::rc::Rc;

use leptos::prelude::*;
use send_wrapper::SendWrapper;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

#[component]
pub fn AsciiLotusGate(open: ReadSignal<bool>, set_open: WriteSignal<bool>) -> impl IntoView {
    let host = NodeRef::<leptos::html::Div>::new();
    let handle = SendWrapper::new(Rc::new(RefCell::new(None::<LotusGateHandle>)));
    let handle_effect = handle.clone();
    let handle_cleanup = handle.clone();

    Effect::new(move |_| {
        let Some(element) = host.get() else {
            return;
        };
        if handle_effect.borrow().is_none() {
            let set_open_cb = set_open;
            let on_enter = Closure::<dyn FnMut()>::new(move || set_open_cb.set(false));
            let func: js_sys::Function = on_enter.as_ref().clone().unchecked_into();
            on_enter.forget();
            if let Ok(mounted) = mount_lotus_gate(&element, Some(func), open.get_untracked()) {
                *handle_effect.borrow_mut() = Some(mounted);
            }
        }
        if let Some(mounted) = handle_effect.borrow().as_ref() {
            mounted.set_open(open.get());
        }
    });

    on_cleanup(move || {
        if let Some(mounted) = handle_cleanup.borrow_mut().take() {
            mounted.unmount();
        }
    });

    view! { <div class="lotus-gate-host" node_ref=host></div> }
}

#[component]
pub fn AsciiShaderCanvas(
    mode: ReadSignal<&'static str>,
    paused: ReadSignal<bool>,
    #[prop(default = false)] full_page: bool,
) -> impl IntoView {
    let host = NodeRef::<leptos::html::Div>::new();
    let handle = SendWrapper::new(Rc::new(RefCell::new(None::<AsciiCanvasHandle>)));
    let handle_effect = handle.clone();
    let handle_cleanup = handle.clone();
    let class_name = if full_page {
        "ascii-stage-bg ascii-fullpage-bg"
    } else {
        "ascii-stage-bg"
    };

    Effect::new(move |_| {
        let Some(element) = host.get() else {
            return;
        };
        if handle_effect.borrow().is_none() {
            if let Ok(mounted) = mount_ascii_canvas(&element, full_page) {
                *handle_effect.borrow_mut() = Some(mounted);
            }
        }
        set_ascii_mode(mode.get());
        set_ascii_paused(paused.get());
    });

    on_cleanup(move || {
        if let Some(mounted) = handle_cleanup.borrow_mut().take() {
            mounted.unmount();
        }
    });

    view! {
        <div class=class_name aria-hidden="true" node_ref=host></div>
    }
}
