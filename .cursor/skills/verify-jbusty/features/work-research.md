# Selected research

Section #work ("01 / Selected research", "Understand the systems you use.") lists nine research cards in three groups behind a filter bar. All nine open in a new tab and are same-origin on GitHub Pages: card 04 (decoys / Honeyquest) at an absolute /honeyquest/ URL, the rest under /jbusty.github.io/research/. Verification proves the live DOM contains all nine titles and hrefs; it does not open those tabs.

## Sub-features

- `work-heading` is #work eyebrow "01 / Selected research", h2 "Understand the systems you use.", intro "Nine visual guides and technical dossiers...".
- `work-filter` is div.filter-bar role tablist with tabs All / AI Security / AI Systems / Economics & Infrastructure (All active on load).
- `work-groups` are h3 "AI Security & Threat Intelligence" (01 – 05), "AI Systems & Architecture" (06 – 07), "Economics & Infrastructure" (08 – 09).
- `work-01` (featured) is "The rise of CVEs in correlation to AI (cyber) capabilities" to /jbusty.github.io/research/jbm-cve-ai-correlation/
- `work-02` is "When AI agents become cyber capabilities" to /jbusty.github.io/research/jbm-ai-cybersecurity-frontier/
- `work-03` is "When AI agents cross security boundaries" to /jbusty.github.io/research/jbm-agent-sandbox-review/
- `work-04` is "Can decoys mislead AI attackers?" to https://jesusmbm.github.io/jbusty.github.io/honeyquest/
- `work-05` is "How teams build safer software" to /jbusty.github.io/research/jbm-secure-sdlc/
- `work-06` is "How AI agents work" to /jbusty.github.io/research/jbm-agent-architecture/
- `work-07` is "What “open” means for an AI model" to /jbusty.github.io/research/jbm-open-models-explained/
- `work-08` is "What an AI agent actually costs" to /jbusty.github.io/research/jbm-harness-economics/
- `work-09` is "How satellite systems stay secure" to /jbusty.github.io/research/jbm-satellite-cyber/
- `card-anatomy` each a.research-card has card-meta "NN / type", an h3 title, a description, tags, a status label, and "Read research" with sr-only "(opens in a new tab)".

## How to get to it (user POV)

- Choose Research in the primary nav, Explore research, or "Browse all 09 →" in the hero (#work).
- Load https://jesusmbm.github.io/jbusty.github.io/#work directly (a hash URL skips the lotus intro).
- Scan the nine cards. Choosing a card or a filter tab would change state or open a new tab — do not do that during verification.

## Driving it with control-jbusty

Preconditions:

- node control-jbusty.mjs doctor reports ok true (research-cards found; researchCards.count 9, researchCards.missing []).
- Do not goto or otherwise navigate chrome to any research card URL.

- **Reach the section.** Run `node control-jbusty.mjs goto --url '#work' --path /tmp/verify-jbusty-evidence/work.png`. JSON found is true, id is work.
- **Snapshot the cards.** Observe all nine titles and hrefs. Run `node control-jbusty.mjs snapshot --path /tmp/verify-jbusty-evidence/work.html`. JSON ids includes work. The sibling work.extract.txt RESEARCH CARDS block lists each title -> exact href above with [target=_blank], in 01–09 order; EYEBROWS includes "01 / Selected research"; HEADINGS includes "h2: Understand the systems you use." and the three group h3s.
- **Proof.** All nine title+href pairs are present in that dump-dom. Research pages are not loaded. A hash screenshot may still show the hero (see Gotchas); dump-dom is the proof.
- **Refuse following a card.** Run `node control-jbusty.mjs goto --url 'https://jesusmbm.github.io/jbusty.github.io/research/jbm-agent-architecture/'`. JSON ok is false, error "refusing project-path navigation". Run `node control-jbusty.mjs click a.research-card`. JSON error is "click refused on live", exit 2.

## Gotchas

- The list was renumbered on 2026-11-29: the CVE dossier is now 01 and featured, Honeyquest is 04, satellites is 09. Older evidence with "08 before 07" or seven/eight cards is stale.
- RESEARCH_CARDS in control-jbusty.mjs mirrors PROJECTS in crates/site/src/data.rs (rendered by crates/site/src/sections/research.rs). When data.rs gains or drops a card, update that list; doctor checks the count against its length.
- Cards are no longer on Netlify. Any https://jbm-*.netlify.app href is pre-redesign identity and fails doctor (old-netlify-cards).
- Card hrefs other than 04 are root-relative (/jbusty.github.io/research/...) in dump-dom because data.rs hard-codes them with the /jbusty.github.io/ prefix (BASE); card 04 is a full https URL. Match the exact strings above.
- Card 07 title uses typographic quotes: What “open” means for an AI model. Assert that exact string.
- Only card 01 has class featured. It is still an a.research-card. Filtering to AI Systems or Economics removes the featured class; live verification never filters.
