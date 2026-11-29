import { Fragment, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { EASE_OUT_EXPO, Magnetic, SpotlightSurface } from '../motion/primitives'

const STEPS = [
  {
    id: 'information',
    className: 'system-node system-context',
    name: 'Information',
    summary: 'The task and relevant background',
    detail: 'Context window & prompt boundaries',
  },
  {
    id: 'agent',
    className: 'system-node system-loop',
    name: 'AI agent',
    summary: 'Choose a step · act · check',
    detail: 'Planning & tool-call loop',
  },
  {
    id: 'tools',
    className: 'system-node system-tools',
    name: 'Tools',
    summary: 'Search, calculate, or use software',
    detail: 'Sandboxed execution & least privilege',
  },
  {
    id: 'checks',
    className: 'system-node system-evaluation',
    name: 'Checks',
    summary: 'Did it do the right thing?',
    detail: 'Automated evals & human-in-the-loop audit',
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

function FlowConnector({ playing }) {
  return (
    <div className="flow-connector" aria-hidden="true">
      <span className="flow-pulse" style={{ animationPlayState: playing ? 'running' : 'paused' }} />
      ↓
    </div>
  )
}

function StepButton({ step, active, reduced, onSelect }) {
  const checks = step.id === 'checks'

  return (
    <motion.button
      type="button"
      className={active ? `${step.className} active` : step.className}
      aria-pressed={active}
      onClick={() => onSelect(step.id)}
      whileTap={reduced ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
      style={checks ? undefined : { display: 'block', width: '100%' }}
    >
      {step.name}
      {checks ? <span>{step.summary}</span> : <small>{step.summary}</small>}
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

  return (
    <SpotlightSurface style={{ minWidth: 0, alignSelf: 'center' }}>
      <figure className="system-map" data-playing={isPlaying ? 'true' : 'false'}>
        <figcaption className="system-map-head">
          <span>01 / How an AI agent works</span>
          <button
            type="button"
            className="pulse-toggle"
            aria-pressed={isPlaying}
            aria-disabled={reduced || undefined}
            onClick={togglePlay}
          >
            {isPlaying ? 'Live flow · Pause' : 'Paused · Play'}
          </button>
        </figcaption>
        <div className="system-boundary">
          <p>RULES &amp; PERMISSIONS</p>
          {BOUNDARY.map((step, index) => (
            <Fragment key={step.id}>
              {index > 0 ? <FlowConnector playing={isPlaying} /> : null}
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
