use crate::data::{NAV_LINKS, SECTION_IDS};
use leptos::prelude::*;
use send_wrapper::SendWrapper;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

struct SectionWatch {
    observer: web_sys::IntersectionObserver,
    _callback: Closure<dyn FnMut(js_sys::Array, web_sys::IntersectionObserver)>,
}

impl Drop for SectionWatch {
    fn drop(&mut self) {
        self.observer.disconnect();
    }
}

fn attach_section_watch(set_active: WriteSignal<&'static str>) -> Option<SectionWatch> {
    let document = web_sys::window()?.document()?;
    let nodes: Vec<web_sys::Element> = SECTION_IDS
        .into_iter()
        .filter_map(|id| document.get_element_by_id(id))
        .collect();
    if nodes.len() != SECTION_IDS.len() {
        return None;
    }

    let callback = Closure::<dyn FnMut(js_sys::Array, web_sys::IntersectionObserver)>::new(
        move |entries: js_sys::Array, _observer| {
            let mut best_ratio = -1.0;
            let mut best_id: Option<&'static str> = None;
            for entry in entries.iter() {
                let Ok(entry) = entry.dyn_into::<web_sys::IntersectionObserverEntry>() else {
                    continue;
                };
                if !entry.is_intersecting() {
                    continue;
                }
                let ratio = entry.intersection_ratio();
                if ratio < best_ratio {
                    continue;
                }
                let id = entry.target().id();
                let id = match id.as_str() {
                    "top" => "top",
                    "work" => "work",
                    "about" => "about",
                    "contact" => "contact",
                    _ => continue,
                };
                best_ratio = ratio;
                best_id = Some(id);
            }
            if let Some(id) = best_id {
                set_active.set(id);
            }
        },
    );

    let options = web_sys::IntersectionObserverInit::new();
    options.set_root_margin("-28% 0px -62% 0px");
    let thresholds = js_sys::Array::new();
    for value in [0.0_f64, 0.25, 0.5, 1.0] {
        thresholds.push(&wasm_bindgen::JsValue::from_f64(value));
    }
    options.set_threshold(thresholds.as_ref());

    let observer = web_sys::IntersectionObserver::new_with_options(
        callback.as_ref().unchecked_ref(),
        &options,
    )
    .ok()?;
    for node in &nodes {
        observer.observe(node);
    }
    Some(SectionWatch {
        observer,
        _callback: callback,
    })
}

#[component]
pub fn HeaderNav() -> impl IntoView {
    let header_ref = NodeRef::<leptos::html::Header>::new();
    let menu_button = NodeRef::<leptos::html::Button>::new();
    let (scrolled, set_scrolled) = signal(false);
    let (menu_open, set_menu_open) = signal(false);
    let (active, set_active) = signal("top");

    if let Some(window) = web_sys::window() {
        if let Ok(y) = window.scroll_y() {
            set_scrolled.set(y > 12.0);
        }
    }

    let on_scroll = Closure::<dyn FnMut()>::new(move || {
        let Some(window) = web_sys::window() else {
            return;
        };
        let Ok(y) = window.scroll_y() else {
            return;
        };
        let next = if scrolled.get_untracked() {
            y > 16.0
        } else {
            y > 48.0
        };
        if next != scrolled.get_untracked() {
            set_scrolled.set(next);
        }
    });

    if let Some(window) = web_sys::window() {
        let target: &web_sys::EventTarget = window.as_ref();
        let options = web_sys::AddEventListenerOptions::new();
        options.set_passive(true);
        let _ = target.add_event_listener_with_callback_and_add_event_listener_options(
            "scroll",
            on_scroll.as_ref().unchecked_ref(),
            &options,
        );
        let keep = SendWrapper::new((window, on_scroll));
        on_cleanup(move || {
            let (window, on_scroll) = &*keep;
            let target: &web_sys::EventTarget = window.as_ref();
            let _ = target.remove_event_listener_with_callback("scroll", on_scroll.as_ref().unchecked_ref());
        });
    }

    Effect::new(move |_| {
        let slot = std::rc::Rc::new(std::cell::RefCell::new(None::<SectionWatch>));
        let slot_raf = slot.clone();
        let raf = Closure::<dyn FnMut(f64)>::new(move |_time| {
            if slot_raf.borrow().is_some() {
                return;
            }
            if let Some(watch) = attach_section_watch(set_active) {
                *slot_raf.borrow_mut() = Some(watch);
            }
        });
        if let Some(window) = web_sys::window() {
            let _ = window.request_animation_frame(raf.as_ref().unchecked_ref());
        }
        let slot = SendWrapper::new(slot);
        let raf = SendWrapper::new(raf);
        on_cleanup(move || {
            slot.borrow_mut().take();
            drop(raf);
        });
    });

    Effect::new(move |_| {
        if !menu_open.get() {
            return;
        }

        let on_pointer = Closure::<dyn FnMut(web_sys::Event)>::new(move |event: web_sys::Event| {
            let Some(header) = header_ref.get() else {
                return;
            };
            let Some(target) = event.target() else {
                return;
            };
            let Some(node) = target.dyn_ref::<web_sys::Node>() else {
                return;
            };
            if !header.contains(Some(node)) {
                set_menu_open.set(false);
            }
        });

        let on_key = Closure::<dyn FnMut(web_sys::Event)>::new(move |event: web_sys::Event| {
            let Ok(key_event) = event.dyn_into::<web_sys::KeyboardEvent>() else {
                return;
            };
            if key_event.key() != "Escape" {
                return;
            }
            key_event.prevent_default();
            set_menu_open.set(false);
            if let Some(button) = menu_button.get() {
                let _ = button.focus();
            }
        });

        if let Some(document) = web_sys::window().and_then(|window| window.document()) {
            let target: &web_sys::EventTarget = document.as_ref();
            let _ = target.add_event_listener_with_callback("pointerdown", on_pointer.as_ref().unchecked_ref());
            let _ = target.add_event_listener_with_callback("keydown", on_key.as_ref().unchecked_ref());
            let keep = SendWrapper::new((on_pointer, on_key));
            on_cleanup(move || {
                let Some(document) = web_sys::window().and_then(|window| window.document()) else {
                    return;
                };
                let (on_pointer, on_key) = &*keep;
                let target: &web_sys::EventTarget = document.as_ref();
                let _ = target.remove_event_listener_with_callback("pointerdown", on_pointer.as_ref().unchecked_ref());
                let _ = target.remove_event_listener_with_callback("keydown", on_key.as_ref().unchecked_ref());
            });
        }
    });

    Effect::new(move |_| {
        let Some(window) = web_sys::window() else {
            return;
        };
        let Ok(Some(list)) = window.match_media("(min-width: 641px)") else {
            return;
        };
        if list.matches() {
            set_menu_open.set(false);
        }
        let on_change = Closure::<dyn FnMut(web_sys::Event)>::new(move |event: web_sys::Event| {
            let Some(target) = event.current_target() else {
                return;
            };
            let Ok(media) = target.dyn_into::<web_sys::MediaQueryList>() else {
                return;
            };
            if media.matches() {
                set_menu_open.set(false);
            }
        });
        let target: &web_sys::EventTarget = list.unchecked_ref();
        let _ = target.add_event_listener_with_callback("change", on_change.as_ref().unchecked_ref());
        let keep = SendWrapper::new((list, on_change));
        on_cleanup(move || {
            let (list, on_change) = &*keep;
            let target: &web_sys::EventTarget = list.unchecked_ref();
            let _ = target.remove_event_listener_with_callback("change", on_change.as_ref().unchecked_ref());
        });
    });

    let on_escape = move |event: web_sys::KeyboardEvent| {
        if event.key() != "Escape" || !menu_open.get_untracked() {
            return;
        }
        event.prevent_default();
        set_menu_open.set(false);
        if let Some(button) = menu_button.get() {
            let _ = button.focus();
        }
    };

    view! {
        <a class="skip-link" href="#main">"Skip to content"</a>
        <header
            node_ref=header_ref
            class="site-nav"
            class:scrolled=move || scrolled.get()
            on:keydown=on_escape
        >
            <a class="wordmark" href="#top" aria-label="Jesus Bustillos-Molina home">
                "JBM"
                <span>" / "</span>
                <span class="wordmark-caption">"Independent research"</span>
            </a>
            <button
                node_ref=menu_button
                type="button"
                class="menu-button"
                aria-expanded=move || if menu_open.get() { "true" } else { "false" }
                aria-controls="navigation"
                on:click=move |_| set_menu_open.update(|open| *open = !*open)
            >
                {move || if menu_open.get() { "Close" } else { "Menu" }}
            </button>
            <nav
                id="navigation"
                class="navigation"
                class:open=move || menu_open.get()
                aria-label="Primary"
            >
                {NAV_LINKS.iter().map(|link| {
                    let id = link.id;
                    let href = link.href;
                    let label = link.label;
                    let marked = link.marked;
                    view! {
                        <a
                            class="nav-link"
                            class:active=move || active.get() == id
                            href=href
                            aria-current=move || {
                                if active.get() == id {
                                    Some("page")
                                } else {
                                    None
                                }
                            }
                            on:click=move |_| set_menu_open.set(false)
                            style="isolation:isolate"
                        >
                            <Show when=move || active.get() == id>
                                <span class="nav-pill" aria-hidden="true"></span>
                            </Show>
                            <span class="nav-label" style="position:relative;z-index:1">
                                {label}
                                {marked.then(|| view! { <span aria-hidden="true">" \u{2197}"</span> })}
                            </span>
                        </a>
                    }
                }).collect_view()}
            </nav>
        </header>
    }
}
