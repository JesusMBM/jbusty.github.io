//! Sculpted lotus / rose, stem, and three leaves. Rasterized once per resize,
//! then sampled into ASCII cells.

use wasm_bindgen::JsValue;
use web_sys::CanvasRenderingContext2d;

struct Save<'a>(&'a CanvasRenderingContext2d);

impl<'a> Save<'a> {
    fn new(ctx: &'a CanvasRenderingContext2d) -> Result<Self, JsValue> {
        ctx.save();
        Ok(Self(ctx))
    }
}

impl Drop for Save<'_> {
    fn drop(&mut self) {
        let _ = self.0.restore();
    }
}

pub fn paint_kail_flower(
    ctx: &CanvasRenderingContext2d,
    w: f64,
    h: f64,
    mobile: bool,
) -> Result<(), JsValue> {
    ctx.clear_rect(0.0, 0.0, w, h);
    let cx = w * 0.5;
    let cy = if mobile { h * 0.33 } else { h * 0.37 };
    let size = if mobile {
        (w * 0.43).min(h * 0.24)
    } else {
        (w * 0.42).min(h * 0.31)
    };

    {
        let _guard = Save::new(ctx)?;
        let stem = ctx.create_linear_gradient(cx, cy + size * 0.45, cx, cy + size * 1.82);
        stem.add_color_stop(0.0_f32, "#a855f7")?;
        stem.add_color_stop(0.5_f32, "#6366f1")?;
        stem.add_color_stop(1.0_f32, "#22d3ee")?;
        ctx.set_stroke_style_canvas_gradient(&stem);
        ctx.set_line_width((8.0_f64).max(size * 0.085));
        ctx.set_line_cap("round");
        ctx.begin_path();
        ctx.move_to(cx, cy + size * 0.48);
        ctx.bezier_curve_to(
            cx + size * 0.16,
            cy + size * 0.9,
            cx - size * 0.12,
            cy + size * 1.35,
            cx + size * 0.06,
            cy + size * 1.82,
        );
        ctx.stroke();
    }

    draw_leaf(
        ctx, cx - size * 0.02, cy + size * 1.0, 2.62, size * 0.76, size * 0.27, size,
        "#1e1b4b", "#4f46e5", "#38bdf8",
    )?;
    draw_leaf(
        ctx, cx + size * 0.05, cy + size * 0.8, 0.46, size * 0.7, size * 0.24, size,
        "#312e81", "#fb923c", "#38bdf8",
    )?;
    draw_leaf(
        ctx, cx - size * 0.04, cy + size * 1.38, 2.45, size * 0.88, size * 0.29, size,
        "#1e1b4b", "#0284c7", "#67e8f9",
    )?;

    for i in 0..9 {
        let angle = (i as f64 / 9.0) * std::f64::consts::TAU + 0.14;
        let cyan = i % 3 != 1;
        draw_petal(
            ctx, cx, cy, angle, size * 1.12, size * 0.48, size,
            "#1e1b4b",
            if cyan { "#4f46e5" } else { "#7c3aed" },
            if cyan { "#38bdf8" } else { "#c084fc" },
            if cyan { "#bae6fd" } else { "#f3e8ff" },
        )?;
    }
    for i in 0..7 {
        let angle = (i as f64 / 7.0) * std::f64::consts::TAU + 0.52;
        let warm = i == 4;
        draw_petal(
            ctx, cx, cy, angle, size * 0.86, size * 0.42, size,
            "#2e1065",
            if warm { "#ea580c" } else { "#a21caf" },
            if warm { "#fbbf24" } else { "#e879f9" },
            if warm { "#fef08a" } else { "#ffffff" },
        )?;
    }
    for i in 0..5 {
        let angle = (i as f64 / 5.0) * std::f64::consts::TAU + 0.25;
        draw_petal(
            ctx, cx, cy, angle, size * 0.56, size * 0.34, size,
            "#581c87", "#d946ef", "#f472b6", "#ffffff",
        )?;
    }

    let heart = ctx.create_radial_gradient(cx, cy, 0.0, cx, cy, size * 0.32)?;
    heart.add_color_stop(0.0_f32, "#ffffff")?;
    heart.add_color_stop(0.28_f32, "#f0abfc")?;
    heart.add_color_stop(0.55_f32, "#e879f9")?;
    heart.add_color_stop(0.85_f32, "rgba(192, 38, 211, 0.55)")?;
    heart.add_color_stop(1.0_f32, "rgba(192, 38, 211, 0)")?;
    ctx.set_fill_style_canvas_gradient(&heart);
    ctx.begin_path();
    ctx.arc(cx, cy, size * 0.32, 0.0, std::f64::consts::TAU)?;
    ctx.fill();
    Ok(())
}

fn draw_leaf(
    ctx: &CanvasRenderingContext2d,
    ox: f64,
    oy: f64,
    angle: f64,
    len: f64,
    wid: f64,
    size: f64,
    c1: &str,
    c2: &str,
    c3: &str,
) -> Result<(), JsValue> {
    let _guard = Save::new(ctx)?;
    ctx.translate(ox, oy)?;
    ctx.rotate(angle)?;
    let grad = ctx.create_linear_gradient(0.0, 0.0, len, 0.0);
    grad.add_color_stop(0.0_f32, c1)?;
    grad.add_color_stop(0.5_f32, c2)?;
    grad.add_color_stop(1.0_f32, c3)?;
    ctx.set_fill_style_canvas_gradient(&grad);
    ctx.begin_path();
    ctx.move_to(0.0, 0.0);
    ctx.bezier_curve_to(len * 0.28, -wid, len * 0.8, -wid * 0.78, len, 0.0);
    ctx.bezier_curve_to(len * 0.8, wid * 0.78, len * 0.28, wid, 0.0, 0.0);
    ctx.close_path();
    ctx.fill();
    ctx.set_stroke_style_str(c3);
    ctx.set_line_width((2.0_f64).max(size * 0.02));
    ctx.stroke();
    Ok(())
}

fn draw_petal(
    ctx: &CanvasRenderingContext2d,
    cx: f64,
    cy: f64,
    angle: f64,
    length: f64,
    width: f64,
    size: f64,
    base: &str,
    mid: &str,
    tip: &str,
    rim: &str,
) -> Result<(), JsValue> {
    let _guard = Save::new(ctx)?;
    ctx.translate(cx, cy)?;
    ctx.rotate(angle)?;
    let grad = ctx.create_linear_gradient(0.0, 0.0, 0.0, -length);
    grad.add_color_stop(0.0_f32, base)?;
    grad.add_color_stop(0.42_f32, mid)?;
    grad.add_color_stop(0.84_f32, tip)?;
    grad.add_color_stop(1.0_f32, "#f8fafc")?;
    ctx.set_fill_style_canvas_gradient(&grad);
    ctx.begin_path();
    ctx.move_to(0.0, 0.0);
    ctx.bezier_curve_to(-width * 0.96, -length * 0.25, -width * 0.88, -length * 0.82, 0.0, -length);
    ctx.bezier_curve_to(width * 0.88, -length * 0.82, width * 0.96, -length * 0.25, 0.0, 0.0);
    ctx.close_path();
    ctx.fill();

    let shadow = ctx.create_radial_gradient(0.0, -length * 0.16, 0.0, 0.0, -length * 0.16, length * 0.48)?;
    shadow.add_color_stop(0.0_f32, "rgba(6, 4, 18, 0.72)")?;
    shadow.add_color_stop(1.0_f32, "rgba(6, 4, 18, 0)")?;
    ctx.set_fill_style_canvas_gradient(&shadow);
    ctx.fill();
    ctx.set_stroke_style_str(rim);
    ctx.set_line_width((2.4_f64).max(size * 0.028));
    ctx.stroke();
    Ok(())
}
