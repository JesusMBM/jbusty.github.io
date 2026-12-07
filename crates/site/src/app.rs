use crate::ascii::{AsciiLotusGate, AsciiShaderCanvas};
use crate::data;
use crate::motion::{provide_motion_prefs, AmbientBackdrop, ScrollProgress};
use crate::sections::{AboutSection, ContactFooter, HeaderNav, HeroSection, ResearchSection};
use leptos::prelude::*;

#[component]
pub fn App() -> impl IntoView {
    provide_motion_prefs();

    let gate_starts = data::gate_starts_open();
    let (gate_open, set_gate_open) = signal(gate_starts);
    let (ascii_mode, set_ascii_mode) = signal::<&'static str>("wave");
    let (ascii_paused, set_ascii_paused) = signal(false);
    let (shader_paused, set_shader_paused) = signal(gate_starts);

    Effect::new(move |_| {
        set_shader_paused.set(ascii_paused.get() || gate_open.get());
    });

    view! {
        <AsciiLotusGate open=gate_open set_open=set_gate_open />
        <AmbientBackdrop />
        <AsciiShaderCanvas mode=ascii_mode paused=shader_paused full_page=true />
        <ScrollProgress />
        <HeaderNav />
        <main id="main">
            <HeroSection
                ascii_mode=ascii_mode
                set_ascii_mode=set_ascii_mode
                ascii_paused=ascii_paused
                set_ascii_paused=set_ascii_paused
                set_gate_open=set_gate_open
            />
            <ResearchSection />
            <AboutSection />
            <ContactFooter />
        </main>
    }
}
