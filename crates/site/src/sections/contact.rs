use crate::data::{self, EMAIL, GITHUB, LINKEDIN};
use crate::motion::Magnetic;
use leptos::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;

fn copy_email(set_copied: WriteSignal<bool>) {
    let Some(window) = web_sys::window() else {
        set_copied.set(false);
        return;
    };
    let clipboard = window.navigator().clipboard();
    let promise = clipboard.write_text(EMAIL);
    let on_ok = Closure::once(move |_: wasm_bindgen::JsValue| {
        set_copied.set(true);
        let clear = Closure::once(move || set_copied.set(false));
        if let Some(window) = web_sys::window() {
            let _ = window.set_timeout_with_callback_and_timeout_and_arguments_0(
                clear.as_ref().unchecked_ref(),
                2200,
            );
        }
        clear.forget();
    });
    let on_err = Closure::once(move |_: wasm_bindgen::JsValue| {
        set_copied.set(false);
    });
    let _ = promise.then(&on_ok);
    let _ = promise.catch(&on_err);
    on_ok.forget();
    on_err.forget();
}

#[component]
pub fn ContactFooter() -> impl IntoView {
    let (copied, set_copied) = signal(false);
    let year = data::copyright_year();
    let mailto = format!("mailto:{EMAIL}");

    view! {
        <section id="contact" class="contact shell">
            <div class="contact-shell">
                <p class="eyebrow">"03 / Contact"</p>
                <div class="contact-top">
                    <h2>
                        "Something worth "
                        <br/>
                        "figuring out?"
                    </h2>
                    <div class="contact-actions">
                        <Magnetic>
                            <a class="button primary" href=mailto>
                                "Email me "
                                <span aria-hidden="true">"\u{2197}"</span>
                            </a>
                        </Magnetic>
                        <Magnetic>
                            <a class="button ghost" href=LINKEDIN target="_blank" rel="noreferrer">
                                "LinkedIn "
                                <span aria-hidden="true">"\u{2197}"</span>
                            </a>
                        </Magnetic>
                        <Magnetic>
                            <button type="button" class="button ghost" on:click=move |_| copy_email(set_copied)>
                                {move || if copied.get() { "Email copied \u{2713}" } else { "Copy email" }}
                            </button>
                        </Magnetic>
                    </div>
                </div>
                <p>"AI tools, practical security questions, and explanations that people can use."</p>
            </div>
            <footer class="site-footer">
                <span>{format!("\u{00a9} {year} Jesus Bustillos-Molina")}</span>
                <div class="footer-links">
                    <a href=GITHUB target="_blank" rel="noreferrer">"GitHub \u{2197}"</a>
                    <a href=LINKEDIN target="_blank" rel="noreferrer">"LinkedIn \u{2197}"</a>
                    <a href="#top">"Back to top \u{2191}"</a>
                </div>
            </footer>
        </section>
    }
}
