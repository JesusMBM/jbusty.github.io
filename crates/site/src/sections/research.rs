use crate::data::{self, FILTERS, PROJECTS, RESEARCH_GROUPS};
use crate::motion::{bind_card_spotlight, MotionPrefs};
use leptos::prelude::*;

#[component]
pub fn ResearchSection() -> impl IntoView {
    let (filter, set_filter) = signal("All");
    let motion = use_context::<MotionPrefs>();

    view! {
        <section id="work" class="research shell">
            <header class="section-head">
                <div>
                    <p class="eyebrow">"01 / Selected research"</p>
                    <h2>"Understand the systems you use."</h2>
                </div>
                <p>
                    "Nine visual guides and technical dossiers with everyday examples, clear explanations, and links to original evidence."
                </p>
            </header>
            <div class="filter-bar" role="tablist" aria-label="Filter research by topic">
                {FILTERS.iter().map(|tab| {
                    let tab = *tab;
                    view! {
                        <button
                            type="button"
                            role="tab"
                            aria-selected=move || if filter.get() == tab { "true" } else { "false" }
                            class="filter-tab"
                            class:active=move || filter.get() == tab
                            on:click=move |_| set_filter.set(tab)
                        >
                            <Show when=move || filter.get() == tab>
                                <span class="filter-pill"></span>
                            </Show>
                            <span class="filter-label">{tab}</span>
                        </button>
                    }
                }).collect_view()}
            </div>
            <div class="research-groups">
                {move || {
                    let active = filter.get();
                    RESEARCH_GROUPS
                        .iter()
                        .filter(|group| active == "All" || group.key == active)
                        .map(|group| {
                            let items: Vec<_> = PROJECTS
                                .iter()
                                .copied()
                                .filter(|project| project.category == group.key)
                                .collect();
                            let count = items.len();
                            let range = group.range;
                            let label = group.label;
                            view! {
                                <div class="research-group">
                                    <div class="research-group-head">
                                        <h3 class="research-group-title">{label}</h3>
                                        <span class="research-group-meta">
                                            {format!("{range} \u{00b7} {count} guides")}
                                        </span>
                                    </div>
                                    <div class="research-grid">
                                        {items.into_iter().map(|project| {
                                            let featured = data::featured(&project, active);
                                            let class_name = if featured {
                                                "research-card featured"
                                            } else {
                                                "research-card"
                                            };
                                            let tools = project.tools.iter().take(4).copied();
                                            view! {
                                                <a
                                                    class=class_name
                                                    href=project.url
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    on:pointermove=move |event: web_sys::PointerEvent| {
                                                        let fine = motion.is_some_and(|prefs| prefs.fine_pointer.get_untracked());
                                                        if fine {
                                                            bind_card_spotlight(event);
                                                        }
                                                    }
                                                >
                                                    <div class="card-meta">
                                                        <span>{format!("{} / {}", project.number, project.kind)}</span>
                                                        <span class="card-arrow" aria-hidden="true">"\u{2197}"</span>
                                                    </div>
                                                    <div>
                                                        <h3>{project.title}</h3>
                                                        <p>{project.description}</p>
                                                        <div class="card-tags">
                                                            {tools.map(|tool| view! {
                                                                <span class="card-tag">{tool}</span>
                                                            }).collect_view()}
                                                        </div>
                                                    </div>
                                                    <div class="card-bottom">
                                                        <span>{project.status}</span>
                                                        <span>
                                                            "Read research"
                                                            <span class="sr-only">" (opens in a new tab)"</span>
                                                            " "
                                                            <span aria-hidden="true">"\u{2197}"</span>
                                                        </span>
                                                    </div>
                                                </a>
                                            }
                                        }).collect_view()}
                                    </div>
                                </div>
                            }
                        })
                        .collect_view()
                }}
            </div>
        </section>
    }
}
