import { useState } from 'react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { AmbientBackdrop, EASE_OUT_EXPO, ScrollProgress } from './motion/primitives'
import AsciiLotusGate from './components/AsciiLotusGate'
import HeaderNav from './sections/HeaderNav'
import HeroSection from './sections/HeroSection'
import ResearchSection from './sections/ResearchSection'
import AboutSection from './sections/AboutSection'
import ContactFooter from './sections/ContactFooter'

function shouldStartWithGate() {
  if (typeof window === 'undefined') return false
  const hash = window.location.hash
  return !hash || hash === '#top'
}

function PortfolioShell({ gateOpen, onReplayLotus }) {
  const reduced = useReducedMotion() === true

  return (
    <motion.div
      className="site-shell"
      initial={false}
      animate={
        gateOpen && !reduced
          ? { opacity: 0.25, scale: 0.965 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: reduced ? 0.2 : 0.85, ease: EASE_OUT_EXPO }}
    >
      <AmbientBackdrop />
      <ScrollProgress />
      <HeaderNav />
      <main id="main">
        <HeroSection onReplayLotus={onReplayLotus} />
        <ResearchSection />
        <AboutSection />
        <ContactFooter />
      </main>
    </motion.div>
  )
}

export default function App() {
  const [gateOpen, setGateOpen] = useState(shouldStartWithGate)

  return (
    <MotionConfig reducedMotion="user">
      <AsciiLotusGate open={gateOpen} onEnter={() => setGateOpen(false)} />
      <PortfolioShell gateOpen={gateOpen} onReplayLotus={() => setGateOpen(true)} />
    </MotionConfig>
  )
}
