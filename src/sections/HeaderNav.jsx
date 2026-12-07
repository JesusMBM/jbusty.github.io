import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { EASE_OUT_EXPO } from '../motion/primitives'

const SECTIONS = ['top', 'work', 'about', 'contact']

const LINKS = [
  { id: 'work', href: '#work', label: 'Research' },
  { id: 'about', href: '#about', label: 'About' },
  { id: 'contact', href: '#contact', label: 'Contact' },
]

const pillTransition = { layout: { duration: 0.5, ease: EASE_OUT_EXPO } }

export default function HeaderNav() {
  const headerRef = useRef(null)
  const menuButtonRef = useRef(null)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 12)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('top')
  const reduced = useReducedMotion() === true

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled((prev) => (prev ? y > 16 : y > 48))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const nodes = SECTIONS
      .map((id) => document.getElementById(id))
      .filter((node) => node instanceof HTMLElement)

    if (nodes.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (hit) setActive(hit.target.id)
      },
      {
        rootMargin: '-28% 0px -62% 0px',
        threshold: [0, 0.25, 0.5, 1],
      },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined

    const onPointerDown = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [menuOpen])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 641px)')
    const closeIfWide = () => {
      if (desktop.matches) setMenuOpen(false)
    }

    desktop.addEventListener('change', closeIfWide)
    return () => desktop.removeEventListener('change', closeIfWide)
  }, [])

  const closeMenu = () => setMenuOpen(false)

  const onEscape = (event) => {
    if (event.key !== 'Escape' || !menuOpen) return
    event.preventDefault()
    setMenuOpen(false)
    menuButtonRef.current?.focus()
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header ref={headerRef} className={`site-nav${scrolled ? ' scrolled' : ''}`}>
        <a className="wordmark" href="#top" aria-label="Jesus Bustillos-Molina home">
          JBM<span> / </span><span className="wordmark-caption">Independent research</span>
        </a>
        <button
          ref={menuButtonRef}
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="navigation"
          onClick={() => setMenuOpen((open) => !open)}
          onKeyDown={onEscape}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <nav
          id="navigation"
          className={menuOpen ? 'navigation open' : 'navigation'}
          aria-label="Primary"
          onKeyDown={onEscape}
        >
          {LINKS.map((link) => {
            const current = active === link.id
            return (
              <a
                key={link.id}
                className={current ? 'nav-link active' : 'nav-link'}
                href={link.href}
                aria-current={current ? 'page' : undefined}
                onClick={closeMenu}
                style={{ isolation: 'isolate' }}
              >
                {current ? (
                  reduced ? (
                    <span className="nav-pill" aria-hidden="true" />
                  ) : (
                    <motion.span
                      className="nav-pill"
                      layoutId="nav-active-pill"
                      aria-hidden="true"
                      transition={pillTransition}
                    />
                  )
                ) : null}
                <span className="nav-label" style={{ position: 'relative', zIndex: 1 }}>
                  {link.label}
                  {link.id === 'contact' ? <> <span aria-hidden="true">↗</span></> : null}
                </span>
              </a>
            )
          })}
        </nav>
      </header>
    </>
  )
}
