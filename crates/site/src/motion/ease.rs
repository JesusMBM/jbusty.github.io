//! Site easing. `EASE_OUT_EXPO` in the React port is the cubic bezier
//! `cubic-bezier(0.16, 1, 0.3, 1)`, not the classic exponential curve.

/// Evaluate `cubic-bezier(0.16, 1, 0.3, 1)` at `t` in 0..=1.
pub fn ease_out_expo(t: f64) -> f64 {
    let t = t.clamp(0.0, 1.0);
    if t <= 0.0 {
        return 0.0;
    }
    if t >= 1.0 {
        return 1.0;
    }
    let u = solve_bezier_x(0.16, 0.3, t);
    sample_bezier(1.0, 1.0, u).clamp(0.0, 1.0)
}

pub fn smoothstep(t: f64) -> f64 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

fn sample_bezier(c1: f64, c2: f64, t: f64) -> f64 {
    let u = 1.0 - t;
    3.0 * u * u * t * c1 + 3.0 * u * t * t * c2 + t * t * t
}

fn sample_bezier_dx(c1: f64, c2: f64, t: f64) -> f64 {
    let u = 1.0 - t;
    3.0 * u * u * c1 + 6.0 * u * t * (c2 - c1) + 3.0 * t * t * (1.0 - c2)
}

fn solve_bezier_x(x1: f64, x2: f64, x: f64) -> f64 {
    let mut t = x;
    for _ in 0..8 {
        let err = sample_bezier(x1, x2, t) - x;
        if err.abs() < 1e-6 {
            break;
        }
        let deriv = sample_bezier_dx(x1, x2, t);
        if deriv.abs() < 1e-6 {
            break;
        }
        t = (t - err / deriv).clamp(0.0, 1.0);
    }
    t
}
