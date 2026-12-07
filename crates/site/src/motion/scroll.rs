//! Page scroll progress. A stiffness-280 spring drives `scaleX` on the bar.
//! Reduced motion snaps to the scroll position and does not schedule frames.

use std::cell::RefCell;

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Element, EventTarget};

use super::dom::{self, Listen};
use super::raf;
use super::reduced::{self, prefers_reduced_motion};
use super::spring::Spring;

struct Bar {
    el: Element,
    spring: Spring,
    last_ts: f64,
    _listens: Vec<Listen>,
}

thread_local! {
    static BAR: RefCell<Option<Bar>> = const { RefCell::new(None) };
}

#[wasm_bindgen(js_name = mount_scroll_progress)]
pub fn mount_scroll_progress(el: &Element) -> Result<(), JsValue> {
    reduced::on_change("scroll", on_reduced);
    super::ambient::add_class(el, "scroll-progress");
    el.set_attribute("aria-hidden", "true")?;
    let style = dom::css(el);
    let _ = style.set_property("transform-origin", "0% 50%");
    let progress = page_progress();
    let _ = style.set_property("transform", &format!("scaleX({progress:.5})"));

    let mut listens = Vec::new();
    if let Some(win) = dom::window() {
        let target: &EventTarget = win.unchecked_ref();
        listens.push(Listen::add(target, "scroll", true, |_| on_scroll())?);
        listens.push(Listen::add(target, "resize", true, |_| on_scroll())?);
    }

    BAR.with(|slot| {
        *slot.borrow_mut() = Some(Bar {
            el: el.clone(),
            spring: Spring::new(progress),
            last_ts: 0.0,
            _listens: listens,
        });
    });
    if prefers_reduced_motion() {
        raf::unsubscribe("scroll");
    }
    Ok(())
}

fn on_reduced() {
    if prefers_reduced_motion() {
        raf::unsubscribe("scroll");
        let progress = page_progress();
        BAR.with(|slot| {
            if let Some(bar) = slot.borrow_mut().as_mut() {
                bar.spring.snap(progress);
                paint(&bar.el, progress);
            }
        });
    }
}

fn on_scroll() {
    let progress = page_progress();
    if prefers_reduced_motion() {
        BAR.with(|slot| {
            if let Some(bar) = slot.borrow_mut().as_mut() {
                bar.spring.snap(progress);
                paint(&bar.el, progress);
            }
        });
        raf::unsubscribe("scroll");
        return;
    }
    let mut needs = false;
    BAR.with(|slot| {
        if let Some(bar) = slot.borrow_mut().as_mut() {
            bar.spring.target = progress;
            needs = !bar.spring.settled();
        }
    });
    if needs {
        raf::subscribe("scroll", tick);
    }
}

fn tick(ts: f64) {
    if prefers_reduced_motion() {
        on_reduced();
        return;
    }
    let mut settled = true;
    BAR.with(|slot| {
        let mut guard = slot.borrow_mut();
        let Some(bar) = guard.as_mut() else {
            settled = true;
            return;
        };
        let dt = if bar.last_ts == 0.0 {
            0.016
        } else {
            ((ts - bar.last_ts) / 1000.0).clamp(0.0, 0.064)
        };
        bar.last_ts = ts;
        bar.spring.step(dt);
        paint(&bar.el, bar.spring.value);
        settled = bar.spring.settled();
        if settled {
            bar.last_ts = 0.0;
        }
    });
    if settled {
        raf::unsubscribe("scroll");
    }
}

fn paint(el: &Element, value: f64) {
    let _ = dom::css(el).set_property("transform", &format!("scaleX({:.5})", value.clamp(0.0, 1.0)));
}

fn page_progress() -> f64 {
    let Some(win) = dom::window() else {
        return 0.0;
    };
    let Ok(doc) = dom::document() else {
        return 0.0;
    };
    let Some(root) = doc.document_element() else {
        return 0.0;
    };
    let view = win
        .inner_height()
        .ok()
        .and_then(|value| value.as_f64())
        .unwrap_or(0.0);
    let max = root.scroll_height() as f64 - view;
    if max <= 1.0 {
        return 0.0;
    }
    let y = win.scroll_y().unwrap_or(0.0);
    (y / max).clamp(0.0, 1.0)
}
