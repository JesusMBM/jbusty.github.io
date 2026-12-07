//! Full-page ASCII atmosphere. Glyph modes blit an atlas in Rust and upload
//! one image per frame. Stars, folds, and dotted stay on a handful of canvas calls.
//! Phones use a smaller backing store, a lower frame rate, fewer stars, and fewer folds.

use std::cell::{Cell, RefCell};

use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use web_sys::{Element, EventTarget, HtmlCanvasElement, ResizeObserver};

use crate::motion::dom::{self, Listen};
use crate::motion::raf;
use crate::motion::reduced::{self, prefers_reduced_motion};

use super::atlas::{self, GlyphAtlas};
use super::sample::{self, RAMP_LEN};
use super::session::{self, Mode};

const CELL_W: u32 = 14;
const CELL_H: u32 = 18;

struct Star {
    x: f64,
    y: f64,
    depth: u8,
    r: f64,
    speed: f64,
    twinkle: f64,
}

struct Pointer {
    x: f64,
    y: f64,
    tx: f64,
    ty: f64,
    active: bool,
}

struct Stage {
    gen: u32,
    stage: Element,
    canvas: HtmlCanvasElement,
    ctx: web_sys::CanvasRenderingContext2d,
    atlas: Option<GlyphAtlas>,
    stars: Vec<Star>,
    near_colors: Vec<String>,
    far_colors: Vec<String>,
    pixels: Vec<u8>,
    width: u32,
    height: u32,
    cols: u32,
    rows: u32,
    mobile: bool,
    fine: bool,
    pointer: Pointer,
    time: f64,
    last_ts: f64,
    listens: Vec<Listen>,
    observer: Option<ResizeObserver>,
    observer_cb: Option<Closure<dyn FnMut(JsValue, JsValue)>>,
}

thread_local! {
    static STAGE: RefCell<Option<Stage>> = const { RefCell::new(None) };
    static GEN: Cell<u32> = const { Cell::new(0) };
    static SCROLL_UNTIL: Cell<f64> = const { Cell::new(0.0) };
}

#[wasm_bindgen]
pub struct AsciiCanvasHandle {
    gen: u32,
}

#[wasm_bindgen]
impl AsciiCanvasHandle {
    #[wasm_bindgen(js_name = unmount)]
    pub fn unmount(&self) {
        unmount_gen(self.gen);
    }

    #[wasm_bindgen(js_name = set_mode)]
    pub fn set_mode(&self, mode: &str) {
        if self.gen == GEN.get() {
            set_ascii_mode(mode);
        }
    }

    #[wasm_bindgen(js_name = set_paused)]
    pub fn set_paused(&self, paused: bool) {
        if self.gen == GEN.get() {
            set_ascii_paused(paused);
        }
    }
}

#[wasm_bindgen(js_name = mount_ascii_canvas)]
pub fn mount_ascii_canvas(container: &Element, full_page: bool) -> Result<AsciiCanvasHandle, JsValue> {
    console_error_panic_hook::set_once();
    reduced::install();
    unmount_current();
    let stage = build(container, full_page)?;
    let gen = GEN.with(|slot| {
        let next = slot.get().wrapping_add(1).max(1);
        slot.set(next);
        next
    });
    let mut stage = stage;
    stage.gen = gen;
    stage.stars = make_stars();
    let (near, far) = star_palette();
    stage.near_colors = near;
    stage.far_colors = far;
    STAGE.with(|slot| *slot.borrow_mut() = Some(stage));
    attach_listeners()?;
    reduced::on_change("ascii", on_reduced);
    dom::when_fonts_ready(fonts_ready);
    resize_and_draw();
    sync(true);
    Ok(AsciiCanvasHandle { gen })
}

#[wasm_bindgen(js_name = set_ascii_mode)]
pub fn set_ascii_mode(mode: &str) {
    session::set_mode(session::parse_mode(mode));
    sync(true);
}

#[wasm_bindgen(js_name = set_ascii_paused)]
pub fn set_ascii_paused(paused: bool) {
    session::set_paused(paused);
    sync(true);
}

pub(crate) fn sync(redraw: bool) {
    let mounted = STAGE.with(|slot| slot.borrow().is_some());
    if !mounted {
        return;
    }
    let run = !prefers_reduced_motion() && !session::paused() && !session::gate_open();
    if run {
        raf::subscribe("ascii", tick);
    } else {
        raf::unsubscribe("ascii");
    }
    mark(run);
    if redraw {
        draw_static();
    }
}

fn on_reduced() {
    sync(true);
}

fn fonts_ready() {
    with_stage(|stage| stage.atlas = None);
    resize_and_draw();
}

fn unmount_gen(gen: u32) {
    if GEN.get() != gen {
        return;
    }
    unmount_current();
}

fn unmount_current() {
    raf::unsubscribe("ascii");
    reduced::off_change("ascii");
    GEN.with(|slot| slot.set(slot.get().wrapping_add(1)));
    STAGE.with(|slot| {
        slot.borrow_mut().take();
    });
}

fn build(container: &Element, full_page: bool) -> Result<Stage, JsValue> {
    let class = if full_page {
        "ascii-stage-bg ascii-fullpage-bg"
    } else {
        "ascii-stage-bg"
    };
    let stage = dom::elem("div", class)?;
    stage.set_attribute("aria-hidden", "true")?;
    stage.set_attribute("data-engine", "wasm")?;
    let aurora = dom::elem("div", "ascii-aurora")?;
    let canvas_el = dom::elem("canvas", "ascii-canvas")?;
    let vignette = dom::elem("div", "ascii-vignette")?;
    stage.append_child(&aurora)?;
    stage.append_child(&canvas_el)?;
    stage.append_child(&vignette)?;
    container.append_child(&stage)?;
    let canvas: HtmlCanvasElement = canvas_el.dyn_into()?;
    let ctx = dom::ctx2d(&canvas, false)?;
    let cb = Closure::wrap(Box::new(|_entries: JsValue, _obs: JsValue| {
        resize_and_draw();
    }) as Box<dyn FnMut(JsValue, JsValue)>);
    let observer = ResizeObserver::new(cb.as_ref().unchecked_ref())?;
    observer.observe(canvas.unchecked_ref());
    Ok(Stage {
        gen: 0,
        stage,
        canvas,
        ctx,
        atlas: None,
        stars: Vec::new(),
        near_colors: Vec::new(),
        far_colors: Vec::new(),
        pixels: Vec::new(),
        width: 0,
        height: 0,
        cols: 0,
        rows: 0,
        mobile: false,
        fine: dom::fine_pointer(),
        pointer: Pointer {
            x: 0.65,
            y: 0.42,
            tx: 0.65,
            ty: 0.42,
            active: false,
        },
        time: 0.0,
        last_ts: 0.0,
        listens: Vec::new(),
        observer: Some(observer),
        observer_cb: Some(cb),
    })
}

fn attach_listeners() -> Result<(), JsValue> {
    let Some(win) = dom::window() else {
        return Ok(());
    };
    let target: &EventTarget = win.unchecked_ref();
    let mut listens = vec![Listen::add(target, "scroll", true, |_| {
        SCROLL_UNTIL.set(dom::now_ms() + 120.0);
    })?];
    if dom::fine_pointer() {
        listens.push(Listen::add(target, "pointermove", true, |event| {
            let Ok(pointer) = event.dyn_into::<web_sys::PointerEvent>() else {
                return;
            };
            let (vw, vh) = dom::viewport();
            with_stage(|stage| {
                stage.pointer_target(
                    pointer.client_x() as f64 / vw,
                    pointer.client_y() as f64 / vh,
                    true,
                );
            });
        })?);
        listens.push(Listen::add(target, "pointerleave", true, |_| {
            with_stage(|stage| stage.pointer.active = false);
        })?);
    }
    with_stage(|stage| stage.listens.extend(listens));
    Ok(())
}

impl Stage {
    fn pointer_target(&mut self, x: f64, y: f64, active: bool) {
        self.pointer.tx = x.clamp(0.0, 1.0);
        self.pointer.ty = y.clamp(0.0, 1.0);
        self.pointer.active = active;
    }

    fn resize(&mut self) -> Result<(), JsValue> {
        let rect = self.canvas.get_bounding_client_rect();
        let css_w = rect.width().max(1.0);
        let css_h = rect.height().max(1.0);
        if css_w < 2.0 || css_h < 2.0 {
            return Ok(());
        }
        let mobile = css_w < 640.0;
        let aspect = (css_w / css_h).max(0.4);
        let cap: f64 = if mobile { 480.0 } else { 960.0 };
        let target_w = cap.min(css_w.round().max(320.0));
        let target_h = 600.0_f64.min((target_w / aspect).round().max(240.0));
        let width = target_w.round() as u32;
        let height = target_h.round() as u32;
        if width == self.width && height == self.height && mobile == self.mobile && self.atlas.is_some()
        {
            return Ok(());
        }
        self.width = width;
        self.height = height;
        self.mobile = mobile;
        self.canvas.set_width(width);
        self.canvas.set_height(height);
        self.cols = ((width as f64) / CELL_W as f64).ceil() as u32;
        self.rows = ((height as f64) / CELL_H as f64).ceil() as u32;
        if self.atlas.is_none() {
            match atlas::rasterize_palette(CELL_W, CELL_H) {
                Ok(atlas) => self.atlas = Some(atlas),
                Err(err) => dom::note_error("ascii atlas", &err),
            }
        }
        Ok(())
    }

    fn paint(&mut self, t: f64, animated: bool) -> Result<(), JsValue> {
        if self.width < 2 || self.height < 2 {
            return Ok(());
        }
        self.pointer.x += (self.pointer.tx - self.pointer.x) * 0.08;
        self.pointer.y += (self.pointer.ty - self.pointer.y) * 0.08;
        let has_mouse = self.pointer.active && self.fine;
        match session::mode() {
            Mode::Stars => self.paint_stars(t)?,
            Mode::Folds => self.paint_folds(t)?,
            Mode::Dotted => self.paint_dotted(t, has_mouse)?,
            Mode::Wave | Mode::Orbit | Mode::Signal => self.paint_glyphs(t, has_mouse)?,
        }
        if animated {
            raf::bump_frames();
        }
        Ok(())
    }

    fn paint_stars(&mut self, t: f64) -> Result<(), JsValue> {
        let width = self.width as f64;
        let height = self.height as f64;
        self.ctx.set_global_alpha(1.0);
        self.ctx.clear_rect(0.0, 0.0, width, height);
        let count = if self.mobile { 42.min(self.stars.len()) } else { self.stars.len() };
        for index in 0..count {
            let star = &self.stars[index];
            let sx = sample::frac(star.x + t * star.speed) * width;
            let sy = star.y * height;
            let radius = star.r;
            let depth = star.depth;
            let alpha = 0.28 + 0.45 * (0.5 + 0.5 * (t * 1.6 + star.twinkle).sin());
            let style = if depth == 2 {
                let slot = ((alpha.clamp(0.0, 1.0) * 15.0).round() as usize).min(15);
                self.near_colors[slot].clone()
            } else {
                let far_slot = ((alpha * 0.8).clamp(0.0, 1.0) * 15.0).round() as usize;
                self.far_colors[far_slot.min(15)].clone()
            };
            self.ctx.set_fill_style_str(&style);
            self.ctx.begin_path();
            self.ctx.arc(sx, sy, radius, 0.0, std::f64::consts::TAU)?;
            self.ctx.fill();
        }
        if !self.mobile {
            let cycle = t % 7.0;
            if cycle < 1.1 {
                let p = cycle / 1.1;
                let x0 = width * (0.18 + p * 0.46);
                let y0 = height * (0.12 + p * 0.24);
                let grad = self.ctx.create_linear_gradient(x0, y0, x0 - 68.0, y0 - 34.0);
                grad.add_color_stop(0.0_f32, &format!("rgba(248, 245, 255, {:.3})", 1.0 - p))?;
                grad.add_color_stop(1.0_f32, "rgba(167, 139, 250, 0)")?;
                self.ctx.set_stroke_style_canvas_gradient(&grad);
                self.ctx.set_line_width(1.4);
                self.ctx.begin_path();
                self.ctx.move_to(x0, y0);
                self.ctx.line_to(x0 - 68.0, y0 - 34.0);
                self.ctx.stroke();
            }
        }
        Ok(())
    }

    fn paint_folds(&mut self, t: f64) -> Result<(), JsValue> {
        let width = self.width as f64;
        let height = self.height as f64;
        let ribbons = if self.mobile { 4 } else { 6 };
        let step = if self.mobile { 36.0 } else { 24.0 };
        self.ctx.set_global_alpha(1.0);
        self.ctx.clear_rect(0.0, 0.0, width, height);
        for k in 0..ribbons {
            let base_y = height * (0.18 + k as f64 * 0.14);
            self.ctx.begin_path();
            self.ctx.move_to(0.0, height);
            let mut x = 0.0;
            while x <= width {
                let nx = x / width.max(1.0);
                let y = base_y
                    + (nx * 4.2 + t * 0.42 + k as f64 * 1.1).sin() * 28.0
                    + (nx * 2.1 - t * 0.28 + k as f64 * 0.7).cos() * 18.0;
                self.ctx.line_to(x, y);
                x += step;
            }
            self.ctx.line_to(width, height);
            self.ctx.close_path();
            let grad = self.ctx.create_linear_gradient(0.0, base_y - 36.0, 0.0, base_y + 120.0);
            if k % 2 == 0 {
                grad.add_color_stop(0.0_f32, "rgba(167, 139, 250, 0.18)")?;
            } else {
                grad.add_color_stop(0.0_f32, "rgba(124, 58, 237, 0.14)")?;
            }
            grad.add_color_stop(1.0_f32, "rgba(8, 6, 15, 0)")?;
            self.ctx.set_fill_style_canvas_gradient(&grad);
            self.ctx.fill();
            let stroke = if k % 2 == 0 {
                "rgba(216, 180, 254, 0.24)"
            } else {
                "rgba(167, 139, 250, 0.16)"
            };
            self.ctx.set_stroke_style_str(stroke);
            self.ctx.set_line_width(1.0);
            self.ctx.stroke();
        }
        Ok(())
    }

    fn paint_dotted(&mut self, t: f64, has_mouse: bool) -> Result<(), JsValue> {
        let width = self.width as f64;
        let height = self.height as f64;
        let cols = self.cols.max(1);
        let rows = self.rows.max(1);
        let threshold = if self.mobile { 0.2 } else { 0.16 };
        let mx = self.pointer.x;
        let my = self.pointer.y;
        let mut buckets: [Vec<(f64, f64, f64)>; 6] = Default::default();
        for row in 0..rows {
            let ny = row as f64 / rows as f64;
            let cy = row as f64 * CELL_H as f64 + CELL_H as f64 * 0.5;
            for col in 0..cols {
                let nx = col as f64 / cols as f64;
                let intensity = sample::sample_wave(nx, ny, t, mx, my, has_mouse);
                if intensity < threshold {
                    continue;
                }
                let p = ((intensity * 6.0).floor() as usize).min(5);
                let rad = 1.0 + intensity * 3.6;
                buckets[p].push((rad, col as f64 * CELL_W as f64 + CELL_W as f64 * 0.5, cy));
            }
        }
        self.ctx.set_global_alpha(1.0);
        self.ctx.clear_rect(0.0, 0.0, width, height);
        for (index, bucket) in buckets.iter().enumerate() {
            if bucket.is_empty() {
                continue;
            }
            self.ctx.set_fill_style_str(sample::PALETTE[index]);
            self.ctx.begin_path();
            for (rad, x, y) in bucket {
                self.ctx.move_to(x + rad, *y);
                self.ctx.arc(*x, *y, *rad, 0.0, std::f64::consts::TAU)?;
            }
            self.ctx.fill();
        }
        Ok(())
    }

    fn paint_glyphs(&mut self, t: f64, has_mouse: bool) -> Result<(), JsValue> {
        let Some(atlas) = self.atlas.take() else {
            return Ok(());
        };
        let result = self.blit_glyphs(&atlas, t, has_mouse);
        self.atlas = Some(atlas);
        result
    }

    fn blit_glyphs(&mut self, atlas: &GlyphAtlas, t: f64, has_mouse: bool) -> Result<(), JsValue> {
        let width = self.width;
        let height = self.height;
        let need = width as usize * height as usize * 4;
        if self.pixels.len() != need {
            self.pixels = vec![0; need];
        } else {
            self.pixels.fill(0);
        }
        let cols = self.cols.max(1);
        let rows = self.rows.max(1);
        let threshold = if self.mobile { 0.2 } else { 0.16 };
        let mode = session::mode();
        let mx = self.pointer.x;
        let my = self.pointer.y;
        for row in 0..rows {
            let ny = row as f64 / rows as f64;
            let dy = (row * CELL_H) as i32;
            for col in 0..cols {
                let nx = col as f64 / cols as f64;
                let intensity = match mode {
                    Mode::Orbit => sample::sample_orbit(nx, ny, t, mx, my, has_mouse),
                    Mode::Signal => sample::sample_signal(
                        col as f64,
                        row as f64,
                        cols as f64,
                        rows as f64,
                        t,
                        mx,
                        my,
                        has_mouse,
                    ),
                    _ => sample::sample_wave(nx, ny, t, mx, my, has_mouse),
                };
                if intensity < threshold {
                    continue;
                }
                let glyph = (intensity * RAMP_LEN as f64).floor() as usize;
                if glyph == 0 {
                    continue;
                }
                let glyph = glyph.min(RAMP_LEN) as u32;
                let palette = ((intensity * 6.0).floor() as u32).min(5);
                atlas::blit_cell(
                    &mut self.pixels,
                    width as i32,
                    height as i32,
                    atlas,
                    glyph,
                    palette,
                    (col * CELL_W) as i32,
                    dy,
                );
            }
        }
        self.ctx.set_global_alpha(1.0);
        atlas::present(&self.ctx, &self.pixels, width, height)
    }
}

impl Drop for Stage {
    fn drop(&mut self) {
        if let Some(observer) = self.observer.take() {
            observer.disconnect();
        }
        self.observer_cb.take();
        if let Some(parent) = self.stage.parent_node() {
            let _ = parent.remove_child(&self.stage);
        }
    }
}

fn tick(ts: f64) {
    if prefers_reduced_motion() {
        on_reduced();
        return;
    }
    if dom::page_hidden() || session::paused() || session::gate_open() || scrolling() {
        return;
    }
    let mut draw = false;
    let mut time = 0.0;
    with_stage(|stage| {
        let min_delta = if stage.width <= 480 { 60.0 } else { 45.0 };
        if stage.last_ts != 0.0 && ts - stage.last_ts < min_delta {
            return;
        }
        let dt = if stage.last_ts == 0.0 {
            0.045
        } else {
            ((ts - stage.last_ts) / 1000.0).min(0.06)
        };
        stage.last_ts = ts;
        stage.time += dt;
        time = stage.time;
        draw = true;
    });
    if draw {
        paint_at(time, true);
    }
}

fn draw_static() {
    let time = STAGE.with(|slot| {
        slot.borrow()
            .as_ref()
            .map(|stage| if stage.time == 0.0 { 1.4 } else { stage.time })
    });
    if let Some(time) = time {
        paint_at(time, false);
    }
}

fn paint_at(time: f64, animated: bool) {
    let result = STAGE.with(|slot| {
        let mut guard = slot.borrow_mut();
        let Some(stage) = guard.as_mut() else {
            return Ok(());
        };
        stage.paint(time, animated)
    });
    if let Err(err) = result {
        dom::note_error("ascii frame", &err);
    }
}

fn resize_and_draw() {
    let result = STAGE.with(|slot| {
        let mut guard = slot.borrow_mut();
        let Some(stage) = guard.as_mut() else {
            return Ok(());
        };
        stage.resize()
    });
    if let Err(err) = result {
        dom::note_error("ascii resize", &err);
        return;
    }
    draw_static();
}

fn mark(running: bool) {
    with_stage(|stage| {
        let _ = stage.stage.set_attribute("data-mode", session::mode_name(session::mode()));
        let _ = stage
            .stage
            .set_attribute("data-animating", if running { "1" } else { "0" });
        let _ = stage.stage.set_attribute(
            "data-reduced",
            if prefers_reduced_motion() { "1" } else { "0" },
        );
    });
}

fn scrolling() -> bool {
    dom::now_ms() < SCROLL_UNTIL.get()
}

fn with_stage(f: impl FnOnce(&mut Stage)) {
    STAGE.with(|slot| {
        let Ok(mut guard) = slot.try_borrow_mut() else {
            return;
        };
        if let Some(stage) = guard.as_mut() {
            f(stage);
        }
    });
}

fn make_stars() -> Vec<Star> {
    (0..84)
        .map(|idx| {
            let seed1 = ((idx as f64) * 127.1 + 311.7).sin() * 43758.5453;
            let seed2 = ((idx as f64) * 269.5 + 183.3).sin() * 43758.5453;
            let depth = (idx % 3) as u8;
            Star {
                x: sample::frac(seed1),
                y: sample::frac(seed2),
                depth,
                r: if depth == 2 {
                    1.55
                } else if depth == 1 {
                    1.15
                } else {
                    0.75
                },
                speed: if depth == 2 {
                    0.011
                } else if depth == 1 {
                    0.006
                } else {
                    0.003
                },
                twinkle: (idx as f64) * 1.7 % std::f64::consts::TAU,
            }
        })
        .collect()
}

fn star_palette() -> (Vec<String>, Vec<String>) {
    let mut near = Vec::with_capacity(16);
    let mut far = Vec::with_capacity(16);
    for step in 0..16 {
        let alpha = step as f64 / 15.0;
        near.push(format!("rgba(216, 180, 254, {alpha:.3})"));
        far.push(format!("rgba(244, 241, 251, {alpha:.3})"));
    }
    (near, far)
}
