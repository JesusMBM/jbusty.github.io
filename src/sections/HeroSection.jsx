import { Fragment, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { EASE_OUT_EXPO, Magnetic, SpotlightSurface } from '../motion/primitives'

const STEPS = [
  {
    id: 'information',
    className: 'system-node system-context',
    name: 'Information',
    kicker: '01 · You ask',
    example: 'Find a flight to Denver under $400',
    detail: 'The agent starts with your goal and only the context you share—nothing more.',
  },
  {
    id: 'agent',
    className: 'system-node system-loop',
    name: 'AI agent',
    kicker: '02 · It plans',
    example: 'Search flights → compare prices → pick best',
    detail: 'Instead of guessing one answer, the AI breaks your goal into small steps and checks each result.',
  },
  {
    id: 'tools',
    className: 'system-node system-tools',
    name: 'Tools',
    kicker: '03 · It uses tools',
    example: 'Checks airline prices (cannot buy without you)',
    detail: 'Software guardrails decide which tools it can touch—like reading prices without access to your credit card.',
  },
  {
    id: 'checks',
    className: 'system-node system-evaluation',
    name: 'Checks',
    kicker: '04 · Safety check',
    example: '$340 found ✓ · Asks you before booking ✓',
    detail: 'Before any real-world action happens, automated checks or a human approve the result.',
  },
]

const BOUNDARY = STEPS.slice(0, 3)
const CHECKS = STEPS[3]
const STEP_MS = 2400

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

function StepButton({ step, active, reduced, onSelect }) {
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
        {step.kicker}
      </span>
      <span className="step-name">{step.name}</span>
      <small>“{step.example}”</small>
    </motion.button>
  )
}

function SystemMap() {
  const reduced = useReducedMotion() === true
  const [activeId, setActiveId] = useState(STEPS[0].id)
  const [wantsPlay, setWantsPlay] = useState(true)
  const isPlaying = wantsPlay && !reduced
  const activeStep = STEPS.find((step) => step.id === activeId) ?? STEPS[0]

  useEffect(() => {
    if (!isPlaying) return undefined

    const timer = window.setInterval(() => {
      setActiveId((current) => {
        const index = STEPS.findIndex((step) => step.id === current)
        return STEPS[(index + 1) % STEPS.length].id
      })
    }, STEP_MS)

    return () => window.clearInterval(timer)
  }, [isPlaying])

  const selectStep = (id) => {
    setActiveId(id)
    setWantsPlay(false)
  }

  const togglePlay = () => {
    if (reduced) return
    setWantsPlay((value) => !value)
  }

  const goNext = () => {
    const index = STEPS.findIndex((step) => step.id === activeId)
    setActiveId(STEPS[(index + 1) % STEPS.length].id)
    setWantsPlay(false)
  }

  const activeIndex = STEPS.findIndex((step) => step.id === activeId)

  return (
    <SpotlightSurface style={{ minWidth: 0, alignSelf: 'center' }}>
      <figure className="system-map" data-playing={isPlaying ? 'true' : 'false'}>
        <figcaption className="system-map-head">
          <span>01 / How an AI agent works</span>
          <div className="system-map-controls">
            <div className="system-progress" role="group" aria-label="Walkthrough progress">
              {STEPS.map((step, index) => (
                <button
                  key={step.id}
                  type="button"
                  className={
                    index === activeIndex
                      ? 'system-progress-dot active'
                      : index < activeIndex
                        ? 'system-progress-dot done'
                        : 'system-progress-dot'
                  }
                  aria-label={`${step.kicker}: ${step.name}`}
                  aria-current={index === activeIndex ? 'step' : undefined}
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
        <p className="scenario-pill">Example: &quot;Find a flight under $400&quot;</p>
        <div className="system-boundary">
          <p>RULES &amp; PERMISSIONS</p>
          {BOUNDARY.map((step, index) => (
            <Fragment key={step.id}>
              {index > 0 ? (
                <FlowConnector playing={isPlaying} active={step.id === activeId} />
              ) : null}
              <StepButton step={step} active={activeId === step.id} reduced={reduced} onSelect={selectStep} />
            </Fragment>
          ))}
        </div>
        <StepButton step={CHECKS} active={activeId === CHECKS.id} reduced={reduced} onSelect={selectStep} />
        <div className="system-inspector" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={activeStep.id}
              style={{ margin: 0 }}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            >
              {activeStep.detail}
            </motion.p>
          </AnimatePresence>
        </div>
        <p className="figure-note">The model suggests a step. The surrounding software limits and checks its actions.</p>
      </figure>
    </SpotlightSurface>
  )
}

export default function HeroSection() {
  const reduced = useReducedMotion() === true

  return (
    <section className="hero shell" id="top">
      <div className="hero-content">
        <motion.p className="eyebrow" {...rise(reduced, 0)}>
          <span className="status-dot" aria-hidden="true" />
          Jesus Bustillos-Molina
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
      </div>
      <SystemMap />
      <div className="hero-baseline">
        <span>AI systems / AI security / Cybersecurity</span>
        <span>Wichita, Kansas</span>
      </div>
    </section>
  )
}
