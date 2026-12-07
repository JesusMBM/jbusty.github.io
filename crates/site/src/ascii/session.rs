use std::cell::Cell;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    Wave,
    Stars,
    Orbit,
    Folds,
    Dotted,
    Signal,
}

thread_local! {
    static MODE: Cell<u8> = const { Cell::new(0) };
    static PAUSED: Cell<bool> = const { Cell::new(false) };
    static GATE: Cell<bool> = const { Cell::new(false) };
}

pub fn mode() -> Mode {
    match MODE.with(Cell::get) {
        1 => Mode::Stars,
        2 => Mode::Orbit,
        3 => Mode::Folds,
        4 => Mode::Dotted,
        5 => Mode::Signal,
        _ => Mode::Wave,
    }
}

pub fn set_mode(mode: Mode) {
    let code = match mode {
        Mode::Wave => 0,
        Mode::Stars => 1,
        Mode::Orbit => 2,
        Mode::Folds => 3,
        Mode::Dotted => 4,
        Mode::Signal => 5,
    };
    MODE.with(|slot| slot.set(code));
}

pub fn mode_name(mode: Mode) -> &'static str {
    match mode {
        Mode::Wave => "wave",
        Mode::Stars => "stars",
        Mode::Orbit => "orbit",
        Mode::Folds => "folds",
        Mode::Dotted => "dotted",
        Mode::Signal => "signal",
    }
}

pub fn parse_mode(raw: &str) -> Mode {
    match raw.trim().to_ascii_lowercase().as_str() {
        "stars" | "star" | "starfield" => Mode::Stars,
        "orbit" | "orbits" => Mode::Orbit,
        "folds" | "fold" | "silk" => Mode::Folds,
        "dotted" | "dots" | "dot" => Mode::Dotted,
        "signal" | "signals" => Mode::Signal,
        _ => Mode::Wave,
    }
}

pub fn paused() -> bool {
    PAUSED.with(Cell::get)
}

pub fn set_paused(paused: bool) {
    PAUSED.with(|slot| slot.set(paused));
}

pub fn gate_open() -> bool {
    GATE.with(Cell::get)
}

pub fn set_gate_open(open: bool) {
    GATE.with(|slot| slot.set(open));
}
