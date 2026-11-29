import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO } from '../motion/primitives'

// Exact high-contrast ASCII ramp matching Kailash's holographic flower look
const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

// Evaluates a lush holographic lotus bloom + curved stem + two leaves
// Returns { intensity, edge, hue } where hue blends electric violet, hot magenta, and cyan.
function sampleHolographicFlower(x, y, t, warp) {
  const zoom = 1 / (1 + warp * 1.55)
  const px = x * zoom
  const py = y * zoom

  // Flower head centered slightly above middle so the stem & leaves flow gracefully below
  const fx = px
  const fy = py + 0.16
  const r = Math.hypot(fx, fy)
  const theta = Math.atan2(fy, fx)

  const breathe = 1 + 0.04 * Math.sin(t * 1.25) + warp * 0.32
  const rot = t * 0.11 + warp * 0.7

  // Expanding holographic shockwave ring during entry warp
  const shockR = warp * 1.75
  const shock =
    warp > 0.01
      ? Math.exp(-Math.pow((r - shockR) * 7.2, 2)) * (1.2 - warp * 0.45)
      : 0

  // Helper for cupped, pointed lotus petals with edge emphasis
  const petalLayer = (count, radius, sharpness, angleOff, weight) => {
    const a = theta + angleOff
    const sector = (Math.PI * 2) / count
    const local = (((a % sector) + sector * 1.5) % sector) - sector * 0.5
    const normA = Math.abs(local) / (sector * 0.5)

    const pLen = radius * Math.pow(Math.max(0, Math.cos(normA * Math.PI * 0.5)), sharpness)
    if (pLen <= 0.001 || r > pLen) return { val: 0, edge: 0 }

    const u = r / pLen
    const body = Math.sin(u * Math.PI) * (0.46 + 0.24 * Math.cos(normA * Math.PI * 0.5))
    const vein = Math.exp(-Math.pow(normA * 2.4, 2)) * 0.36
    const tipRim = Math.exp(-Math.pow((1 - u) * 5.8, 2)) * 0.62
    const sideRim = Math.exp(-Math.pow((1 - normA) * 5.0, 2)) * Math.sin(u * Math.PI) * 0.42
    const light = 0.72 + 0.28 * Math.cos(a + 0.6)

    const val = Math.min(1, (body + vein + tipRim * 0.72 + sideRim * 0.6) * light * weight)
    const edge = Math.min(1, (tipRim + sideRim) * weight)
    return { val, edge }
  }

  const outer = petalLayer(9, 0.58 * breathe, 0.58, rot * 0.4, 0.84)
  const mid = petalLayer(7, 0.44 * breathe, 0.52, -rot * 0.5 + Math.PI / 7, 0.96)
  const inner = petalLayer(5, 0.28 * breathe, 0.46, rot * 0.65, 1.08)

  // Glowing magenta-white heart of the flower
  const heart = Math.exp(-r * r * 36) * (0.98 + 0.16 * Math.sin(t * 2.2))

  // Combine flower head layers
  let flowerVal = outer.val
  let flowerEdge = outer.edge
  if (mid.val > 0.08) {
    flowerVal = Math.max(flowerVal * 0.45, mid.val)
    flowerEdge = Math.max(flowerEdge * 0.5, mid.edge)
  }
  if (inner.val > 0.08) {
    flowerVal = Math.max(flowerVal * 0.4, inner.val)
    flowerEdge = Math.max(flowerEdge * 0.5, inner.edge)
  }
  flowerVal = Math.max(flowerVal, heart)

  // Graceful S-curved stem flowing downward from beneath the blossom
  let stemVal = 0
  if (py > 0.18 && py < 1.08) {
    const sCurve = Math.sin((py - 0.18) * 3.4) * 0.075 - (py - 0.18) * 0.04
    const dStem = Math.abs(px - sCurve)
    const stemW = 0.028 * (1 - (py - 0.18) * 0.22)
    if (dStem < stemW * 2.4) {
      stemVal = Math.exp(-Math.pow(dStem / stemW, 2)) * 0.72 * Math.min(1, (1.08 - py) * 3)
    }
  }

  // Two sculpted leaves branching left & right off the stem
  const sampleLeaf = (cx, cy, angle, len, width) => {
    const dx = px - cx
    const dy = py - cy
    const ca = Math.cos(angle)
    const sa = Math.sin(angle)
    const lx = dx * ca + dy * sa
    const ly = -dx * sa + dy * ca
    if (lx < 0 || lx > len) return { val: 0, edge: 0 }
    const u = lx / len
    const halfW = width * Math.sin(u * Math.PI)
    const d = Math.abs(ly)
    if (halfW <= 0.001 || d > halfW) return { val: 0, edge: 0 }
    const norm = d / halfW
    const rim = Math.exp(-Math.pow((1 - norm) * 4.5, 2)) * 0.55
    const body = (1 - norm * 0.55) * Math.sin(u * Math.PI) * 0.78
    return { val: Math.min(1, body + rim * 0.5), edge: rim }
  }

  const leafLeft = sampleLeaf(-0.02, 0.56, 2.58 + 0.05 * Math.sin(t * 1.1), 0.36, 0.12)
  const leafRight = sampleLeaf(0.03, 0.42, 0.52 - 0.05 * Math.sin(t * 1.1), 0.30, 0.105)
  const leafLow = sampleLeaf(-0.03, 0.80, 2.42 + 0.04 * Math.cos(t * 1.0), 0.34, 0.115)

  const leafVal = Math.max(leafLeft.val, leafRight.val, leafLow.val)
  const leafEdge = Math.max(leafLeft.edge, leafRight.edge, leafLow.edge)

  const val = Math.max(flowerVal, stemVal, leafVal) + shock
  const edge = Math.max(flowerEdge, leafEdge, shock * 0.85)

  if (val < 0.06) return null

  // Iridescent holographic color angle:
  // Core = hot magenta/orchid, mid petals = electric violet, outer petal tips & leaves = electric cyan
  const colorMix = Math.sin(theta * 2.0 + r * 4.2 - t * 0.55) * 0.5 + 0.5
  let rCol
  let gCol
  let bCol

  if (r < 0.24 && flowerVal > 0.2) {
    // Luminous hot magenta -> orchid white center
    rCol = 236 + heart * 19
    gCol = 92 + heart * 145
    bCol = 248 + heart * 7
  } else if (leafVal > flowerVal || (edge > 0.42 && colorMix > 0.52)) {
    // Iridescent electric cyan-indigo highlights (matching Kailash's cyan petal rims & leaves)
    rCol = 88 + edge * 135
    gCol = 192 + edge * 58
    bCol = 252
  } else {
    // Rich violet <-> orchid gradient across petals
    rCol = 148 + colorMix * 76 + edge * 30
    gCol = 86 + colorMix * 72 + edge * 75
    bCol = 246 + edge * 9
  }

  // Subtle warm amber glint on a few inner petal folds
  if (flowerVal > 0.5 && Math.sin(theta * 3 - t * 0.7) > 0.86 && r > 0.2 && r < 0.42) {
    rCol = Math.min(255, rCol + 42)
    gCol = Math.min(255, gCol + 26)
    bCol = Math.max(120, bCol - 55)
  }

  return {
    val: Math.min(1, val),
    edge: Math.min(1, edge),
    r: Math.min(255, Math.round(rCol)),
    g: Math.min(255, Math.round(gCol)),
    b: Math.min(255, Math.round(bCol)),
  }
}

export default function AsciiLotusGate({ open, onEnter }) {
  const canvasRef = useRef(null)
  const reduced = useReducedMotion() === true
  const [exiting, setExiting] = useState(false)
  const exitingRef = useRef(false)
  const warpStartRef = useRef(0)

  const triggerEnter = () => {
    if (exitingRef.current || !open) return
    exitingRef.current = true
    setExiting(true)
    warpStartRef.current = performance.now()

    const delay = reduced ? 240 : 800
    window.setTimeout(() => {
      onEnter()
      exitingRef.current = false
      setExiting(false)
    }, delay)
  }

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        triggerEnter()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, reduced])

  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    // Offscreen low-res glow canvas for the soft holographic bloom underlay
    const glowCanvas = document.createElement('canvas')
    const glowCtx = glowCanvas.getContext('2d', { alpha: true })

    let rafId = 0
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let cellW = 10
    let cellH = 15
    let fontSize = 12
    let time = 0
    let lastTs = 0

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))

      const isMobile = width < 640
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5)

      cellW = isMobile ? 11 : 10
      cellH = isMobile ? 16 : 15
      fontSize = isMobile ? 12 : 12

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `600 ${fontSize}px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      cols = Math.ceil(width / cellW)
      rows = Math.ceil(height / cellH)

      glowCanvas.width = Math.max(1, cols)
      glowCanvas.height = Math.max(1, rows)
    }

    const drawFrame = (t, now) => {
      ctx.clearRect(0, 0, width, height)
      if (glowCtx) glowCtx.clearRect(0, 0, cols, rows)

      pointer.x += (pointer.tx - pointer.x) * 0.07
      pointer.y += (pointer.ty - pointer.y) * 0.07

      let warp = 0
      if (exitingRef.current && !reduced) {
        const elapsed = Math.max(0, (now - warpStartRef.current) / 800)
        warp = Math.min(1, elapsed * elapsed * (3 - 2 * elapsed))
      }

      const aspect = width / Math.max(1, height)
      const scale = width < 640 ? 1.15 : 1.02
      const glyphs = []

      for (let r = 0; r < rows; r += 1) {
        const ny = ((r + 0.5) / rows - 0.5) * 2 * scale
        const y = r * cellH
        for (let c = 0; c < cols; c += 1) {
          const nx = ((c + 0.5) / cols - 0.5) * 2 * aspect * scale

          const sample = sampleHolographicFlower(
            nx - pointer.x * 0.12,
            ny - pointer.y * 0.12,
            t,
            warp,
          )

          if (!sample) continue

          // 1. Paint soft holographic color pixel onto low-res bloom buffer
          if (glowCtx) {
            const glowAlpha = Math.min(0.92, sample.val * 0.88)
            glowCtx.fillStyle = `rgba(${sample.r}, ${sample.g}, ${sample.b}, ${glowAlpha})`
            glowCtx.fillRect(c, r, 1, 1)
          }

          // 2. Edge-emphasized ASCII glyph selection
          const emphasis = Math.min(1, sample.val * 0.72 + sample.edge * 0.55)
          if (emphasis < 0.14) continue

          const glyphIndex = Math.min(RAMP_LEN, Math.floor(emphasis * RAMP_LEN))
          const ch = RAMP[glyphIndex]
          if (ch === ' ') continue

          // Brighten crisp edge glyphs toward luminous lavender-white
          const boost = sample.edge * 45 + warp * 50
          const cr = Math.min(255, Math.round(sample.r + boost))
          const cg = Math.min(255, Math.round(sample.g + boost))
          const cb = Math.min(255, Math.round(sample.b + boost))
          const alpha = Math.min(1, 0.42 + emphasis * 0.62)

          glyphs.push(ch, c * cellW, y, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(2)})`)
        }
      }

      // Composite soft blurred holographic flower bloom underneath the crisp ASCII layer
      if (glowCtx) {
        ctx.save()
        ctx.filter = `blur(${width < 640 ? 14 : 20}px)`
        ctx.globalAlpha = 0.86
        ctx.drawImage(glowCanvas, 0, 0, width, height)
        ctx.filter = 'blur(6px)'
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = 0.52
        ctx.drawImage(glowCanvas, 0, 0, width, height)
        ctx.restore()
      }

      // Draw crisp ASCII characters directly on top of the luminous bloom
      for (let i = 0; i < glyphs.length; i += 4) {
        ctx.fillStyle = glyphs[i + 3]
        ctx.fillText(glyphs[i], glyphs[i + 1], glyphs[i + 2])
      }
    }

    const tick = (ts) => {
      rafId = 0
      if (!lastTs) lastTs = ts
      const dt = Math.min(0.05, (ts - lastTs) / 1000)
      lastTs = ts
      time += dt

      drawFrame(time, ts)

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    resize()
    drawFrame(1.2, performance.now())

    if (!reduced) {
      rafId = window.requestAnimationFrame(tick)
    }

    const ro = new ResizeObserver(() => {
      resize()
      drawFrame(time || 1.2, performance.now())
    })
    ro.observe(canvas)

    const onPointerMove = (event) => {
      pointer.tx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      pointer.ty = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
    }

    if (isFinePointer && !reduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      ro.disconnect()
      if (isFinePointer && !reduced) {
        window.removeEventListener('pointermove', onPointerMove)
      }
    }
  }, [open, reduced])

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={`lotus-gate${exiting ? ' is-exiting' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio welcome screen"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: reduced ? 1 : 1.09,
            transition: { duration: reduced ? 0.25 : 0.68, ease: EASE_OUT_EXPO },
          }}
        >
          <canvas
            ref={canvasRef}
            className="lotus-canvas"
            aria-hidden="true"
            onClick={triggerEnter}
          />
          <div className="lotus-vignette" aria-hidden="true" />
          <div className={`lotus-shock-ring${exiting ? ' active' : ''}`} aria-hidden="true" />

          <div className="lotus-chrome lotus-chrome-top">
            <span className="lotus-meta">┌─ JBM // PORTFOLIO_2026</span>
            <span className="lotus-meta lotus-meta-right">AI SYSTEMS · CYBERSECURITY ─┐</span>
          </div>

          <motion.div
            className="lotus-center"
            animate={
              exiting && !reduced
                ? { opacity: 0, y: -20, scale: 0.96 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
          >
            <p className="lotus-eyebrow">
              <span className="status-dot" aria-hidden="true" />
              <AsciiScramble text="Jesus Bustillos-Molina" />
            </p>
            <p className="lotus-tagline">AI systems, examined closely.</p>
            <button
              type="button"
              className="lotus-enter-btn"
              onClick={triggerEnter}
              disabled={exiting}
            >
              <span className="lotus-enter-label">
                {exiting ? 'Entering…' : 'Enter portfolio'}
              </span>
              <span className="lotus-enter-arrow" aria-hidden="true">→</span>
            </button>
            <p className="lotus-hint">Click the flower or press Enter</p>
          </motion.div>

          <div className="lotus-chrome lotus-chrome-bottom">
            <span className="lotus-meta">└─ ASCII_BLOOM // 60FPS</span>
            <button
              type="button"
              className="lotus-skip"
              onClick={triggerEnter}
            >
              Skip intro ─┘
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
