//! `prefers-reduced-motion` with an explicit override for tests and toggles.

use std::cell::{Cell, RefCell};

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Event, EventTarget, MediaQueryList};

use super::dom::{window, QUERY_REDUCED};

const QUERY: &str = QUERY_REDUCED;

thread_local! {
    static OVERRIDE: Cell<Option<bool>> = const { Cell::new(None) };
    static MQL: RefCell<Option<MediaQueryList>> = const { RefCell::new(None) };
    static LISTENER: RefCell<Option<Closure<dyn FnMut(Event)>>> = const { RefCell::new(None) };
    static HOOKS: RefCell<Vec<(&'static str, fn())>> = const { RefCell::new(Vec::new()) };
    static INSTALLED: Cell<bool> = const { Cell::new(false) };
}

pub fn install() {
    if INSTALLED.get() {
        return;
    }
    let Some(win) = window() else {
        return;
    };
    let Ok(Some(mql)) = win.match_media(QUERY) else {
        return;
    };
    let closure = Closure::wrap(Box::new(move |_event: Event| {
        emit();
    }) as Box<dyn FnMut(Event)>);
    let target: &EventTarget = mql.unchecked_ref();
    if target
        .add_event_listener_with_callback("change", closure.as_ref().unchecked_ref())
        .is_err()
    {
        return;
    }
    MQL.with(|slot| *slot.borrow_mut() = Some(mql));
    LISTENER.with(|slot| *slot.borrow_mut() = Some(closure));
    INSTALLED.set(true);
}

pub fn prefers_reduced_motion() -> bool {
    install();
    if let Some(value) = OVERRIDE.with(|slot| slot.get()) {
        return value;
    }
    MQL.with(|slot| {
        slot.borrow()
            .as_ref()
            .map(|mql| mql.matches())
            .unwrap_or(false)
    })
}

pub fn set_override(value: Option<bool>) {
    install();
    OVERRIDE.with(|slot| slot.set(value));
    emit();
}

pub fn on_change(name: &'static str, cb: fn()) {
    install();
    HOOKS.with(|hooks| {
        let mut hooks = hooks.borrow_mut();
        if let Some(existing) = hooks.iter_mut().find(|hook| hook.0 == name) {
            existing.1 = cb;
        } else {
            hooks.push((name, cb));
        }
    });
}

pub fn off_change(name: &'static str) {
    HOOKS.with(|hooks| hooks.borrow_mut().retain(|hook| hook.0 != name));
}

fn emit() {
    let callbacks: Vec<fn()> = HOOKS.with(|hooks| hooks.borrow().iter().map(|hook| hook.1).collect());
    for cb in callbacks {
        cb();
    }
}
