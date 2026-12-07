//! Magnetic pull for fine pointers. Coarse pointers and reduced motion leave
//! the element where it is.

use std::cell::RefCell;

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Element, Event, EventTarget, HtmlElement, PointerEvent};

use super::dom::{self, Listen};
use super::raf;
use super::reduced::{self, prefers_reduced_motion};
use super::spring::Spring;

struct Magnet {
    el: HtmlElement,
    strength: f64,
    x: Spring,
    y: Spring,
    last_ts: f64,
    _listens: Vec<Listen>,
}

thread_local! {
    static MAGNETS: RefCell<Vec<Magnet>> = const { RefCell::new(Vec::new()) };
}

/// `strength` is the fraction of the pointer offset applied as translation.
/// The React primitive defaults to `0.25`.
#[wasm_bindgen(js_name = bind_magnetic)]
pub fn bind_magnetic(el: &Element, strength: f64) -> Result<(), JsValue> {
    reduced::on_change("magnetic", on_reduced);
    if !dom::fine_pointer() || prefers_reduced_motion() {
        return Ok(());
    }
    let html: HtmlElement = el.clone().dyn_into()?;
    let strength = if strength.is_finite() { strength } else { 0.25 };
    let target: &EventTarget = html.unchecked_ref();
    let move_el = html.clone();
    let leave_el = html.clone();
    let listens = vec![
        Listen::add(target, "pointermove", true, move |event| {
            on_move(&move_el, event);
        })?,
        Listen::add(target, "pointerleave", true, move |_event| {
            on_leave(&leave_el);
        })?,
    ];
    MAGNETS.with(|slot| {
        let mut magnets = slot.borrow_mut();
        magnets.retain(|magnet| !magnet.el.is_same_node(Some(el)));
        magnets.push(Magnet {
            el: html,
            strength,
            x: Spring::new(0.0),
            y: Spring::new(0.0),
            last_ts: 0.0,
            _listens: listens,
        });
    });
    Ok(())
}

fn on_reduced() {
    if !prefers_reduced_motion() {
        return;
    }
    MAGNETS.with(|slot| {
        for magnet in slot.borrow_mut().iter_mut() {
            magnet.x.snap(0.0);
            magnet.y.snap(0.0);
            let _ = magnet.el.style().remove_property("transform");
        }
    });
    raf::unsubscribe("magnetic");
}

fn on_move(el: &HtmlElement, event: Event) {
    if prefers_reduced_motion() || !dom::fine_pointer() {
        return;
    }
    let Ok(pointer) = event.dyn_into::<PointerEvent>() else {
        return;
    };
    let rect = el.get_bounding_client_rect();
    let ox = pointer.client_x() as f64 - (rect.left() + rect.width() * 0.5);
    let oy = pointer.client_y() as f64 - (rect.top() + rect.height() * 0.5);
    let mut kick = false;
    MAGNETS.with(|slot| {
        if let Some(magnet) = slot
            .borrow_mut()
            .iter_mut()
            .find(|magnet| magnet.el.is_same_node(Some(el.as_ref())))
        {
            magnet.x.target = ox * magnet.strength;
            magnet.y.target = oy * magnet.strength;
            kick = true;
        }
    });
    if kick {
        raf::subscribe("magnetic", tick);
    }
}

fn on_leave(el: &HtmlElement) {
    MAGNETS.with(|slot| {
        if let Some(magnet) = slot
            .borrow_mut()
            .iter_mut()
            .find(|magnet| magnet.el.is_same_node(Some(el.as_ref())))
        {
            magnet.x.target = 0.0;
            magnet.y.target = 0.0;
        }
    });
    if !prefers_reduced_motion() {
        raf::subscribe("magnetic", tick);
    }
}

fn tick(ts: f64) {
    if prefers_reduced_motion() {
        on_reduced();
        return;
    }
    let mut all_settled = true;
    MAGNETS.with(|slot| {
        for magnet in slot.borrow_mut().iter_mut() {
            let dt = if magnet.last_ts == 0.0 {
                0.016
            } else {
                ((ts - magnet.last_ts) / 1000.0).clamp(0.0, 0.064)
            };
            magnet.last_ts = ts;
            magnet.x.step(dt);
            magnet.y.step(dt);
            let _ = magnet.el.style().set_property(
                "transform",
                &format!(
                    "translate3d({:.2}px,{:.2}px,0)",
                    magnet.x.value, magnet.y.value
                ),
            );
            if magnet.x.settled() && magnet.y.settled() {
                magnet.last_ts = 0.0;
            } else {
                all_settled = false;
            }
        }
    });
    if all_settled {
        raf::unsubscribe("magnetic");
    }
}
