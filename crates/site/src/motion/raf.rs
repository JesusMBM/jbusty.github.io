//! One shared animation frame for every motion subscriber.
//! Subsystems unsubscribe themselves under reduced motion so the callback stops.

use std::cell::{Cell, RefCell};

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;

use super::dom::window;

struct Driver {
    closure: Closure<dyn FnMut(f64)>,
    id: i32,
    slots: Vec<(&'static str, fn(f64))>,
    scheduled: bool,
}

thread_local! {
    static DRIVER: RefCell<Option<Driver>> = const { RefCell::new(None) };
    static FRAMES: Cell<u32> = const { Cell::new(0) };
}

pub fn bump_frames() {
    FRAMES.with(|frames| frames.set(frames.get().saturating_add(1)));
}

pub fn frames() -> u32 {
    FRAMES.with(|frames| frames.get())
}

pub fn active_loops() -> u32 {
    DRIVER.with(|driver| {
        driver
            .borrow()
            .as_ref()
            .map(|d| d.slots.len() as u32)
            .unwrap_or(0)
    })
}

pub fn subscribe(name: &'static str, cb: fn(f64)) {
    DRIVER.with(|slot| {
        if slot.borrow().is_none() {
            *slot.borrow_mut() = Some(make_driver());
        }
        let mut guard = slot.borrow_mut();
        let Some(driver) = guard.as_mut() else {
            return;
        };
        if let Some(existing) = driver.slots.iter_mut().find(|s| s.0 == name) {
            existing.1 = cb;
        } else {
            driver.slots.push((name, cb));
        }
        if !driver.scheduled {
            driver.id = request(&driver.closure);
            driver.scheduled = driver.id != 0;
        }
    });
}

pub fn unsubscribe(name: &'static str) {
    DRIVER.with(|slot| {
        let mut guard = slot.borrow_mut();
        let Some(driver) = guard.as_mut() else {
            return;
        };
        driver.slots.retain(|s| s.0 != name);
        if driver.slots.is_empty() && driver.scheduled {
            cancel(driver.id);
            driver.id = 0;
            driver.scheduled = false;
        }
    });
}

fn request(cb: &Closure<dyn FnMut(f64)>) -> i32 {
    window()
        .and_then(|win| win.request_animation_frame(cb.as_ref().unchecked_ref()).ok())
        .unwrap_or(0)
}

fn cancel(id: i32) {
    if id == 0 {
        return;
    }
    if let Some(win) = window() {
        let _ = win.cancel_animation_frame(id);
    }
}

fn make_driver() -> Driver {
    let closure = Closure::wrap(Box::new(move |ts: f64| {
        let callbacks: Vec<fn(f64)> = DRIVER.with(|slot| {
            slot.borrow()
                .as_ref()
                .map(|driver| driver.slots.iter().map(|s| s.1).collect())
                .unwrap_or_default()
        });
        for cb in callbacks {
            cb(ts);
        }
        DRIVER.with(|slot| {
            let mut guard = slot.borrow_mut();
            let Some(driver) = guard.as_mut() else {
                return;
            };
            if driver.slots.is_empty() {
                driver.scheduled = false;
                driver.id = 0;
                return;
            }
            driver.id = request(&driver.closure);
            driver.scheduled = driver.id != 0;
        });
    }) as Box<dyn FnMut(f64)>);

    Driver {
        closure,
        id: 0,
        slots: Vec::new(),
        scheduled: false,
    }
}
