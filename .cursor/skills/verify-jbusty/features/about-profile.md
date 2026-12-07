# About / profile

Section #about ("02 / About", "Curiosity, with a security mindset.") is the profile: intro, credentials, an experience list, and technical skills. Its only link is LinkedIn.

## Sub-features

- `about-heading` is #about eyebrow "02 / About" and h2 "Curiosity, with a security mindset."
- `about-intro` begins "I’m Jesus Bustillos-Molina, a Cybersecurity Analyst at Textron Aviation in Wichita, KS."
- `about-credentials` is .credentials: Education (WGU M.S. Cybersecurity & Information Assurance in progress; Kansas State University B.S. Management Information Systems), Certifications (ISC2 Certified in Cybersecurity (CC) · CompTIA CySA+), Languages & Links (English & Spanish, LinkedIn ↗).
- `about-experience` is "Experience & Selected Builds": Cybersecurity Analyst · Textron Aviation (Jun 2025 – Present), Information Systems Security Analyst Intern · Textron Aviation (Summer 2024), LNB Airlines · Scheduling Assistant project.
- `about-skills` is "Technical Skills" with h3 Security and Development.

## How to get to it (user POV)

- Choose About in the primary nav or "Full experience ↓" in the hero (#about).
- Load https://jesusmbm.github.io/jbusty.github.io/#about directly.
- Scroll past the research cards.

## Driving it with control-jbusty

Preconditions:

- node control-jbusty.mjs doctor reports ok true.

- **Reach the section.** Run `node control-jbusty.mjs goto --url '#about' --path /tmp/verify-jbusty-evidence/about.png`. JSON found is true, id is about.
- **Snapshot profile copy.** Run `node control-jbusty.mjs snapshot --path /tmp/verify-jbusty-evidence/about.html`. The HTML contains "02 / About", "a security mindset", "Textron Aviation", "Kansas State University", "Western Governors University", "ISC2 Certified in Cybersecurity (CC)", "CompTIA CySA+"; EYEBROWS include "Experience & Selected Builds" and "Technical Skills"; HEADINGS include h3 Security and Development.
- **Proof.** Screenshot plus dump-dom show #about identity.
- **No outbound.** Do not follow LinkedIn. Do not click live.

## Gotchas

- The 2026-11-29 redesign replaced capabilities Build / Check / Protect / Investigate with Experience and Technical Skills. Do not report those four h3s missing.
- Legacy src/components/About.jsx and src/sections/AboutSection.jsx are not built. The live section is crates/site/src/sections/about.rs (copy lists EXPERIENCE, SECURITY_SKILLS, DEVELOPMENT_SKILLS in crates/site/src/data.rs).
- The intro uses a typographic apostrophe (I’m). Prefer ASCII-stable strings such as Textron Aviation and Kansas State University.
- The h2 contains a <br>; match "a security mindset" rather than the full heading in raw HTML.
- Quote `--url '#about'`. Unquoted `#about` is a shell comment.
