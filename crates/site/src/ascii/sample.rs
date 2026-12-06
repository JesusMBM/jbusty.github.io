//! Field functions ported from `AsciiShaderCanvas.jsx`.

pub const RAMP: &str = " .,:;+xX08S#@";
pub const RAMP_LEN: usize = RAMP.len() - 1;

pub const PALETTE: [&str; 6] = [
    "rgba(124, 58, 237, 0.14)",
    "rgba(139, 92, 246, 0.22)",
    "rgba(167, 139, 250, 0.30)",
    "rgba(192, 132, 252, 0.38)",
    "rgba(129, 140, 248, 0.44)",
    "rgba(216, 180, 254, 0.50)",
];

pub fn sample_wave(nx: f64, ny: f64, t: f64, mx: f64, my: f64, has_mouse: bool) -> f64 {
    let v1 = (nx * 5.0 + t * 0.85).sin();
    let v2 = (ny * 4.2 - t * 0.65).cos();
    let v3 = (nx * 2.8 + ny * 2.6 + t * 0.5).sin();
    let mut val = (v1 * 0.34 + v2 * 0.32 + v3 * 0.34 + 1.0) * 0.44;
    if has_mouse {
        let dx = nx - mx;
        let dy = ny - my;
        let d2 = dx * dx + dy * dy;
        if d2 < 0.2 {
            val += (-d2 * 14.0).exp() * 0.46;
        }
    }
    val.clamp(0.0, 1.0)
}

pub fn sample_orbit(nx: f64, ny: f64, t: f64, mx: f64, my: f64, has_mouse: bool) -> f64 {
    let (cx, cy) = if has_mouse {
        ((mx - 0.5) * 0.2, (my - 0.5) * 0.14)
    } else {
        (0.0, 0.0)
    };
    let x = (nx - 0.5 - cx) * 2.1;
    let y = (ny - 0.5 - cy) * 1.35;
    let r2 = x * x + y * y;
    let r = r2.sqrt();
    let a = y.atan2(x);
    let d1 = (r - (0.58 + 0.08 * (a * 3.0 + t * 1.1).sin())) * 4.6;
    let d2 = (r - (0.31 + 0.05 * (a * 2.0 - t * 1.4).cos())) * 6.0;
    let val = (-(d1 * d1)).exp() * 0.82 + (-(d2 * d2)).exp() * 0.62 + (-r2 * 6.5).exp() * 0.65;
    val.min(1.0)
}

pub fn sample_signal(
    col: f64,
    row: f64,
    cols: f64,
    rows: f64,
    t: f64,
    mx: f64,
    my: f64,
    has_mouse: bool,
) -> f64 {
    let seed = (col * 12.9898).sin() * 43758.5453;
    let frac = seed - seed.floor();
    let speed = 1.5 + frac * 3.0;
    let span = rows + 12.0;
    let mut head = (t * speed * 3.6 + frac * rows) % span;
    if head < 0.0 {
        head += span;
    }
    let trail = head - row;
    let mut val = 0.0;
    if (0.0..12.0).contains(&trail) {
        let u = 1.0 - trail / 12.0;
        val = u * u * 0.92;
    }
    if has_mouse {
        let dx = col / cols.max(1.0) - mx;
        let dy = row / rows.max(1.0) - my;
        let d2 = dx * dx + dy * dy;
        if d2 < 0.12 {
            val += (-d2 * 18.0).exp() * 0.42;
        }
    }
    val.min(1.0)
}

pub fn frac(value: f64) -> f64 {
    value - value.floor()
}
