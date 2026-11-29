import { useState } from 'react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { AmbientBackdrop, EASE_OUT_EXPO, ScrollProgress } from './motion/primitives'
import AsciiLotusGate from './components/AsciiLotusGate'
import AsciiShaderCanvas from './components/AsciiShaderCanvas'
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

function PortfolioShell({
  gateOpen,
  asciiMode,
  setAsciiMode,
  asciiPaused,
  setAsciiPaused,
  onReplayLotus,
}) {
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
      <AsciiShaderCanvas
        mode={asciiMode}
        paused={asciiPaused || gateOpen}
        fullPage
      />
      <ScrollProgress />
      <HeaderNav />
      <main id="main">
        <HeroSection
          asciiMode={asciiMode}
          setAsciiMode={setAsciiMode}
          asciiPaused={asciiPaused}
          setAsciiPaused={setAsciiPaused}
          onReplayLotus={onReplayLotus}
        />
        <ResearchSection />
        <AboutSection />
        <ContactFooter />
      </main>
    </motion.div>
  )
}

export default function App() {
  const [gateOpen, setGateOpen] = useState(shouldStartWithGate)
  const [asciiMode, setAsciiMode] = useState('wave')
  const [asciiPaused, setAsciiPaused] = useState(false)

  return (
    <MotionConfig reducedMotion="user">
      <AsciiLotusGate open={gateOpen} onEnter={() => setGateOpen(false)} />
      <PortfolioShell
        gateOpen={gateOpen}
        asciiMode={asciiMode}
        setAsciiMode={setAsciiMode}
        asciiPaused={asciiPaused}
        setAsciiPaused={setAsciiPaused}
        onReplayLotus={() => setGateOpen(true)}
      />
    </MotionConfig>
  )
}
