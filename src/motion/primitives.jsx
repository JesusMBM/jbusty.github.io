import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1]

const FINE_HOVER = '(hover: hover) and (pointer: fine)'
const VIEWPORT = { once: true, amount: 0.2 }
const SPRING = { stiffness: 280, damping: 28, restDelta: 0.001 }

const staggerItemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE_OUT_EXPO },
  },
}

function hasFineHover() {
  return typeof window !== 'undefined' && window.matchMedia(FINE_HOVER).matches
}

function motionTag(as = 'div') {
  return motion[as] ?? motion.div
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, SPRING)

  return (
    <motion.div
      className="scroll-progress"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      aria-hidden="true"
    />
  )
}

export function Reveal({ children, delay = 0, y = 24, className, as = 'div' }) {
  const Tag = motionTag(as)

  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.72, delay, ease: EASE_OUT_EXPO }}
    >
      {children}
    </Tag>
  )
}

export function StaggerGroup({ children, className, stagger = 0.08 }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: stagger } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className }) {
  return (
    <motion.div className={className} variants={staggerItemVariants}>
      {children}
    </motion.div>
  )
}

export function Magnetic({ children, strength = 0.25 }) {
  const ref = useRef(null)
  const x = useSpring(0, SPRING)
  const y = useSpring(0, SPRING)

  function onPointerMove(event) {
    if (!hasFineHover()) return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength)
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength)
  }

  function onPointerLeave() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      ref={ref}
      style={{ x, y, display: 'inline-block' }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </motion.div>
  )
}

export function SpotlightSurface({ as = 'div', className, children, ...rest }) {
  const ref = useRef(null)
  const Tag = as === 'a' ? motion.a : motion.div

  function onPointerMove(event) {
    if (!hasFineHover()) return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${((event.clientX - rect.left) / rect.width) * 100}%`)
    el.style.setProperty('--spot-y', `${((event.clientY - rect.top) / rect.height) * 100}%`)
  }

  return (
    <Tag ref={ref} className={className} onPointerMove={onPointerMove} {...rest}>
      {children}
    </Tag>
  )
}

export function AmbientBackdrop() {
  return <div className="ambient-backdrop" aria-hidden="true" />
}

const SCRAMBLE_GLYPHS = '/#%*=+:-._<>[]{}'

export function AsciiScramble({ text, className, duration = 520 }) {
  const reduced = useReducedMotion() === true
  const [display, setDisplay] = useState(text)

  useEffect(() => {
    if (reduced) {
      setDisplay(text)
      return undefined
    }

    let frame = 0
    const totalFrames = Math.max(12, Math.round(duration / 28))
    const timer = window.setInterval(() => {
      frame += 1
      const progress = frame / totalFrames
      if (progress >= 1) {
        setDisplay(text)
        window.clearInterval(timer)
        return
      }
      const locked = Math.floor(progress * text.length)
      let out = ''
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i]
        if (ch === ' ' || i < locked) {
          out += ch
        } else {
          out += SCRAMBLE_GLYPHS[(i * 7 + frame * 3) % SCRAMBLE_GLYPHS.length]
        }
      }
      setDisplay(out)
    }, 28)

    return () => window.clearInterval(timer)
  }, [text, duration, reduced])

  return <span className={className}>{display}</span>
}
