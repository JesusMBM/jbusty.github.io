import { Fragment, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO, Magnetic, SpotlightSurface } from '../motion/primitives'
import AsciiShaderCanvas from '../components/AsciiShaderCanvas'

const ASCII_MODES = [
  { id: 'wave', label: 'Wave' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'signal', label: 'Signal' },
]

const NODE = [
  { id: 'information', className: 'system-node system-context', name: 'Information' },
  { id: 'agent', className: 'system-node system-loop', name: 'AI agent' },
  { id: 'tools', className: 'system-node system-tools', name: 'Tools' },
  { id: 'checks', className: 'system-node system-evaluation', name: 'Checks' },
]

const guideUrl = (slug) => `${import.meta.env.BASE_URL}research/${slug}/`

function scenarioSteps(rows) {
  return rows.map((row, index) => ({ ...NODE[index], ...row }))
}

const SCENARIOS = [
  {
    id: 'cve',
    tab: 'CVE & ARTEX',
    caption: '01 / CVE surge vs. AI',
    pill: 'Live data: "36,962 CVEs in Q3 2026"',
    url: guideUrl('jbm-cve-ai-correlation'),
    steps: scenarioSteps([
      {
        kicker: '01 · Surge',
        example: 'CVEs jumped +215% YoY to 36,962 in Q3 2026',
        detail:
          'AI-driven vulnerability discovery & requests pushed 2026 YTD past 72,800 CVEs in three quarters.',
      },
      {
        kicker: '02 · ARTEX',
        example: 'Autonomous pentest agents reach access in <3 hrs',
        detail:
          'Frameworks like ARTEX turn plain-English goals into automated web, API, and network attacks.',
      },
      {
        kicker: '03 · Jailbreaks',
        example: 'APTs bypass guardrails with personas & open models',
        detail:
          'Google GTIG, Microsoft, and OpenAI track actors reframing prompts or using weakly guarded models.',
      },
      {
        kicker: '04 · Patch gap',
        example: '−7 day exploit speed vs. 43-day enterprise patch',
        detail:
          'Mandiant reports exploitation often begins a week before a patch even exists—closing the window takes layered defense.',
      },
    ]),
  },
  {
    id: 'agents',
    tab: 'AI Agents',
    caption: '02 / How an AI agent works',
    pill: 'Example: "Find a flight under $400"',
    url: guideUrl('jbm-agent-architecture'),
    steps: scenarioSteps([
      {
        kicker: '01 · You ask',
        example: 'Find a flight to Denver under $400',
        detail: 'The agent starts with your goal and only the context you share—nothing more.',
      },
      {
        kicker: '02 · It plans',
        example: 'Search flights → compare prices → pick best',
        detail:
          'Instead of guessing one answer, the AI breaks your goal into small steps and checks each result.',
      },
      {
        kicker: '03 · It uses tools',
        example: 'Checks airline prices (cannot buy without you)',
        detail:
          'Software guardrails decide which tools it can touch—like reading prices without access to your credit card.',
      },
      {
        kicker: '04 · Safety check',
        example: '$340 found ✓ · Asks you before booking ✓',
        detail: 'Before any real-world action happens, automated checks or a human approve the result.',
      },
    ]),
  },
  {
    id: 'sandbox',
    tab: 'Sandbox',
    caption: '03 / Security boundaries',
    pill: 'Example: "AI coding inside a locked box"',
    url: guideUrl('jbm-agent-sandbox-review'),
    steps: scenarioSteps([
      {
        kicker: '01 · Scoped task',
        example: 'Fix a bug inside one project folder',
        detail:
          'The agent only receives the files needed for the task, not your whole laptop or company network.',
      },
      {
        kicker: '02 · Attempts action',
        example: 'Tries to run tests and fetch a remote URL',
        detail: 'Even well-meaning agents can attempt risky commands when improvising a fix.',
      },
      {
        kicker: '03 · Sandbox wall',
        example: 'Local tests allowed ✓ · External upload blocked ✕',
        detail:
          'Hard technical isolation—not polite prompt rules—stops unauthorized network or file access.',
      },
      {
        kicker: '04 · Audit log',
        example: 'Every tool call recorded & reviewed ✓',
        detail:
          'Immutable logs let defenders verify what happened instead of trusting the model\'s summary.',
      },
    ]),
  },
  {
    id: 'satellites',
    tab: 'Satellites',
    caption: '04 / Space systems security',
    pill: 'Example: "Signal from phone to orbit"',
    url: guideUrl('jbm-satellite-cyber'),
    steps: scenarioSteps([
      {
        kicker: '01 · User link',
        example: 'Your device sends an encrypted request',
        detail:
          'Security starts before the signal leaves the ground—weak terminals are an easy entry point.',
      },
      {
        kicker: '02 · Ground station',
        example: 'Ground antennas verify identity & route commands',
        detail: 'Ground stations are high-value targets where attackers try to hijack control links.',
      },
      {
        kicker: '03 · Orbit relay',
        example: 'Satellite checks signatures before acting',
        detail:
          'Signed, encrypted radio links prevent spoofing or jamming from redirecting orbital hardware.',
      },
      {
        kicker: '04 · Telemetry',
        example: 'Continuous health & anomaly checks ✓',
        detail:
          'Operators monitor telemetry continuously because you can\'t walk up and reboot a satellite in orbit.',
      },
    ]),
  },
]

const STEP_MS = 2400
const LAST_STEP = NODE.length - 1

const fade = (reduced) => ({
  initial: reduced ? false : { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: reduced ? undefined : { opacity: 0, y: -8 },
  transition: { duration: 0.35, ease: EASE_OUT_EXPO },
})

const rise = (reduced, delay) => ({
  initial: reduced ? false : { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.85, delay: reduced ? 0 : delay, ease: EASE_OUT_EXPO },
})

function TitleLine({ words, accent = false, reduced = false, delay = 0 }) {
  const line = words.map((word, index) => (
    <motion.span
      key={word}
      style={{ display: 'inline-block', color: accent ? undefined : 'inherit', whiteSpace: 'pre' }}
      {...rise(reduced, delay + index * 0.06)}
    >
      {index === 0 ? word : ` ${word}`}
    </motion.span>
  ))

  if (!accent) return line

  return <span>{line}</span>
}

function StepIcon({ id }) {
  const props = {
    className: 'step-icon',
    width: 18,
    height: 18,
    viewBox: '0 0 18 18',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  if (id === 'information') {
    return (
      <svg {...props}>
        <path d="M3 4.2h12v7.2H7.2L4.3 14.1V11.4H3z" />
      </svg>
    )
  }

  if (id === 'agent') {
    return (
      <svg {...props}>
        <circle cx="4.2" cy="5" r="1.35" />
        <circle cx="13.8" cy="5" r="1.35" />
        <circle cx="9" cy="13" r="1.35" />
        <path d="M5.3 6 8.1 11.7M12.7 6 9.9 11.7" />
      </svg>
    )
  }

  if (id === 'tools') {
    return (
      <svg {...props}>
        <path d="M10.1 3.5a2.7 2.7 0 0 0 3.7 3.7L8.2 13a1.7 1.7 0 0 1-2.4-2.4z" />
        <path d="M6.1 12.1 3.6 14.6" />
      </svg>
    )
  }

  return (
    <svg {...props}>
      <rect x="2.8" y="2.8" width="12.4" height="12.4" rx="3" />
      <path d="M5.7 9.2 7.8 11.3 12.3 6.7" />
    </svg>
  )
}

function FlowConnector({ playing, active }) {
  return (
    <div className={active ? 'flow-connector is-active' : 'flow-connector'} aria-hidden="true">
      <span
        className="flow-pulse"
        style={{ animationPlayState: playing && active ? 'running' : 'paused' }}
      />
    </div>
  )
}

function StepButton({ step, active, reduced, quoteKey, onSelect }) {
  return (
    <motion.button
      type="button"
      className={active ? `${step.className} active` : step.className}
      aria-pressed={active}
      onClick={() => onSelect(step.id)}
      whileTap={reduced ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
    >
      <span className="step-kicker">
        <StepIcon id={step.id} />
        <motion.span key={`${quoteKey}-kicker`} {...fade(reduced)} style={{ display: 'inline-block' }}>
          {step.kicker}
        </motion.span>
      </span>
      <span className="step-name">{step.name}</span>
      <motion.small key={quoteKey} {...fade(reduced)} style={{ display: 'block' }}>
        “{step.example}”
      </motion.small>
    </motion.button>
  )
}

function SystemMap() {
  const reduced = useReducedMotion() === true
  const [cursor, setCursor] = useState({ scenario: 0, step: 0 })
  const [wantsPlay, setWantsPlay] = useState(true)
  const [cycleKey, setCycleKey] = useState(0)
  const isPlaying = wantsPlay && !reduced
  const scenario = SCENARIOS[cursor.scenario]
  const steps = scenario.steps
  const boundary = steps.slice(0, 3)
  const checks = steps[3]
  const activeStep = steps[cursor.step] ?? steps[0]
  const activeId = activeStep.id

  useEffect(() => {
    if (!isPlaying) return undefined

    const timer = window.setInterval(() => {
      setCursor((current) => {
        if (current.step < LAST_STEP) return { ...current, step: current.step + 1 }
        return { scenario: (current.scenario + 1) % SCENARIOS.length, step: 0 }
      })
    }, STEP_MS)

    return () => window.clearInterval(timer)
  }, [isPlaying, cycleKey])

  const selectScenario = (index) => {
    setCursor({ scenario: index, step: 0 })
    setCycleKey((value) => value + 1)
  }

  const selectStep = (id) => {
    const index = steps.findIndex((step) => step.id === id)
    setCursor((current) => ({ ...current, step: index < 0 ? 0 : index }))
    setWantsPlay(false)
  }

  const togglePlay = () => {
    if (reduced) return
    setWantsPlay((value) => !value)
  }

  const goNext = () => {
    setCursor((current) => {
      if (current.step < LAST_STEP) return { ...current, step: current.step + 1 }
      return { scenario: (current.scenario + 1) % SCENARIOS.length, step: 0 }
    })
    setWantsPlay(false)
  }

  return (
    <SpotlightSurface style={{ minWidth: 0, alignSelf: 'center' }}>
      <figure className="system-map" data-playing={isPlaying ? 'true' : 'false'}>
        <figcaption className="system-map-head">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={scenario.id} {...fade(reduced)} style={{ display: 'block' }}>
              {scenario.caption}
            </motion.span>
          </AnimatePresence>
          <div className="system-map-controls">
            <div className="system-progress" role="group" aria-label="Walkthrough progress">
              {steps.map((step, index) => (
                <button
                  key={step.id}
                  type="button"
                  className={
                    index === cursor.step
                      ? 'system-progress-dot active'
                      : index < cursor.step
                        ? 'system-progress-dot done'
                        : 'system-progress-dot'
                  }
                  aria-label={`${step.kicker}: ${step.name}`}
                  aria-current={index === cursor.step ? 'step' : undefined}
                  onClick={() => selectStep(step.id)}
                />
              ))}
            </div>
            <button type="button" className="step-next" onClick={goNext}>
              Next step <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="pulse-toggle"
              aria-pressed={isPlaying}
              aria-disabled={reduced || undefined}
              onClick={togglePlay}
            >
              {isPlaying ? 'Live flow · Pause' : 'Paused · Play'}
            </button>
          </div>
        </figcaption>
        <div className="scenario-tabs" role="tablist" aria-label="Walkthrough scenarios">
          {SCENARIOS.map((item, index) => {
            const selected = index === cursor.scenario
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`scenario-tab-${item.id}`}
                className={selected ? 'scenario-tab active' : 'scenario-tab'}
                aria-selected={selected}
                onClick={() => selectScenario(index)}
              >
                {selected && !reduced ? (
                  <motion.span
                    className="scenario-tab-pill"
                    layoutId="scenario-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                  />
                ) : null}
                <span className="scenario-tab-label">{item.tab}</span>
              </button>
            )
          })}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={scenario.id} className="scenario-pill" {...fade(reduced)}>
            {scenario.pill}
          </motion.p>
        </AnimatePresence>
        <div className="system-boundary">
          <p>RULES &amp; PERMISSIONS</p>
          {boundary.map((step, index) => (
            <Fragment key={step.id}>
              {index > 0 ? (
                <FlowConnector playing={isPlaying} active={step.id === activeId} />
              ) : null}
              <StepButton
                step={step}
                active={activeId === step.id}
                reduced={reduced}
                quoteKey={`${scenario.id}-${step.id}`}
                onSelect={selectStep}
              />
            </Fragment>
          ))}
        </div>
        <StepButton
          step={checks}
          active={activeId === checks.id}
          reduced={reduced}
          quoteKey={`${scenario.id}-${checks.id}`}
          onSelect={selectStep}
        />
        <div className="system-inspector" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={`${scenario.id}-${activeStep.id}`} style={{ margin: 0 }} {...fade(reduced)}>
              {activeStep.detail}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="system-map-foot">
          <p className="figure-note">
            The model suggests a step. The surrounding software limits and checks its actions.
          </p>
          <a className="scenario-link" href={scenario.url} target="_blank" rel="noreferrer">
            Read full guide ↗
          </a>
        </div>
      </figure>
    </SpotlightSurface>
  )
}

export default function HeroSection({ onReplayLotus }) {
  const reduced = useReducedMotion() === true
  const [asciiMode, setAsciiMode] = useState('wave')
  const [asciiPaused, setAsciiPaused] = useState(false)

  return (
    <div className="hero-stage">
      <AsciiShaderCanvas mode={asciiMode} paused={asciiPaused} />
      <section className="hero shell" id="top">
        <div className="hero-content">
          <motion.p className="eyebrow" {...rise(reduced, 0)}>
            <span className="status-dot" aria-hidden="true" />
            <AsciiScramble text="Jesus Bustillos-Molina" />
          </motion.p>
          <h1 className="hero-title">
            <TitleLine words={['AI', 'systems,']} reduced={reduced} delay={0.08} />
            <br />
            <TitleLine words={['examined', 'closely.']} accent reduced={reduced} delay={0.18} />
          </h1>
          <motion.p className="hero-description" {...rise(reduced, 0.32)}>
            I build and study AI agents: software that uses tools to work through a task. I explain how these systems work, what they cost, and how to make them safer.
          </motion.p>
          <motion.div className="hero-actions" {...rise(reduced, 0.42)}>
            <Magnetic>
              <a className="button primary" href="#work">
                Explore research <span aria-hidden="true">↓</span>
              </a>
            </Magnetic>
            <Magnetic>
              <a className="button ghost" href="#contact">Get in touch</a>
            </Magnetic>
          </motion.div>
          <motion.dl className="hero-proof" {...rise(reduced, 0.5)} aria-label="Research and credential highlights">
            <div>
              <dt>09</dt>
              <dd>Research dossiers</dd>
            </div>
            <div>
              <dt>36,962</dt>
              <dd>Q3 2026 CVEs analyzed</dd>
            </div>
            <div>
              <dt>CC · CySA+</dt>
              <dd>ISC2 &amp; CompTIA</dd>
            </div>
          </motion.dl>
        </div>
        <SystemMap />
        <div className="hero-baseline">
          <span>AI systems / AI security / Cybersecurity</span>
          <div className="ascii-hud" role="group" aria-label="ASCII shader backdrop controls">
            <span className="ascii-hud-tag" aria-hidden="true">ASCII://</span>
            {ASCII_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={asciiMode === item.id ? 'ascii-hud-btn active' : 'ascii-hud-btn'}
                aria-pressed={asciiMode === item.id}
                onClick={() => setAsciiMode(item.id)}
              >
                {item.label}
              </button>
            ))}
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
              <button
                type="button"
                className="ascii-hud-btn ascii-hud-lotus"
                onClick={onReplayLotus}
              >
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
