import { MotionConfig } from 'motion/react'
import { AmbientBackdrop, ScrollProgress } from './motion/primitives'
import HeaderNav from './sections/HeaderNav'
import HeroSection from './sections/HeroSection'
import ResearchSection from './sections/ResearchSection'
import AboutSection from './sections/AboutSection'
import ContactFooter from './sections/ContactFooter'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AmbientBackdrop />
      <ScrollProgress />
      <HeaderNav />
      <main id="main">
        <HeroSection />
        <ResearchSection />
        <AboutSection />
        <ContactFooter />
      </main>
    </MotionConfig>
  )
}
