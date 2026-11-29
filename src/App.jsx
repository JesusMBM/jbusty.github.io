import { useState } from 'react'
import { MotionConfig } from 'motion/react'
import { AmbientBackdrop, ScrollProgress } from './motion/primitives'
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

export default function App() {
  const [gateOpen, setGateOpen] = useState(shouldStartWithGate)
  const [asciiMode, setAsciiMode] = useState('wave')
  const [asciiPaused, setAsciiPaused] = useState(false)

  return (
    <MotionConfig reducedMotion="user">
      <AsciiLotusGate open={gateOpen} onEnter={() => setGateOpen(false)} />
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
          onReplayLotus={() => setGateOpen(true)}
        />
        <ResearchSection />
        <AboutSection />
        <ContactFooter />
      </main>
    </MotionConfig>
  )
}
