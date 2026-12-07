//! Full-screen ASCII lotus gate: stem, leaves, bloom, enter, and replay.
//! Desktop fine pointers ease the flower toward the cursor. Reduced motion
//! paints one still frame and skips the warp.

use std::cell::{Cell, RefCell};

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{
    CanvasRenderingContext2d, Element, Event, EventInit, EventTarget, HtmlButtonElement,
    HtmlCanvasElement, KeyboardEvent, PointerEvent, ResizeObserver,
};

use crate::motion::dom::{self, Listen};
use crate::motion::ease;
use crate::motion::raf;
use crate::motion::reduced::{self, prefers_reduced_motion};
use crate::motion::scramble_text;

use super::atlas::{self, GlyphAtlas};
use super::paint;
use super::sample::RAMP_LEN;
use super::session;

const NAME: &str = "Jesus Bustillos-Molina";

struct Glyph {
    x: f32,
    y: f32,
    base: u8,
    phase: f32,
    color: [u8; 4],
}

struct Pointer {
    nx: f64,
    ny: f64,
    tnx: f64,
    tny: f64,
    px: f64,
    py: f64,
    tpx: f64,
    tpy: f64,
    active: bool,
}

struct Gate {
    gen: u32,
    host: Element,
    root: Element,
    canvas: HtmlCanvasElement,
    ctx: CanvasRenderingContext2d,
    flower: HtmlCanvasElement,
    flower_ctx: CanvasRenderingContext2d,
    soft: HtmlCanvasElement,
    soft_ctx: CanvasRenderingContext2d,
    plate: HtmlCanvasElement,
    plate_ctx: CanvasRenderingContext2d,
    atlas: Option<GlyphAtlas>,
    atlas_key: (u32, u32),
    cells: Vec<Glyph>,
    pixels: Vec<u8>,
    width: u32,
    height: u32,
    mobile: bool,
    cell_w: u32,
    cell_h: u32,
    fine: bool,
    time: f64,
    last_ts: f64,
    open: bool,
    exiting: bool,
    warp_start: f64,
    on_enter: Option<js_sys::Function>,
    pointer: Pointer,
    listens: Vec<Listen>,
    pointer_listens: Vec<Listen>,
    observer: Option<ResizeObserver>,
    observer_cb: Option<Closure<dyn FnMut(JsValue, JsValue)>>,
    label: Element,
    button: HtmlButtonElement,
    shock: Element,
    center: Element,
    name_el: Element,
    overflow_prev: String,
    locked: bool,
}

thread_local! {
    static GATE: RefCell<Option<Gate>> = const { RefCell::new(None) };
    static GEN: Cell<u32> = const { Cell::new(0) };
    static EXIT_ID: Cell<i32> = const { Cell::new(0) };
    static EXIT_CB: RefCell<Option<Closure<dyn FnMut()>>> = const { RefCell::new(None) };
    static DIRTY: Cell<bool> = const { Cell::new(false) };
}

#[wasm_bindgen]
pub struct LotusGateHandle {
    gen: u32,
}

#[wasm_bindgen]
impl LotusGateHandle {
    /// Show or hide the gate. `true` replays the intro.
    #[wasm_bindgen(js_name = set_open)]
    pub fn set_open(&self, open: bool) {
        set_open_gen(self.gen, open);
    }

    #[wasm_bindgen(js_name = is_open)]
    pub fn is_open(&self) -> bool {
        with_gate(|gate| gate.gen == self.gen && gate.open).unwrap_or(false)
    }

    #[wasm_bindgen(js_name = unmount)]
    pub fn unmount(&self) {
        if GEN.get() == self.gen {
            unmount_current();
        }
    }
}

/// Mount the gate inside `container`.
///
/// `on_enter` runs when the exit animation finishes. The same moment dispatches
/// a bubbling `lotus-enter` event on `container` and on `window`.
/// Dropping the handle does not unmount; call `unmount` from a Leptos cleanup.
#[wasm_bindgen(js_name = mount_lotus_gate)]
pub fn mount_lotus_gate(
    container: &Element,
    on_enter: Option<js_sys::Function>,
    open: bool,
) -> Result<LotusGateHandle, JsValue> {
    console_error_panic_hook::set_once();
    reduced::install();
    unmount_current();
    let mut gate = build(container, on_enter)?;
    let gen = GEN.with(|slot| {
        let next = slot.get().wrapping_add(1).max(1);
        slot.set(next);
        next
    });
    gate.gen = gen;
    GATE.with(|slot| *slot.borrow_mut() = Some(gate));
    attach_core_listeners()?;
    reduced::on_change("lotus", on_reduced);
    dom::when_fonts_ready(fonts_ready);
    if open {
        set_open_gen(gen, true);
    } else {
        with_gate(hide_gate);
        session::set_gate_open(false);
        sync_motion();
    }
    Ok(LotusGateHandle { gen })
}

/// Replay the mounted gate. No-op when nothing is mounted.
#[wasm_bindgen(js_name = replay_lotus_gate)]
pub fn replay_lotus_gate() {
    let gen = with_gate(|gate| gate.gen);
    if let Some(gen) = gen {
        set_open_gen(gen, true);
    }
}

fn on_reduced() {
    sync_motion();
    sync_pointer_listeners();
}

fn fonts_ready() {
    with_gate(|gate| gate.atlas_key = (0, 0));
    resize_and_draw();
}

fn set_open_gen(gen: u32, open: bool) {
    let matches = with_gate(|gate| gate.gen == gen).unwrap_or(false);
    if !matches {
        return;
    }
    if open {
        cancel_timeout();
        with_gate(|gate| {
            gate.exiting = false;
            show_gate(gate);
        });
        session::set_gate_open(true);
        super::canvas::sync(false);
        resize_and_draw();
        with_gate(|gate| {
            let _ = scramble_text(&gate.name_el, NAME, 520.0);
        });
        sync_motion();
        sync_pointer_listeners();
        return;
    }
    let leave_to_exit = with_gate(|gate| gate.exiting || !gate.open).unwrap_or(true);
    if leave_to_exit {
        return;
    }
    cancel_timeout();
    session::set_gate_open(false);
    with_gate(hide_gate);
    sync_motion();
    super::canvas::sync(true);
}

fn unmount_current() {
    cancel_timeout();
    raf::unsubscribe("lotus");
    reduced::off_change("lotus");
    GEN.with(|slot| slot.set(slot.get().wrapping_add(1)));
    session::set_gate_open(false);
    GATE.with(|slot| {
        slot.borrow_mut().take();
    });
    super::canvas::sync(true);
}

fn build(container: &Element, on_enter: Option<js_sys::Function>) -> Result<Gate, JsValue> {
    let doc_root = dom::elem("div", "lotus-gate")?;
    doc_root.set_attribute("role", "dialog")?;
    doc_root.set_attribute("aria-modal", "true")?;
    doc_root.set_attribute("aria-label", "Portfolio welcome screen")?;

    let canvas_el = dom::elem("canvas", "lotus-canvas")?;
    canvas_el.set_attribute("aria-hidden", "true")?;
    let vignette = dom::elem("div", "lotus-vignette")?;
    vignette.set_attribute("aria-hidden", "true")?;
    let shock = dom::elem("div", "lotus-shock-ring")?;
    shock.set_attribute("aria-hidden", "true")?;

    let top = dom::elem("div", "lotus-chrome lotus-chrome-top")?;
    let meta_l = dom::elem("span", "lotus-meta")?;
    meta_l.set_text_content(Some("┌─ JBM // PORTFOLIO_2026"));
    let meta_r = dom::elem("span", "lotus-meta lotus-meta-right")?;
    meta_r.set_text_content(Some("AI SYSTEMS · CYBERSECURITY ─┐"));
    top.append_child(&meta_l)?;
    top.append_child(&meta_r)?;

    let center = dom::elem("div", "lotus-center")?;
    let tagline = dom::elem("p", "lotus-tagline")?;
    let name_el = dom::elem("span", "")?;
    name_el.set_text_content(Some(NAME));
    tagline.append_child(&name_el)?;
    let button_el = dom::elem("button", "lotus-enter-btn")?;
    button_el.set_attribute("type", "button")?;
    let label = dom::elem("span", "lotus-enter-label")?;
    label.set_text_content(Some("Enter portfolio"));
    let arrow = dom::elem("span", "lotus-enter-arrow")?;
    arrow.set_attribute("aria-hidden", "true")?;
    arrow.set_text_content(Some("→"));
    button_el.append_child(&label)?;
    button_el.append_child(&arrow)?;
    let hint = dom::elem("p", "lotus-hint")?;
    hint.set_text_content(Some("Tap or click the flower to enter"));
    center.append_child(&tagline)?;
    center.append_child(&button_el)?;
    center.append_child(&hint)?;

    let bottom = dom::elem("div", "lotus-chrome lotus-chrome-bottom")?;
    let bloom = dom::elem("span", "lotus-meta")?;
    bloom.set_text_content(Some("└─ ASCII_BLOOM"));
    let skip = dom::elem("button", "lotus-skip")?;
    skip.set_attribute("type", "button")?;
    skip.set_text_content(Some("Skip intro ─┘"));
    bottom.append_child(&bloom)?;
    bottom.append_child(&skip)?;

    doc_root.append_child(&canvas_el)?;
    doc_root.append_child(&vignette)?;
    doc_root.append_child(&shock)?;
    doc_root.append_child(&top)?;
    doc_root.append_child(&center)?;
    doc_root.append_child(&bottom)?;
    container.append_child(&doc_root)?;

    let canvas: HtmlCanvasElement = canvas_el.dyn_into()?;
    let flower: HtmlCanvasElement = dom::document()?.create_element("canvas")?.dyn_into()?;
    let soft: HtmlCanvasElement = dom::document()?.create_element("canvas")?.dyn_into()?;
    let plate: HtmlCanvasElement = dom::document()?.create_element("canvas")?.dyn_into()?;
    let ctx = dom::ctx2d(&canvas, false)?;
    let flower_ctx = dom::ctx2d(&flower, true)?;
    let soft_ctx = dom::ctx2d(&soft, false)?;
    let plate_ctx = dom::ctx2d(&plate, false)?;
    let button: HtmlButtonElement = button_el.dyn_into()?;

    let cb = Closure::wrap(Box::new(|_entries: JsValue, _obs: JsValue| {
        resize_and_draw();
    }) as Box<dyn FnMut(JsValue, JsValue)>);
    let observer = ResizeObserver::new(cb.as_ref().unchecked_ref())?;
    observer.observe(canvas.unchecked_ref());

    Ok(Gate {
        gen: 0,
        host: container.clone(),
        root: doc_root,
        canvas,
        ctx,
        flower,
        flower_ctx,
        soft,
        soft_ctx,
        plate,
        plate_ctx,
        atlas: None,
        atlas_key: (0, 0),
        cells: Vec::new(),
        pixels: Vec::new(),
        width: 0,
        height: 0,
        mobile: false,
        cell_w: 14,
        cell_h: 18,
        fine: dom::fine_pointer(),
        time: 0.0,
        last_ts: 0.0,
        open: false,
        exiting: false,
        warp_start: 0.0,
        on_enter,
        pointer: Pointer {
            nx: 0.0,
            ny: 0.0,
            tnx: 0.0,
            tny: 0.0,
            px: 0.0,
            py: 0.0,
            tpx: 0.0,
            tpy: 0.0,
            active: false,
        },
        listens: Vec::new(),
        pointer_listens: Vec::new(),
        observer: Some(observer),
        observer_cb: Some(cb),
        label,
        button,
        shock,
        center,
        name_el,
        overflow_prev: String::new(),
        locked: false,
    })
}

fn attach_core_listeners() -> Result<(), JsValue> {
    let parts = canvas_button_skip().ok_or_else(|| JsValue::from_str("lotus controls missing"))?;
    let mut listens = Vec::new();
    let canvas_target: &EventTarget = parts.0.unchecked_ref();
    listens.push(Listen::add(canvas_target, "click", false, |_| trigger_enter())?);
    let button_target: &EventTarget = parts.1.unchecked_ref();
    listens.push(Listen::add(button_target, "click", false, |_| trigger_enter())?);
    let skip_target: &EventTarget = parts.2.unchecked_ref();
    listens.push(Listen::add(skip_target, "click", false, |_| trigger_enter())?);
    if let Some(win) = dom::window() {
        let target: &EventTarget = win.unchecked_ref();
        listens.push(Listen::add(target, "keydown", false, on_key)?);
    }
    with_gate(|gate| gate.listens.extend(listens));
    Ok(())
}

fn canvas_button_skip() -> Option<(HtmlCanvasElement, HtmlButtonElement, Element)> {
    GATE.with(|slot| {
        let guard = slot.borrow();
        let gate = guard.as_ref()?;
        let skip = gate.root.query_selector(".lotus-skip").ok().flatten()?;
        Some((gate.canvas.clone(), gate.button.clone(), skip))
    })
}

fn sync_pointer_listeners() {
    let want = with_gate(|gate| gate.open && gate.fine && !gate.mobile && !prefers_reduced_motion())
        .unwrap_or(false);
    let have = with_gate(|gate| !gate.pointer_listens.is_empty()).unwrap_or(false);
    if want == have {
        return;
    }
    if !want {
        with_gate(|gate| gate.pointer_listens.clear());
        return;
    }
    let Some(win) = dom::window() else {
        return;
    };
    let target: &EventTarget = win.unchecked_ref();
    let Ok(move_listen) = Listen::add(target, "pointermove", true, on_pointer_move) else {
        return;
    };
    let doc_target = dom::document().ok().map(|doc| doc);
    let mut listens = vec![move_listen];
    if let Some(doc) = doc_target {
        if let Ok(leave) = Listen::add(doc.unchecked_ref(), "pointerleave", true, |_| {
            with_gate(|gate| {
                gate.pointer.tnx = 0.0;
                gate.pointer.tny = 0.0;
                gate.pointer.active = false;
            });
        }) {
            listens.push(leave);
        }
    }
    with_gate(|gate| gate.pointer_listens.extend(listens));
}

fn on_pointer_move(event: Event) {
    let Ok(pointer) = event.dyn_into::<PointerEvent>() else {
        return;
    };
    let (vw, vh) = dom::viewport();
    with_gate(|gate| {
        gate.pointer.tnx = (pointer.client_x() as f64 / vw - 0.5) * 2.0;
        gate.pointer.tny = (pointer.client_y() as f64 / vh - 0.5) * 2.0;
        gate.pointer.tpx = pointer.client_x() as f64;
        gate.pointer.tpy = pointer.client_y() as f64;
        gate.pointer.active = true;
    });
}

fn on_key(event: Event) {
    let open = with_gate(|gate| gate.open).unwrap_or(false);
    if !open {
        return;
    }
    let Ok(key) = event.dyn_into::<KeyboardEvent>() else {
        return;
    };
    let name = key.key();
    if name == "Enter" || name == " " {
        key.prevent_default();
        trigger_enter();
    }
}

fn trigger_enter() {
    let plan = with_gate(|gate| {
        if gate.exiting || !gate.open {
            return None;
        }
        gate.exiting = true;
        gate.warp_start = dom::now_ms();
        gate.root.set_class_name("lotus-gate is-exiting");
        gate.shock.set_class_name("lotus-shock-ring active");
        gate.button.set_disabled(true);
        gate.label.set_text_content(Some("Entering…"));
        let reduced = prefers_reduced_motion();
        let dur = if reduced { 0.22 } else { 0.58 };
        let scale = if reduced { "scale(1)" } else { "scale(1.08)" };
        let ease = "cubic-bezier(0.16, 1, 0.3, 1)";
        let style = dom::css(&gate.root);
        let _ = style.set_property(
            "transition",
            &format!("opacity {dur}s {ease}, transform {dur}s {ease}"),
        );
        let _ = style.set_property("opacity", "0");
        let _ = style.set_property("transform", scale);
        if !reduced {
            let center = dom::css(&gate.center);
            let _ = center.set_property(
                "transition",
                &format!("opacity 0.38s {ease}, transform 0.38s {ease}"),
            );
            let _ = center.set_property("opacity", "0");
            let _ = center.set_property("transform", "translate3d(0,-18px,0) scale(0.96)");
        }
        Some((if reduced { 220 } else { 720 }, gate.gen))
    });
    let Some((ms, gen)) = plan.flatten() else {
        return;
    };
    arm_timeout(ms, gen);
}

fn arm_timeout(ms: i32, gen: u32) {
    cancel_timeout();
    let cb = Closure::wrap(Box::new(move || finish_enter(gen)) as Box<dyn FnMut()>);
    let id = dom::window()
        .and_then(|win| {
            win.set_timeout_with_callback_and_timeout_and_arguments_0(cb.as_ref().unchecked_ref(), ms)
                .ok()
        })
        .unwrap_or(0);
    EXIT_ID.set(id);
    EXIT_CB.with(|slot| *slot.borrow_mut() = Some(cb));
}

fn cancel_timeout() {
    let id = EXIT_ID.replace(0);
    if id != 0 {
        if let Some(win) = dom::window() {
            win.clear_timeout_with_handle(id);
        }
    }
}

fn finish_enter(gen: u32) {
    if GEN.get() != gen {
        return;
    }
    let payload = with_gate(|gate| {
        if gate.gen != gen {
            return None;
        }
        gate.exiting = false;
        gate.open = false;
        hide_gate(gate);
        Some((gate.on_enter.clone(), gate.host.clone()))
    });
    let Some(Some((callback, host))) = payload else {
        return;
    };
    session::set_gate_open(false);
    sync_motion();
    super::canvas::sync(true);
    if let Some(callback) = callback {
        let _ = callback.call0(&JsValue::UNDEFINED);
    }
    dispatch_enter(&host);
}

fn dispatch_enter(target: &Element) {
    let init = EventInit::new();
    init.set_bubbles(true);
    let Ok(event) = web_sys::Event::new_with_event_init_dict("lotus-enter", &init) else {
        return;
    };
    let _ = target.dispatch_event(&event);
    if let Some(win) = dom::window() {
        if let Ok(again) = web_sys::Event::new_with_event_init_dict("lotus-enter", &init) {
            let _ = win.dispatch_event(&again);
        }
    }
}

fn show_gate(gate: &mut Gate) {
    gate.open = true;
    let style = dom::css(&gate.root);
    let _ = style.remove_property("display");
    let _ = style.remove_property("opacity");
    let _ = style.remove_property("transform");
    let _ = style.remove_property("transition");
    gate.root.set_class_name("lotus-gate");
    let _ = gate.root.set_attribute("aria-hidden", "false");
    gate.shock.set_class_name("lotus-shock-ring");
    gate.button.set_disabled(false);
    gate.label.set_text_content(Some("Enter portfolio"));
    let center = dom::css(&gate.center);
    let _ = center.remove_property("opacity");
    let _ = center.remove_property("transform");
    let _ = center.remove_property("transition");
    lock_scroll(gate, true);
}

fn hide_gate(gate: &mut Gate) {
    gate.open = false;
    gate.exiting = false;
    let _ = dom::css(&gate.root).set_property("display", "none");
    let _ = gate.root.set_attribute("aria-hidden", "true");
    lock_scroll(gate, false);
}

fn lock_scroll(gate: &mut Gate, lock: bool) {
    let Some(body) = dom::document().ok().and_then(|doc| doc.body()) else {
        return;
    };
    if lock {
        if !gate.locked {
            gate.overflow_prev = body.style().get_property_value("overflow").unwrap_or_default();
            let _ = body.style().set_property("overflow", "hidden");
            gate.locked = true;
        }
    } else if gate.locked {
        let _ = body.style().set_property("overflow", &gate.overflow_prev);
        gate.locked = false;
    }
}

fn sync_motion() {
    let run = with_gate(|gate| gate.open && !prefers_reduced_motion()).unwrap_or(false);
    if run {
        raf::subscribe("lotus", tick);
    } else {
        raf::unsubscribe("lotus");
        if with_gate(|gate| gate.open).unwrap_or(false) {
            draw_static();
        }
    }
}

fn tick(ts: f64) {
    if DIRTY.replace(false) {
        resize_and_draw();
    }
    if prefers_reduced_motion() {
        on_reduced();
        return;
    }
    if dom::page_hidden() {
        return;
    }
    let mut sample = None;
    with_gate(|gate| {
        if !gate.open || gate.width < 2 {
            return;
        }
        let min_delta = if gate.mobile { 42.0 } else { 28.0 };
        if gate.last_ts != 0.0 && ts - gate.last_ts < min_delta {
            return;
        }
        let dt = if gate.last_ts == 0.0 {
            0.03
        } else {
            ((ts - gate.last_ts) / 1000.0).min(0.05)
        };
        gate.last_ts = ts;
        gate.time += dt;
        sample = Some(gate.time);
    });
    if let Some(time) = sample {
        paint_at(time, dom::now_ms(), true);
    }
}

fn draw_static() {
    let time = with_gate(|gate| if gate.time == 0.0 { 0.8 } else { gate.time });
    if let Some(time) = time {
        paint_at(time, dom::now_ms(), false);
    }
}

fn paint_at(time: f64, now: f64, animated: bool) {
    let result = GATE.with(|slot| {
        let Ok(mut guard) = slot.try_borrow_mut() else {
            DIRTY.set(true);
            return Ok(());
        };
        let Some(gate) = guard.as_mut() else {
            return Ok(());
        };
        gate.draw(time, now, animated)
    });
    if let Err(err) = result {
        dom::note_error("lotus frame", &err);
    }
}

fn resize_and_draw() {
    let result = GATE.with(|slot| {
        let Ok(mut guard) = slot.try_borrow_mut() else {
            DIRTY.set(true);
            return Ok(());
        };
        let Some(gate) = guard.as_mut() else {
            return Ok(());
        };
        if !gate.open && gate.width == 0 {
            return Ok(());
        }
        gate.rebuild()
    });
    if let Err(err) = result {
        dom::note_error("lotus resize", &err);
        return;
    }
    draw_static();
    sync_pointer_listeners();
}

impl Gate {
    fn rebuild(&mut self) -> Result<(), JsValue> {
        let rect = self.canvas.get_bounding_client_rect();
        let width = rect.width().round().max(0.0) as u32;
        let height = rect.height().round().max(0.0) as u32;
        if width < 2 || height < 2 {
            return Ok(());
        }
        let mobile = rect.width() < 640.0;
        let (cell_w, cell_h, font_px) = if mobile { (13, 17, 13) } else { (14, 18, 15) };
        if width == self.width && height == self.height && mobile == self.mobile && self.atlas.is_some()
        {
            return Ok(());
        }
        self.width = width;
        self.height = height;
        self.mobile = mobile;
        self.cell_w = cell_w;
        self.cell_h = cell_h;
        self.canvas.set_width(width);
        self.canvas.set_height(height);
        self.flower.set_width(width);
        self.flower.set_height(height);
        let soft_w = (width / 10).max(1);
        let soft_h = (height / 10).max(1);
        self.soft.set_width(soft_w);
        self.soft.set_height(soft_h);
        self.plate.set_width(width);
        self.plate.set_height(height);

        paint::paint_kail_flower(&self.flower_ctx, width as f64, height as f64, mobile)?;
        let flower = self.flower.clone();
        self.soft_ctx.set_image_smoothing_enabled(true);
        self.soft_ctx.clear_rect(0.0, 0.0, soft_w as f64, soft_h as f64);
        self.soft_ctx.draw_image_with_html_canvas_element_and_dw_and_dh(
            &flower,
            0.0,
            0.0,
            soft_w as f64,
            soft_h as f64,
        )?;

        let image = self.flower_ctx.get_image_data(0.0, 0.0, width as f64, height as f64)?;
        self.cells = sample_cells(&image.data().to_vec(), width, height, mobile, cell_w, cell_h);
        if self.atlas_key != (cell_w, cell_h) || self.atlas.is_none() {
            self.atlas = Some(atlas::rasterize_white(cell_w, cell_h, font_px)?);
            self.atlas_key = (cell_w, cell_h);
        }
        Ok(())
    }

    fn draw(&mut self, t: f64, now: f64, animated: bool) -> Result<(), JsValue> {
        if self.width < 2 || self.height < 2 {
            self.rebuild()?;
            if self.width < 2 {
                return Ok(());
            }
        }
        if animated && self.fine && !self.mobile {
            self.pointer.nx += (self.pointer.tnx - self.pointer.nx) * 0.085;
            self.pointer.ny += (self.pointer.tny - self.pointer.ny) * 0.085;
            self.pointer.px += (self.pointer.tpx - self.pointer.px) * 0.14;
            self.pointer.py += (self.pointer.tpy - self.pointer.py) * 0.14;
        }
        let reduced = prefers_reduced_motion();
        let warp = if self.exiting && !reduced {
            ease::smoothstep(((now - self.warp_start) / 720.0).max(0.0)).min(1.0)
        } else {
            0.0
        };
        let width = self.width as f64;
        let height = self.height as f64;
        let breathe = 1.0 + 0.024 * (t * 1.4).sin() + warp * 1.05;
        let shift_x = if self.fine && !self.mobile {
            self.pointer.nx * 82.0_f64.min(width * 0.075)
        } else {
            0.0
        };
        let shift_y = if self.fine && !self.mobile {
            self.pointer.ny * 52.0_f64.min(height * 0.065)
        } else {
            0.0
        } + (t * 1.1).sin() * 4.0;
        let tilt = (t * 0.75).sin() * 0.02
            + if self.fine && !self.mobile {
                self.pointer.nx * 0.11
            } else {
                0.0
            };
        let pivot_y = if self.mobile { height * 0.36 } else { height * 0.42 };

        let atlas = self.atlas.take();
        if let Some(atlas) = atlas.as_ref() {
            self.blit_cells(&atlas, t, shift_x, shift_y, warp);
        }
        self.atlas = atlas;

        let plate = self.plate.clone();
        let soft = self.soft.clone();
        self.ctx.set_global_alpha(1.0);
        self.ctx.clear_rect(0.0, 0.0, width, height);
        self.ctx.save();
        self.ctx.translate(width * 0.5 + shift_x, pivot_y + shift_y)?;
        self.ctx.rotate(tilt)?;
        self.ctx.scale(breathe, breathe)?;
        self.ctx.translate(-width * 0.5, -pivot_y)?;
        self.ctx.set_image_smoothing_enabled(true);
        self.ctx.set_global_alpha((0.88 - warp * 0.45).max(0.0));
        self.ctx.draw_image_with_html_canvas_element_and_dw_and_dh(&soft, 0.0, 0.0, width, height)?;
        self.ctx.set_image_smoothing_enabled(warp > 0.02);
        self.ctx.set_global_alpha((1.0 - warp * 0.5).max(0.0));
        self.ctx.draw_image_with_html_canvas_element(&plate, 0.0, 0.0)?;
        self.ctx.restore();
        self.ctx.set_global_alpha(1.0);
        if animated {
            raf::bump_frames();
        }
        Ok(())
    }

    fn blit_cells(&mut self, atlas: &GlyphAtlas, t: f64, shift_x: f64, shift_y: f64, warp: f64) {
        let width = self.width as i32;
        let height = self.height as i32;
        let need = self.width as usize * self.height as usize * 4;
        if self.pixels.len() != need {
            self.pixels = vec![0; need];
        } else {
            self.pixels.fill(0);
        }
        let brush = self.fine && !self.mobile && self.pointer.active && warp < 0.05;
        let local_x = self.pointer.px - shift_x;
        let local_y = self.pointer.py - shift_y;
        let brush_r2 = 115.0 * 115.0;
        for cell in &self.cells {
            let ripple = (t * 2.8 - cell.phase as f64).sin();
            let mut offset: i32 = if ripple > 0.65 {
                1
            } else if ripple < -0.78 {
                -1
            } else {
                0
            };
            let mut draw_x = cell.x as f64;
            let mut draw_y = cell.y as f64;
            let mut color = cell.color;
            if brush {
                let dx = cell.x as f64 - local_x;
                let dy = cell.y as f64 - local_y;
                let d2 = dx * dx + dy * dy;
                if d2 < brush_r2 && d2 > 1.0 {
                    let dist = d2.sqrt();
                    let pull = 1.0 - dist / 115.0;
                    let push = pull * pull * 14.0;
                    draw_x += (dx / dist) * push;
                    draw_y += (dy / dist) * push;
                    offset += if pull > 0.45 { 2 } else { 1 };
                    if pull > 0.5 {
                        color = [248, 245, 255, 250];
                    }
                }
            }
            let glyph = (cell.base as i32 + offset).clamp(1, RAMP_LEN as i32) as u32;
            atlas::blit_tinted(
                &mut self.pixels,
                width,
                height,
                atlas,
                glyph,
                draw_x.round() as i32,
                draw_y.round() as i32,
                color,
            );
        }
        if let Err(err) = atlas::present(&self.plate_ctx, &self.pixels, self.width, self.height) {
            dom::note_error("lotus plate", &err);
        }
    }
}

impl Drop for Gate {
    fn drop(&mut self) {
        if let Some(observer) = self.observer.take() {
            observer.disconnect();
        }
        self.observer_cb.take();
        lock_scroll(self, false);
        if let Some(parent) = self.root.parent_node() {
            let _ = parent.remove_child(&self.root);
        }
    }
}

fn sample_cells(data: &[u8], width: u32, height: u32, mobile: bool, cell_w: u32, cell_h: u32) -> Vec<Glyph> {
    if width == 0 || height == 0 || data.len() < (width as usize * height as usize * 4) {
        return Vec::new();
    }
    let cols = ((width as f64) / cell_w as f64).ceil() as u32;
    let rows = ((height as f64) / cell_h as f64).ceil() as u32;
    let cx = width as f64 * 0.5;
    let cy = if mobile { height as f64 * 0.33 } else { height as f64 * 0.37 };
    let mut cells = Vec::new();
    for row in 0..rows {
        let py = ((row as f64) * cell_h as f64 + cell_h as f64 * 0.5)
            .floor()
            .min(height as f64 - 1.0) as u32;
        for col in 0..cols {
            let px = ((col as f64) * cell_w as f64 + cell_w as f64 * 0.5)
                .floor()
                .min(width as f64 - 1.0) as u32;
            let idx = ((py as usize) * width as usize + px as usize) * 4;
            let alpha = data[idx + 3] as f64 / 255.0;
            if alpha < 0.16 {
                continue;
            }
            let r = data[idx] as f64;
            let g = data[idx + 1] as f64;
            let b = data[idx + 2] as f64;
            let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;
            let intensity = (lum * 0.92 + alpha * 0.24).min(1.0);
            if intensity < 0.16 {
                continue;
            }
            let boost = if intensity > 0.72 { 48.0 } else { 22.0 };
            let br = (r + boost).min(255.0).round() as u8;
            let bg = (g + boost).min(255.0).round() as u8;
            let bb = (b + boost).min(255.0).round() as u8;
            let ba = ((0.52 + intensity * 0.52).min(1.0) * 255.0).round() as u8;
            let dist = ((px as f64 - cx).hypot(py as f64 - cy)) as f32;
            let phase = dist * 0.026 + (col as f32 * 0.18 - row as f32 * 0.12);
            let base = ((intensity * RAMP_LEN as f64).floor() as usize).min(RAMP_LEN) as u8;
            cells.push(Glyph {
                x: (col * cell_w) as f32,
                y: (row * cell_h) as f32,
                base,
                phase,
                color: [br, bg, bb, ba],
            });
        }
    }
    cells
}

fn with_gate<R>(f: impl FnOnce(&mut Gate) -> R) -> Option<R> {
    GATE.with(|slot| {
        let Ok(mut guard) = slot.try_borrow_mut() else {
            DIRTY.set(true);
            return None;
        };
        let gate = guard.as_mut()?;
        Some(f(gate))
    })
}
