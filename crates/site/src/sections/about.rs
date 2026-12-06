use crate::data::{DEVELOPMENT_SKILLS, EXPERIENCE, LINKEDIN, SECURITY_SKILLS};
use leptos::prelude::*;

#[component]
pub fn AboutSection() -> impl IntoView {
    view! {
        <section id="about" class="about shell">
            <div class="about-lead">
                <p class="eyebrow">"02 / About"</p>
                <h2>
                    "Curiosity, with "
                    <br/>
                    "a security mindset."
                </h2>
            </div>
            <div class="about-body">
                <p class="intro">
                    "I\u{2019}m Jesus Bustillos-Molina, a Cybersecurity Analyst at Textron Aviation in Wichita, KS. I build AI-assisted security tools for configuration reviews and vulnerability prioritization, and write open research guides."
                </p>
                <dl class="credentials">
                    <div class="credential-item">
                        <dt>"Education"</dt>
                        <dd>
                            "M.S. Cybersecurity & Information Assurance, Western Governors University (in progress) \u{00b7} B.S. Management Information Systems & Data Analytics Certificate, Kansas State University"
                        </dd>
                    </div>
                    <div class="credential-item">
                        <dt>"Certifications"</dt>
                        <dd>"ISC2 Certified in Cybersecurity (CC) \u{00b7} CompTIA CySA+"</dd>
                    </div>
                    <div class="credential-item">
                        <dt>"Languages & Links"</dt>
                        <dd>
                            "English & Spanish \u{00b7} "
                            <a href=LINKEDIN target="_blank" rel="noopener noreferrer" class="credential-link">
                                "LinkedIn \u{2197}"
                            </a>
                        </dd>
                    </div>
                </dl>
            </div>
            <div class="about-experience">
                <p class="eyebrow experience-eyebrow">"Experience & Selected Builds"</p>
                <ul class="experience-list">
                    {EXPERIENCE.iter().map(|entry| view! {
                        <li class="experience-item">
                            <div class="experience-meta">
                                <time datetime=entry.range>{entry.range}</time>
                                <p class="experience-role">{entry.role}</p>
                            </div>
                            <div class="experience-body">
                                <ul class="experience-bullets">
                                    {entry.bullets.iter().map(|bullet| view! {
                                        <li>{*bullet}</li>
                                    }).collect_view()}
                                </ul>
                                <div class="tag-row" aria-label="Technologies">
                                    {entry.tags.iter().map(|tag| view! {
                                        <span class="tag-pill">{*tag}</span>
                                    }).collect_view()}
                                </div>
                            </div>
                        </li>
                    }).collect_view()}
                </ul>
            </div>
            <div class="about-skills">
                <p class="eyebrow skills-eyebrow">"Technical Skills"</p>
                <div class="skills-grid">
                    <div class="skill-group">
                        <h3>"Security"</h3>
                        <div class="tag-row">
                            {SECURITY_SKILLS.iter().map(|skill| view! {
                                <span class="tag-pill">{*skill}</span>
                            }).collect_view()}
                        </div>
                    </div>
                    <div class="skill-group">
                        <h3>"Development"</h3>
                        <div class="tag-row">
                            {DEVELOPMENT_SKILLS.iter().map(|skill| view! {
                                <span class="tag-pill">{*skill}</span>
                            }).collect_view()}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    }
}
