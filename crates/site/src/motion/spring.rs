//! Analytical spring matching Motion's `{ stiffness: 280, damping: 28, mass: 1 }`.
//! Zeta is about 0.84, so the settle has a short overshoot and no numerical blow-up.

use super::reduced::prefers_reduced_motion;

const STIFFNESS: f64 = 280.0;
const DAMPING: f64 = 28.0;

#[derive(Clone, Copy)]
pub struct Spring {
    pub value: f64,
    pub vel: f64,
    pub target: f64,
}

impl Spring {
    pub fn new(value: f64) -> Self {
        Self {
            value,
            vel: 0.0,
            target: value,
        }
    }

    pub fn settled(&self) -> bool {
        (self.value - self.target).abs() < 0.001 && self.vel.abs() < 0.01
    }

    pub fn snap(&mut self, value: f64) {
        self.value = value;
        self.target = value;
        self.vel = 0.0;
    }

    pub fn step(&mut self, dt: f64) {
        if prefers_reduced_motion() {
            self.value = self.target;
            self.vel = 0.0;
            return;
        }
        if dt <= 0.0 || self.settled() {
            if self.settled() {
                self.value = self.target;
                self.vel = 0.0;
            }
            return;
        }
        let dt = dt.min(0.064);
        let w0 = STIFFNESS.sqrt();
        let zeta = DAMPING / (2.0 * STIFFNESS.sqrt());
        let x0 = self.value - self.target;
        let v0 = self.vel;
        let wd = w0 * (1.0 - zeta * zeta).max(0.0).sqrt();
        if wd < 1e-6 {
            self.value = self.target;
            self.vel = 0.0;
            return;
        }
        let a = x0;
        let b = (v0 + zeta * w0 * x0) / wd;
        let e = (-zeta * w0 * dt).exp();
        let cos = (wd * dt).cos();
        let sin = (wd * dt).sin();
        let x = e * (a * cos + b * sin);
        let v = e * ((-zeta * w0 * a + b * wd) * cos + (-zeta * w0 * b - a * wd) * sin);
        self.value = self.target + x;
        self.vel = v;
        if self.settled() {
            self.value = self.target;
            self.vel = 0.0;
        }
    }
}
