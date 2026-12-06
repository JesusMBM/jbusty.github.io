//! Reveal-on-view and stagger groups.
//! Intersection starts at 20% visible, once. Reduced motion leaves elements
//! in their natural visible state and does not observe.

use std::cell::RefCell;

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Element, IntersectionObserver, IntersectionObserverInit};

use super::dom;
use super::reduced::{self, prefers_reduced_motion};

const EASE: &str = "cubic-bezier(0.16, 1, 0.3, 1)";

struct Watch {
    el: Element,
    plan: Plan,
}

enum Plan {
    One { delay: f64, dur: f64 },
    Kids { kids: Vec<(Element, f64)> },
}

thread_local! {
    static WATCHES: RefCell<Vec<Watch>> = const { RefCell::new(Vec::new()) };
    static OBSERVER: RefCell<Option<IntersectionObserver>> = const { RefCell::new(None) };
    static OBSERVER_CB: RefCell<Option<Closure<dyn FnMut(JsValue, JsValue)>>> =
        const { RefCell::new(None) };
}

#[wasm_bindgen(js_name = bind_reveal)]
pub fn bind_reveal(el: &Element, delay_secs: f64, y_px: f64) -> Result<(), JsValue> {
    reduced::on_change("reveal", on_reduced);
    if prefers_reduced_motion() {
        show_final(el);
        return Ok(());
    }
    hide(el, y_px);
    remember(Watch {
        el: el.clone(),
        plan: Plan::One {
            delay: delay_secs.max(0.0),
            dur: 0.72,
        },
    });
    observe(el)
}

/// Direct children rise in sequence. `stagger_secs` matches the React default of `0.08`.
#[wasm_bindgen(js_name = bind_stagger_group)]
pub fn bind_stagger_group(el: &Element, stagger_secs: f64) -> Result<(), JsValue> {
    reduced::on_change("reveal", on_reduced);
    let kids = el.children();
    let mut items = Vec::new();
    let stagger = stagger_secs.max(0.0);
    for index in 0..kids.length() {
        let Some(child) = kids.item(index) else {
            continue;
        };
        if prefers_reduced_motion() {
            show_final(&child);
        } else {
            hide(&child, 20.0);
            items.push((child, index as f64 * stagger));
        }
    }
    if prefers_reduced_motion() || items.is_empty() {
        return Ok(());
    }
    remember(Watch {
        el: el.clone(),
        plan: Plan::Kids { kids: items },
    });
    observe(el)
}

fn on_reduced() {
    if !prefers_reduced_motion() {
        return;
    }
    let watches = WATCHES.with(|slot| std::mem::take(&mut *slot.borrow_mut()));
    for watch in watches {
        let _ = unobserve(&watch.el);
        match watch.plan {
            Plan::One { .. } => show_final(&watch.el),
            Plan::Kids { kids } => {
                for (kid, _) in kids {
                    show_final(&kid);
                }
            }
        }
    }
}

fn remember(watch: Watch) {
    WATCHES.with(|slot| {
        let mut watches = slot.borrow_mut();
        watches.retain(|existing| !existing.el.is_same_node(Some(&watch.el)));
        watches.push(watch);
    });
}

fn observe(el: &Element) -> Result<(), JsValue> {
    ensure_observer()?;
    OBSERVER.with(|slot| {
        if let Some(observer) = slot.borrow().as_ref() {
            observer.observe(el);
        }
    });
    Ok(())
}

fn ensure_observer() -> Result<(), JsValue> {
    if OBSERVER.with(|slot| slot.borrow().is_some()) {
        return Ok(());
    }
    let cb = Closure::wrap(Box::new(|entries: JsValue, _observer: JsValue| {
        let Ok(entries) = entries.dyn_into::<js_sys::Array>() else {
            return;
        };
        for entry in entries.iter() {
            let intersecting = js_sys::Reflect::get(&entry, &JsValue::from_str("isIntersecting"))
                .map(|value| value.is_truthy())
                .unwrap_or(false);
            if !intersecting {
                continue;
            }
            let Ok(target) = js_sys::Reflect::get(&entry, &JsValue::from_str("target")) else {
                continue;
            };
            let Ok(el) = target.dyn_into::<Element>() else {
                continue;
            };
            fire(&el);
        }
    }) as Box<dyn FnMut(JsValue, JsValue)>);
    let init = IntersectionObserverInit::new();
    init.set_threshold(&JsValue::from_f64(0.2));
    let observer = IntersectionObserver::new_with_options(cb.as_ref().unchecked_ref(), &init)?;
    OBSERVER.with(|slot| *slot.borrow_mut() = Some(observer));
    OBSERVER_CB.with(|slot| *slot.borrow_mut() = Some(cb));
    Ok(())
}

fn fire(el: &Element) {
    let watch = WATCHES.with(|slot| {
        let mut watches = slot.borrow_mut();
        let index = watches.iter().position(|watch| watch.el.is_same_node(Some(el)))?;
        Some(watches.remove(index))
    });
    let Some(watch) = watch else {
        return;
    };
    let _ = unobserve(&watch.el);
    if prefers_reduced_motion() {
        on_reduced();
        return;
    }
    match watch.plan {
        Plan::One { delay, dur } => play(&watch.el, delay, dur),
        Plan::Kids { kids } => {
            for (kid, delay) in kids {
                play(&kid, delay, 0.65);
            }
        }
    }
}

fn unobserve(el: &Element) -> Result<(), JsValue> {
    OBSERVER.with(|slot| {
        if let Some(observer) = slot.borrow().as_ref() {
            observer.unobserve(el);
        }
    });
    Ok(())
}

fn hide(el: &Element, y: f64) {
    let style = dom::css(el);
    let _ = style.set_property("opacity", "0");
    let _ = style.set_property("transform", &format!("translate3d(0,{y:.2}px,0)"));
    let _ = style.set_property("transition", "none");
}

fn play(el: &Element, delay: f64, dur: f64) {
    let style = dom::css(el);
    let transition = format!(
        "opacity {dur:.3}s {EASE} {delay:.3}s, transform {dur:.3}s {EASE} {delay:.3}s"
    );
    let _ = style.set_property("transition", &transition);
    let _ = style.set_property("opacity", "1");
    let _ = style.set_property("transform", "translate3d(0,0,0)");
}

fn show_final(el: &Element) {
    let style = dom::css(el);
    let _ = style.set_property("transition", "none");
    let _ = style.set_property("opacity", "1");
    let _ = style.set_property("transform", "none");
}
