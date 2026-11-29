import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO } from '../motion/primitives'

const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

// Draws a lush, sculpted, iridescent multi-layered lotus/rose flower + curved stem + leaves
// onto an offscreen canvas ONCE per resize so animation runs at <1ms/frame!
function paintVibrantFlower(ctx, w, h) {
  ctx.clearRect(0, 0, w, h)

  const cx = w * 0.5
  const cy = h * 0.41
  const size = Math.min(w * 0.44, h * 0.34)

  // Soft ambient iridescent halo behind the blossom
  const halo = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 1.45)
  halo.addColorStop(0, 'rgba(232, 121, 249, 0.38)')
  halo.addColorStop(0.4, 'rgba(124, 58, 237, 0.24)')
  halo.addColorStop(0.75, 'rgba(34, 211, 238, 0.12)')
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, h)

  // 1. Curved stem flowing down from the flower base
  ctx.save()
  const stemGrad = ctx.createLinearGradient(cx, cy + size * 0.35, cx, cy + size * 1.65)
  stemGrad.addColorStop(0, '#c084fc')
  stemGrad.addColorStop(0.45, '#6366f1')
  stemGrad.addColorStop(1, '#22d3ee')
  ctx.strokeStyle = stemGrad
  ctx.lineWidth = Math.max(6, size * 0.065)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx, cy + size * 0.42)
  ctx.bezierCurveTo(
    cx + size * 0.14,
    cy + size * 0.86,
    cx - size * 0.12,
    cy + size * 1.24,
    cx + size * 0.06,
    cy + size * 1.68,
  )
  ctx.stroke()
  ctx.restore()

  // Helper to draw a sculpted, shaded botanical leaf
  const drawLeaf = (ox, oy, angle, len, wid, c1, c2, c3) => {
    ctx.save()
    ctx.translate(ox, oy)
    ctx.rotate(angle)

    const lg = ctx.createLinearGradient(0, 0, len, 0)
    lg.addColorStop(0, c1)
    lg.addColorStop(0.55, c2)
    lg.addColorStop(1, c3)

    ctx.fillStyle = lg
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(len * 0.28, -wid, len * 0.78, -wid * 0.82, len, 0)
    ctx.bezierCurveTo(len * 0.78, wid * 0.82, len * 0.28, wid, 0, 0)
    ctx.closePath()
    ctx.fill()

    // Bright center vein highlight
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.68)'
    ctx.lineWidth = Math.max(1.5, size * 0.014)
    ctx.beginPath()
    ctx.moveTo(len * 0.08, 0)
    ctx.quadraticCurveTo(len * 0.5, -wid * 0.08, len * 0.88, 0)
    ctx.stroke()

    ctx.restore()
  }

  // Three lush leaves branching off the stem
  drawLeaf(
    cx - size * 0.02,
    cy + size * 0.92,
    2.58,
    size * 0.76,
    size * 0.24,
    '#312e81',
    '#3b82f6',
    '#22d3ee',
  )
  drawLeaf(
    cx + size * 0.05,
    cy + size * 0.74,
    0.42,
    size * 0.64,
    size * 0.21,
    '#4c1d95',
    '#a855f7',
    '#38bdf8',
  )
  drawLeaf(
    cx - size * 0.03,
    cy + size * 1.24,
    2.44,
    size * 0.78,
    size * 0.25,
    '#1e1b4b',
    '#06b6d4',
    '#67e8f9',
  )

  // Helper to draw one sculpted 3D cupped flower petal with iridescent gradient + luminous rim
  const drawPetal = (angle, length, width, colors, rimColor) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)

    const grad = ctx.createLinearGradient(0, 0, 0, -length)
    grad.addColorStop(0, colors[0])
    grad.addColorStop(0.45, colors[1])
    grad.addColorStop(0.82, colors[2])
    grad.addColorStop(1, colors[3])

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(
      -width * 0.92,
      -length * 0.28,
      -width * 0.82,
      -length * 0.78,
      0,
      -length,
    )
    ctx.bezierCurveTo(
      width * 0.82,
      -length * 0.78,
      width * 0.92,
      -length * 0.28,
      0,
      0,
    )
    ctx.closePath()
    ctx.fill()

    // Soft dark fold shadow at base so overlapping petals pop in 3D
    const fold = ctx.createRadialGradient(0, -length * 0.14, 0, 0, -length * 0.14, length * 0.42)
    fold.addColorStop(0, 'rgba(12, 6, 28, 0.55)')
    fold.addColorStop(1, 'rgba(12, 6, 28, 0)')
    ctx.fillStyle = fold
    ctx.fill()

    // Luminous rim highlight along the outer tip of the petal
    ctx.strokeStyle = rimColor
    ctx.lineWidth = Math.max(1.8, size * 0.018)
    ctx.stroke()

    ctx.restore()
  }

  // Layer 1: Wide outer petals (deep indigo -> electric violet -> vibrant cyan tips)
  const outerCount = 8
  for (let i = 0; i < outerCount; i += 1) {
    const a = (i / outerCount) * Math.PI * 2 + 0.18
    const cyanSide = i % 2 === 0
    drawPetal(
      a,
      size * 1.04,
      size * 0.44,
      cyanSide
        ? ['#1e1b4b', '#6d28d9', '#38bdf8', '#cffafe']
        : ['#2e1065', '#7c3aed', '#c084fc', '#e0f2fe'],
      cyanSide ? 'rgba(103, 232, 249, 0.85)' : 'rgba(216, 180, 254, 0.82)',
    )
  }

  // Layer 2: Mid-tier lush petals (royal purple -> vivid magenta -> glowing orchid/cyan)
  const midCount = 7
  for (let i = 0; i < midCount; i += 1) {
    const a = (i / midCount) * Math.PI * 2 + 0.55
    drawPetal(
      a,
      size * 0.82,
      size * 0.38,
      ['#3b0764', '#9333ea', '#e879f9', '#f5d0fe'],
      'rgba(244, 114, 182, 0.88)',
    )
  }

  // Layer 3: Inner crown petals (hot pink/magenta -> radiant lavender-white tips)
  const innerCount = 6
  for (let i = 0; i < innerCount; i += 1) {
    const a = (i / innerCount) * Math.PI * 2 + 0.1
    drawPetal(
      a,
      size * 0.56,
      size * 0.30,
      ['#701a75', '#db2777', '#f472b6', '#fdf4ff'],
      'rgba(255, 255, 255, 0.92)',
    )
  }

  // Glowing golden-magenta stamen heart at the center of the flower
  const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.28)
  heart.addColorStop(0, '#ffffff')
  heart.addColorStop(0.28, '#fde047')
  heart.addColorStop(0.55, '#f472b6')
  heart.addColorStop(0.85, 'rgba(232, 121, 249, 0.55)')
  heart.addColorStop(1, 'rgba(232, 121, 249, 0)')
  ctx.fillStyle = heart
  ctx.beginPath()
  ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2)
  ctx.fill()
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

    const delay = reduced ? 220 : 720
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

    // Offscreen painted vibrant flower sprite (drawn ONCE per resize!)
    const flowerCanvas = document.createElement('canvas')
    const flowerCtx = flowerCanvas.getContext('2d', { alpha: true })

    let rafId = 0
    let width = 0
    let height = 0
    let cellW = 11
    let cellH = 16
    let time = 0
    let lastTs = 0

    // Pre-sampled luminous cells from the painted flower -> ultra-fast rendering!
    let cells = []

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const rebuildFlower = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))

      const isMobile = width < 640
      cellW = isMobile ? 11 : 11
      cellH = isMobile ? 16 : 15

      canvas.width = width
      canvas.height = height
      ctx.font = `600 12px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      flowerCanvas.width = width
      flowerCanvas.height = height
      if (!flowerCtx) return

      paintVibrantFlower(flowerCtx, width, height)

      // Sample pixel colors at every ASCII cell center ONCE
      const img = flowerCtx.getImageData(0, 0, width, height).data
      const nextCells = []
      const cols = Math.ceil(width / cellW)
      const rows = Math.ceil(height / cellH)

      for (let r = 0; r < rows; r += 1) {
        const py = Math.min(height - 1, Math.floor(r * cellH + cellH * 0.5))
        for (let c = 0; c < cols; c += 1) {
          const px = Math.min(width - 1, Math.floor(c * cellW + cellW * 0.5))
          const idx = (py * width + px) * 4
          const a = img[idx + 3] / 255
          if (a < 0.14) continue

          const R = img[idx]
          const G = img[idx + 1]
          const B = img[idx + 2]
          const lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255
          const intensity = Math.min(1, lum * 0.85 + a * 0.3)
          if (intensity < 0.16) continue

          // Boost saturation/brightness slightly for crisp neon ASCII skin
          const br = Math.min(255, Math.round(R * 1.12 + 18))
          const bg = Math.min(255, Math.round(G * 1.12 + 18))
          const bb = Math.min(255, Math.round(B * 1.12 + 22))
          const alpha = Math.min(1, 0.45 + intensity * 0.58)

          nextCells.push({
            x: c * cellW,
            y: r * cellH,
            baseIdx: Math.min(RAMP_LEN, Math.floor(intensity * RAMP_LEN)),
            phase: (c * 0.37 + r * 0.53) % 6.283,
            color: `rgba(${br},${bg},${bb},${alpha.toFixed(2)})`,
          })
        }
      }

      cells = nextCells
    }

    const drawFrame = (t, now) => {
      ctx.clearRect(0, 0, width, height)

      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08

      let warp = 0
      if (exitingRef.current && !reduced) {
        const elapsed = Math.max(0, (now - warpStartRef.current) / 720)
        warp = Math.min(1, elapsed * elapsed * (3 - 2 * elapsed))
      }

      // Smooth GPU transform: gentle breathing + subtle mouse parallax + bloom-warp zoom!
      const breathe = 1 + 0.025 * Math.sin(t * 1.35) + warp * 0.95
      const tilt = Math.sin(t * 0.7) * 0.018 + pointer.x * 0.03
      const shiftX = -pointer.x * 16
      const shiftY = -pointer.y * 12 + Math.sin(t * 1.05) * 4

      ctx.save()
      ctx.translate(width * 0.5 + shiftX, height * 0.44 + shiftY)
      ctx.rotate(tilt)
      ctx.scale(breathe, breathe)
      ctx.translate(-width * 0.5, -height * 0.44)

      // 1. Vibrant painted holographic flower glow directly underneath (1 GPU blit!)
      ctx.globalAlpha = Math.max(0, 0.78 - warp * 0.35)
      ctx.drawImage(flowerCanvas, 0, 0)

      // 2. Crisp, vibrant ASCII character skin shimmering over every petal & leaf!
      ctx.globalAlpha = Math.max(0, 1 - warp * 0.55)
      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i]
        // Subtle living ASCII shimmer on edges
        const shimmer = Math.sin(t * 2.6 + cell.phase) > 0.72 ? 1 : 0
        const ch = RAMP[Math.min(RAMP_LEN, cell.baseIdx + shimmer)]
        ctx.fillStyle = cell.color
        ctx.fillText(ch, cell.x, cell.y)
      }

      ctx.restore()
    }

    const tick = (ts) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden) return
      if (lastTs && ts - lastTs < 28) return
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016
      lastTs = ts
      time += dt
      drawFrame(time, ts)
    }

    rebuildFlower()
    drawFrame(0.8, performance.now())

    if (!reduced) {
      rafId = window.requestAnimationFrame(tick)
    }

    const ro = new ResizeObserver(() => {
      rebuildFlower()
      drawFrame(time || 0.8, performance.now())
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
            scale: reduced ? 1 : 1.08,
            transition: { duration: reduced ? 0.22 : 0.58, ease: EASE_OUT_EXPO },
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
                ? { opacity: 0, y: -18, scale: 0.96 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
          >
            <p className="lotus-tagline">
              <AsciiScramble text="Jesus Bustillos-Molina" />
            </p>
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
            <span className="lotus-meta">└─ ASCII_BLOOM</span>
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
