//! ASCII scramble. Characters lock left-to-right over `duration_ms`.
//! Reduced motion writes the final string and never starts the timer.

use std::cell::RefCell;

use wasm_bindgen::prelude::*;
use web_sys::Element;

use super::raf;
use super::reduced::{self, prefers_reduced_motion};

const GLYPHS: &[u8] = b"/#%*=+:-._<>[]{}";

struct Job {
    el: Element,
    text: String,
    frame: u32,
    total: u32,
    acc_ms: f64,
    last_ts: f64,
}

thread_local! {
    static JOBS: RefCell<Vec<Job>> = const { RefCell::new(Vec::new()) };
}

#[wasm_bindgen(js_name = scramble_text)]
pub fn scramble_text(el: &Element, text: &str, duration_ms: f64) -> Result<(), JsValue> {
    reduced::on_change("scramble", on_reduced);
    if prefers_reduced_motion() {
        el.set_text_content(Some(text));
        JOBS.with(|slot| slot.borrow_mut().retain(|job| !job.el.is_same_node(Some(el))));
        return Ok(());
    }
    let total = (duration_ms / 28.0).round().max(12.0) as u32;
    let job = Job {
        el: el.clone(),
        text: text.to_string(),
        frame: 0,
        total,
        acc_ms: 28.0,
        last_ts: 0.0,
    };
    el.set_text_content(Some(&render(text, 0, total)));
    JOBS.with(|slot| {
        let mut jobs = slot.borrow_mut();
        jobs.retain(|existing| !existing.el.is_same_node(Some(el)));
        jobs.push(job);
    });
    raf::subscribe("scramble", tick);
    Ok(())
}

fn on_reduced() {
    if !prefers_reduced_motion() {
        return;
    }
    JOBS.with(|slot| {
        let mut jobs = slot.borrow_mut();
        for job in jobs.drain(..) {
            job.el.set_text_content(Some(&job.text));
        }
    });
    raf::unsubscribe("scramble");
}

fn tick(ts: f64) {
    if prefers_reduced_motion() {
        on_reduced();
        return;
    }
    if dom_hidden() {
        return;
    }
    let mut empty = false;
    JOBS.with(|slot| {
        let mut jobs = slot.borrow_mut();
        let mut index = 0;
        while index < jobs.len() {
            let job = &mut jobs[index];
            if job.last_ts == 0.0 {
                job.last_ts = ts;
            }
            job.acc_ms += (ts - job.last_ts).max(0.0);
            job.last_ts = ts;
            if job.acc_ms < 28.0 {
                index += 1;
                continue;
            }
            let steps = (job.acc_ms / 28.0).floor() as u32;
            job.acc_ms -= f64::from(steps) * 28.0;
            job.frame = job.frame.saturating_add(steps.max(1));
            if job.frame >= job.total {
                let done = jobs.remove(index);
                done.el.set_text_content(Some(&done.text));
                continue;
            }
            let shown = render(&job.text, job.frame, job.total);
            job.el.set_text_content(Some(&shown));
            index += 1;
        }
        empty = jobs.is_empty();
    });
    if empty {
        raf::unsubscribe("scramble");
    }
}

fn render(text: &str, frame: u32, total: u32) -> String {
    let progress = f64::from(frame) / f64::from(total.max(1));
    let locked = (progress * text.chars().count() as f64).floor() as usize;
    let mut out = String::with_capacity(text.len());
    for (index, ch) in text.chars().enumerate() {
        if ch == ' ' || index < locked {
            out.push(ch);
        } else {
            let glyph = GLYPHS[(index * 7 + frame as usize * 3) % GLYPHS.len()];
            out.push(glyph as char);
        }
    }
    out
}

fn dom_hidden() -> bool {
    super::dom::page_hidden()
}
