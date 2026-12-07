# Hero and primary navigation

The live header and #top hero let a visitor skip to content, return home via the JBM wordmark, open the primary nav (a Menu button on narrow screens), and jump to Research, About, or Contact — with the redesigned hero (crates/site/src/sections/{header,hero}.rs) ("AI systems, examined closely.") and its "At a glance" resume card, behind a full-screen ASCII lotus intro on no-hash loads, not the unused hero component or the pre-redesign "I find the signal" hero.

## Sub-features

- `skip-link` moves to main#main via a.skip-link text "Skip to content".
- `wordmark-home` is a.wordmark href #top aria-label "Jesus Bustillos-Molina home" with visible text "JBM / Independent research" (caption hidden under 900px).
- `menu-button` is button.menu-button (aria-controls="navigation", aria-expanded, text Menu/Close); only displayed under 640px.
- `primary-nav` is nav#navigation aria-label "Primary" with Research #work, About #about, Contact #contact.
- `lotus-gate` is div.lotus-gate role dialog aria-label "Portfolio welcome screen": "Jesus Bustillos-Molina", "Enter portfolio →", "Skip intro ─┘". Visible only when the URL has no hash or #top (data::gate_starts_open in crates/site/src/data.rs; DOM built in crates/site/src/ascii/lotus.rs). It is always in dump-dom inside div.lotus-gate-host; otherwise it has aria-hidden="true" and display: none.
- `hero-copy` is section#top.hero: eyebrow "Jesus Bustillos-Molina · Cybersecurity & Applied AI", h1 "AI systems, examined closely.", description beginning "Cybersecurity Analyst at Textron Aviation".
- `hero-actions` are a.button.primary "Explore research ↓" href #work, "LinkedIn ↗" to https://www.linkedin.com/in/jesus-bm/, and "Get in touch" href #contact.
- `hero-proof` lists Textron Aviation / Cybersecurity Analyst, 09 Guides, CC · CySA+.
- `system-map` is figure.system-map.resume-snapshot "At a glance": LinkedIn link, current Textron role, CVE Intelligence Monitor, "9 Interactive AI & Security Dossiers" with "Browse all 09 →" (#work), and "Full experience ↓" (#about).
- `ascii-hud` is a segmented control ASCII / Stars / Folds / Dotted plus Pause and Lotus buttons (background modes; do not click on live).
- `hero-baseline` reads "AI systems / AI security / Cybersecurity" and "Wichita, Kansas".

## How to get to it (user POV)

- Load https://jesusmbm.github.io/jbusty.github.io/ (the first screen is the lotus intro; choose Enter portfolio or Skip intro to reach #top).
- Follow Skip to content.
- Choose the JBM wordmark to return to #top.
- Choose Research, About, or Contact in the header (on a phone, choose Menu first).
- Choose Explore research (#work) or Get in touch (#contact).

## Driving it with control-jbusty

Preconditions:

- Live Pages is the target. Do not start a local server.
- node control-jbusty.mjs doctor reports ok true.
- Evidence directory /tmp/verify-jbusty-evidence/ exists or will be created.

- **Confirm identity.** Load the live home. Run `node control-jbusty.mjs doctor`. JSON ok is true; title is "Jesus Bustillos-Molina — AI Systems / Cybersecurity"; markers.found includes skip-link, #main, #top, wordmark-aria-label, primary-nav, h1-examined-closely; markers.missing is []; there is no oldIdentity key.
- **Snapshot the home DOM.** Observe skip link, wordmark, nav, and hero copy. Run `node control-jbusty.mjs snapshot --path /tmp/verify-jbusty-evidence/hero-nav.html`. JSON ids includes main, navigation, top, work, about, contact. The extract shows `h1: AI systems, examined closely.`, links "Skip to content -> #main", "JBM / Independent research -> #top [Jesus Bustillos-Molina home]", "Research -> #work", "About -> #about", "Contact ↗ -> #contact", "Explore research ↓ -> #work", "Get in touch -> #contact". The HTML contains "At a glance", "lotus-gate", and "Wichita, Kansas".
- **Screenshot the intro.** Run `node control-jbusty.mjs screenshot --path /tmp/verify-jbusty-evidence/gate.png`. JSON bytes is greater than 0; the 1280x800 PNG shows the ASCII lotus, "Jesus Bustillos-Molina", and "Enter portfolio →", not a blank shell.
- **Screenshot the hero.** #top also opens the gate, so shoot through another hash. Run `node control-jbusty.mjs goto --url '#work' --path /tmp/verify-jbusty-evidence/hero-nav.png`. The PNG shows the header nav, the "AI systems," h1, and the "At a glance" card.
- **Jump to Research without activating controls.** A visitor chooses Research or Explore research. Run `node control-jbusty.mjs goto --url '#work' --path /tmp/verify-jbusty-evidence/hero-to-work.png`. JSON url ends with #work, id is work, found is true.
- **Skip to content.** Run `node control-jbusty.mjs goto --url '#main'`. JSON found is true for main.
- **Jump to About and Contact.** Run `node control-jbusty.mjs goto --url '#about'` and `node control-jbusty.mjs goto --url '#contact'`. Each JSON found is true.
- **Return home.** A visitor chooses the wordmark. Run `node control-jbusty.mjs goto --url '#top'`. JSON found is true for top.
- **Refuse live click.** A visitor would tap Menu. Run `node control-jbusty.mjs click .menu-button`. JSON ok is false, error is "click refused on live", exit code 2. Do not retry with a debugger protocol.

## Gotchas

- The legacy src/components/Hero.jsx and Nav.jsx (not built) use #hero and different copy; the pre-redesign App.jsx used #main-content, .brand, .menu-toggle, #nav-links and "I find the signal". Any of those in dump-dom is old identity and fails doctor.
- The skip link target is #main (not #main-content) and its text is "Skip to content" (not "Skip to main content").
- The h1 has a line break and a span: "AI systems,<br><span>examined closely.</span>". Assert on stripped text, not raw HTML.
- button.menu-button exists in the DOM at every width but is display:none above 640px; the 1280x800 screenshot shows inline nav. Activating it on live is refused.
- goto #work confirms the id is in the document; it does not prove scroll position. Pair with a screenshot named for the hash.
- Chrome dump-dom must be launched with --timeout=30000 and stderr captured to a file; discarding stderr has hung this environment.
- Unquoted `--url #work` is a shell comment and fails with --url requires a value. Quote it: `--url '#work'`, or pass `goto work`.
- A no-hash or #top load opens the lotus gate over the page. Any other hash (#work, #main, #about, #contact) skips it. The hero h1 animates in, so a hash screenshot may show it partly drawn; dump-dom is the proof of copy.
- The old system-map ("01 / How an AI agent works") and "I build and study AI agents" copy are gone since 2026-11-29.
- There is no Approach section anymore. Do not report it missing; doctor fails if id="approach" reappears.
