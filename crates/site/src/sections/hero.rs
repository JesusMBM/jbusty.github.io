use crate::data::{self, ASCII_MODES, LINKEDIN, SNAPSHOT};
use crate::motion::{AsciiScramble, Magnetic, MotionPrefs};
use leptos::prelude::*;

fn prefs() -> Option<MotionPrefs> {
    use_context::<MotionPrefs>()
}

#[component]
pub fn HeroSection(
    ascii_mode: ReadSignal<&'static str>,
    set_ascii_mode: WriteSignal<&'static str>,
    ascii_paused: ReadSignal<bool>,
    set_ascii_paused: WriteSignal<bool>,
    set_gate_open: WriteSignal<bool>,
) -> impl IntoView {
    let motion = prefs();

    let on_spot = move |event: web_sys::PointerEvent| {
        let fine = motion.is_some_and(|prefs| prefs.fine_pointer.get_untracked());
        if !fine {
            return;
        }
        crate::motion::bind_card_spotlight(event);
    };

    view! {
        <div class="hero-stage">
            <section class="hero shell" id="top">
                <div class="hero-content">
                    <p class="eyebrow">
                        <span class="status-dot" aria-hidden="true"></span>
                        <AsciiScramble text=data::EYEBROW />
                    </p>
                    <h1 class="hero-title">
                        <span style="display:inline-block">"AI"</span>
                        " "
                        <span style="display:inline-block">"systems,"</span>
                        " "
                        <br/>
                        <span>
                            <span style="display:inline-block">"examined"</span>
                            " "
                            <span style="display:inline-block">"closely."</span>
                        </span>
                    </h1>
                    <p class="hero-description">
                        "Cybersecurity Analyst at Textron Aviation building AI security automation, CVE intelligence pipelines, and clear research on how AI systems work and fail."
                    </p>
                    <div class="hero-actions">
                        <Magnetic>
                            <a class="button primary" href="#work">
                                "Explore research "
                                <span aria-hidden="true">"\u{2193}"</span>
                            </a>
                        </Magnetic>
                        <Magnetic>
                            <a class="button ghost" href=LINKEDIN target="_blank" rel="noreferrer">
                                "LinkedIn "
                                <span aria-hidden="true">"\u{2197}"</span>
                            </a>
                        </Magnetic>
                        <Magnetic>
                            <a class="button ghost" href="#contact">"Get in touch"</a>
                        </Magnetic>
                    </div>
                    <dl class="hero-proof" aria-label="Role and credential highlights">
                        <div>
                            <dt>"Textron Aviation"</dt>
                            <dd>"Cybersecurity Analyst"</dd>
                        </div>
                        <div>
                            <dt>"09 Guides"</dt>
                            <dd>"AI & Security Research"</dd>
                        </div>
                        <div>
                            <dt>"CC \u{00b7} CySA+"</dt>
                            <dd>"ISC2 & CompTIA"</dd>
                        </div>
                    </dl>
                </div>
                <figure class="system-map resume-snapshot" on:pointermove=on_spot>
                    <figcaption class="snapshot-head">
                        <span class="status-badge">
                            <span class="status-badge-dot" aria-hidden="true"></span>
                            "At a glance"
                        </span>
                        <a class="snapshot-link" href=LINKEDIN target="_blank" rel="noreferrer">
                            "linkedin.com/in/jesus-bm \u{2197}"
                        </a>
                    </figcaption>
                    <ul class="snapshot-list">
                        {SNAPSHOT.iter().map(|item| {
                            let work_link = item.work_link;
                            view! {
                                <li class="snapshot-item">
                                    <span class="snapshot-tag">{item.tag}</span>
                                    <p class="snapshot-title">{item.title}</p>
                                    <p class="snapshot-summary">
                                        {item.summary}
                                        {work_link.then(|| view! {
                                            " "
                                            <a class="scenario-link" href="#work">"Browse all 09 \u{2192}"</a>
                                        })}
                                    </p>
                                </li>
                            }
                        }).collect_view()}
                    </ul>
                    <div class="snapshot-foot">
                        <span>"Wichita, KS \u{00b7} English & Spanish"</span>
                        <a class="scenario-link" href="#about">"Full experience \u{2193}"</a>
                    </div>
                </figure>
                <div class="hero-baseline">
                    <span>"AI systems / AI security / Cybersecurity"</span>
                    <div class="ascii-hud segmented-control" role="group" aria-label="Background atmosphere controls">
                        <span class="ascii-hud-tag" aria-hidden="true">"BG://"</span>
                        {ASCII_MODES.iter().map(|(id, label)| {
                            let id = *id;
                            let label = *label;
                            view! {
                                <button
                                    type="button"
                                    class="ascii-hud-btn"
                                    class:active=move || ascii_mode.get() == id
                                    aria-pressed=move || if ascii_mode.get() == id { "true" } else { "false" }
                                    on:click=move |_| set_ascii_mode.set(id)
                                >
                                    <Show when=move || {
                                        let reduced = motion.is_some_and(|prefs| prefs.reduced.get());
                                        ascii_mode.get() == id && !reduced
                                    }>
                                        <span class="segment-pill"></span>
                                    </Show>
                                    <span class="segment-label">{label}</span>
                                </button>
                            }
                        }).collect_view()}
                        <button
                            type="button"
                            class="ascii-hud-btn ascii-hud-pause"
                            aria-pressed=move || if ascii_paused.get() { "true" } else { "false" }
                            disabled=move || motion.is_some_and(|prefs| prefs.reduced.get())
                            on:click=move |_| {
                                if motion.is_some_and(|prefs| prefs.reduced.get_untracked()) {
                                    return;
                                }
                                set_ascii_paused.update(|paused| *paused = !*paused);
                            }
                        >
                            {move || {
                                let reduced = motion.is_some_and(|prefs| prefs.reduced.get());
                                if ascii_paused.get() || reduced {
                                    "Play"
                                } else {
                                    "Pause"
                                }
                            }}
                        </button>
                        <button
                            type="button"
                            class="ascii-hud-btn ascii-hud-lotus"
                            on:click=move |_| set_gate_open.set(true)
                        >
                            "\u{2726} Lotus"
                        </button>
                    </div>
                    <span>"Wichita, Kansas"</span>
                </div>
            </section>
        </div>
    }
}

