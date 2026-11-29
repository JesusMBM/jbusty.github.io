import { useCallback, useState } from 'react'
import { Magnetic, Reveal } from '../motion/primitives'

const EMAIL = 'jbustillosmolina@gmail.com'

export default function ContactFooter() {
  const [copied, setCopied] = useState(false)

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard?.writeText(EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }, [])

  return (
    <section id="contact" className="contact shell">
      <Reveal className="contact-shell">
        <p className="eyebrow">03 / Contact</p>
        <div className="contact-top">
          <h2>
            Something worth
            <br />
            figuring out?
          </h2>
          <div className="contact-actions">
            <Magnetic>
              <a className="button primary" href={`mailto:${EMAIL}`}>
                Email me <span aria-hidden="true">↗</span>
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
              <button type="button" className="button ghost" onClick={copyEmail}>
                {copied ? 'Email copied ✓' : 'Copy email'}
              </button>
            </Magnetic>
          </div>
        </div>
        <p>AI tools, practical security questions, and explanations that people can use.</p>
      </Reveal>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Jesus Bustillos-Molina</span>
        <div className="footer-links">
          <a href="https://github.com/JesusMBM" target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
          <a href="https://www.linkedin.com/in/jesus-bm/" target="_blank" rel="noreferrer">
            LinkedIn ↗
          </a>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </section>
  )
}