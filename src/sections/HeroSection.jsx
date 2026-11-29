import { Fragment } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO, Magnetic, SpotlightSurface } from '../motion/primitives'

const ASCII_MODES = [
  { id: 'wave', label: 'ASCII' },
  { id: 'stars', label: 'Stars' },
  { id: 'folds', label: 'Folds' },
  { id: 'dotted', label: 'Dotted' },
]

const SNAPSHOT_ITEMS = [
  {
    tag: 'NOW · JUN 2025 – PRESENT',
    title: 'Cybersecurity Analyst, Textron Aviation',
    summary:
      'Built a 7-agent Copilot Studio orchestrator across 135 application folders for NIST SP 800-171 and CMMC Level 2.',
  },
  {
    tag: 'AUTOMATION · PYTHON',
    title: 'CVE Intelligence Monitor',
    summary:
      'Correlates ~1,900 CVEs with internal assets, CISA KEV, EPSS, and 8 threat-intel sources to prioritize remediation.',
  },
  {
    tag: 'RESEARCH · OPEN ACCESS',
    title: '9 Interactive AI & Security Dossiers',
    summary:
      'Plain-English guides on CVE surges, agent architecture, sandboxes, and orbital security.',
    workLink: true,
  },
]

const rise = (reduced, delay) => ({
  initial: reduced ? false : { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.85, delay: reduced ? 0 : delay, ease: EASE_OUT_EXPO },
})

function TitleLine({ words, accent = false, reduced = false, delay = 0 }) {
  const line = words.map((word, index) => (
    <Fragment key={word}>
      {index > 0 ? ' ' : null}
      <motion.span
        style={{ display: 'inline-block', color: accent ? undefined : 'inherit' }}
        {...rise(reduced, delay + index * 0.06)}
      >
        {word}
      </motion.span>
    </Fragment>
  ))

  if (!accent) return line

  return <span>{line}</span>
}

function ResumeSnapshot() {
  return (
    <SpotlightSurface style={{ minWidth: 0, alignSelf: 'center' }}>
      <figure className="system-map resume-snapshot">
        <figcaption className="snapshot-head">
          <span className="status-badge">
            <span className="status-badge-dot" aria-hidden="true" />
            At a glance
          </span>
          <a
            className="snapshot-link"
            href="https://www.linkedin.com/in/jesus-bm/"
            target="_blank"
            rel="noreferrer"
          >
            linkedin.com/in/jesus-bm ↗
          </a>
        </figcaption>
        <ul className="snapshot-list">
          {SNAPSHOT_ITEMS.map((item) => (
            <li key={item.tag} className="snapshot-item">
              <span className="snapshot-tag">{item.tag}</span>
              <p className="snapshot-title">{item.title}</p>
              <p className="snapshot-summary">
                {item.summary}
                {item.workLink ? (
                  <>
                    {' '}
                    <a className="scenario-link" href="#work">
                      Browse all 09 →
                    </a>
                  </>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
        <div className="snapshot-foot">
          <span>Wichita, KS · English & Spanish</span>
          <a className="scenario-link" href="#about">
            Full experience ↓
          </a>
        </div>
      </figure>
    </SpotlightSurface>
  )
}

export default function HeroSection({
  asciiMode = 'wave',
  setAsciiMode,
  asciiPaused = false,
  setAsciiPaused,
  onReplayLotus,
}) {
  const reduced = useReducedMotion() === true

  return (
    <div className="hero-stage">
      <section className="hero shell" id="top">
        <div className="hero-content">
          <motion.p className="eyebrow" {...rise(reduced, 0)}>
            <span className="status-dot" aria-hidden="true" />
            <AsciiScramble text="Jesus Bustillos-Molina · Cybersecurity & Applied AI" />
          </motion.p>
          <h1 className="hero-title">
            <TitleLine words={['AI', 'systems,']} reduced={reduced} delay={0.08} />
            <br />
            <TitleLine words={['examined', 'closely.']} accent reduced={reduced} delay={0.18} />
          </h1>
          <motion.p className="hero-description" {...rise(reduced, 0.32)}>
            Cybersecurity Analyst at Textron Aviation building AI security automation, CVE intelligence
            pipelines, and clear research on how AI systems work and fail.
          </motion.p>
          <motion.div className="hero-actions" {...rise(reduced, 0.42)}>
            <Magnetic>
              <a className="button primary" href="#work">
                Explore research <span aria-hidden="true">↓</span>
              </a>
            </Magnetic>
            <Magnetic>
              <a
                className="button ghost"
                href="https://www.linkedin.com/in/jesus-bm/"
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
            </Magnetic>
            <Magnetic>
              <a className="button ghost" href="#contact">
                Get in touch
              </a>
            </Magnetic>
          </motion.div>
          <motion.dl className="hero-proof" {...rise(reduced, 0.5)} aria-label="Role and credential highlights">
            <div>
              <dt>Textron Aviation</dt>
              <dd>Cybersecurity Analyst</dd>
            </div>
            <div>
              <dt>09 Guides</dt>
              <dd>AI &amp; Security Research</dd>
            </div>
            <div>
              <dt>CC · CySA+</dt>
              <dd>ISC2 &amp; CompTIA</dd>
            </div>
          </motion.dl>
        </div>
        <ResumeSnapshot />
        <div className="hero-baseline">
          <span>AI systems / AI security / Cybersecurity</span>
          <div className="ascii-hud segmented-control" role="group" aria-label="Background atmosphere controls">
            <span className="ascii-hud-tag" aria-hidden="true">
              BG://
            </span>
            {ASCII_MODES.map((item) => {
              const selected = asciiMode === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={selected ? 'ascii-hud-btn active' : 'ascii-hud-btn'}
                  aria-pressed={selected}
                  onClick={() => setAsciiMode(item.id)}
                >
                  {selected && !reduced ? (
                    <motion.span
                      className="segment-pill"
                      layoutId="bg-segment-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    />
                  ) : null}
                  <span className="segment-label">{item.label}</span>
                </button>
              )
            })}
            <button
              type="button"
              className="ascii-hud-btn ascii-hud-pause"
              aria-pressed={asciiPaused}
              disabled={reduced}
              onClick={() => setAsciiPaused((value) => !value)}
            >
              {asciiPaused || reduced ? 'Play' : 'Pause'}
            </button>
            {onReplayLotus ? (
              <button type="button" className="ascii-hud-btn ascii-hud-lotus" onClick={onReplayLotus}>
                ✦ Lotus
              </button>
            ) : null}
          </div>
          <span>Wichita, Kansas</span>
        </div>
      </section>
    </div>
  )
}