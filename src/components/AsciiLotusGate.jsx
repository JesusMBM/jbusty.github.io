import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO } from '../motion/primitives'

// Bold high-contrast character ramp matching @kail_designs's exact ASCII flower look
const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

// Paints a sculpted rose/lotus blossom + curved stem + 3 leaves strictly against pure black
// (no washed-out background halo) so the ASCII silhouette pops with razor contrast.
function paintKailFlower(ctx, w, h) {
  ctx.clearRect(0, 0, w, h)

  const cx = w * 0.5
  const cy = h * 0.37
  const size = Math.min(w * 0.42, h * 0.31)

  // 1. Curved botanical stem flowing downward
  ctx.save()
  const stemGrad = ctx.createLinearGradient(cx, cy + size * 0.45, cx, cy + size * 1.85)
  stemGrad.addColorStop(0, '#a855f7')
  stemGrad.addColorStop(0.5, '#6366f1')
  stemGrad.addColorStop(1, '#22d3ee')
  ctx.strokeStyle = stemGrad
  ctx.lineWidth = Math.max(9, size * 0.085)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx, cy + size * 0.48)
  ctx.bezierCurveTo(
    cx + size * 0.16,
    cy + size * 0.92,
    cx - size * 0.12,
    cy + size * 1.38,
    cx + size * 0.06,
    cy + size * 1.86,
  )
  ctx.stroke()
  ctx.restore()

  // Sculpted botanical leaves with cyan/indigo/amber highlights
  const drawLeaf = (ox, oy, angle, len, wid, c1, c2, c3) => {
    ctx.save()
    ctx.translate(ox, oy)
    ctx.rotate(angle)

    const lg = ctx.createLinearGradient(0, 0, len, 0)
    lg.addColorStop(0, c1)
    lg.addColorStop(0.5, c2)
    lg.addColorStop(1, c3)

    ctx.fillStyle = lg
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(len * 0.28, -wid, len * 0.8, -wid * 0.78, len, 0)
    ctx.bezierCurveTo(len * 0.8, wid * 0.78, len * 0.28, wid, 0, 0)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = c3
    ctx.lineWidth = Math.max(2, size * 0.02)
    ctx.stroke()
    ctx.restore()
  }

  // Left mid leaf (indigo -> electric cyan)
  drawLeaf(
    cx - size * 0.02,
    cy + size * 1.02,
    2.62,
    size * 0.78,
    size * 0.28,
    '#1e1b4b',
    '#4f46e5',
    '#38bdf8',
  )
  // Right upper leaf (violet -> warm amber glint -> cyan)
  drawLeaf(
    cx + size * 0.05,
    cy + size * 0.82,
    0.46,
    size * 0.72,
    size * 0.25,
    '#312e81',
    '#fb923c',
    '#38bdf8',
  )
  // Lower left large leaf (vivid cyan-blue edge like reference)
  drawLeaf(
    cx - size * 0.04,
    cy + size * 1.42,
    2.45,
    size * 0.92,
    size * 0.31,
    '#1e1b4b',
    '#0284c7',
    '#67e8f9',
  )

  // Sculpted multi-lobe petals with deep dark creases + blazing bright rims
  const drawPetal = (angle, length, width, cBase, cMid, cTip, rim) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)

    const grad = ctx.createLinearGradient(0, 0, 0, -length)
    grad.addColorStop(0, cBase)
    grad.addColorStop(0.42, cMid)
    grad.addColorStop(0.84, cTip)
    grad.addColorStop(1, '#f8fafc')

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(
      -width * 0.96,
      -length * 0.25,
      -width * 0.88,
      -length * 0.82,
      0,
      -length,
    )
    ctx.bezierCurveTo(
      width * 0.88,
      -length * 0.82,
      width * 0.96,
      -length * 0.25,
      0,
      0,
    )
    ctx.closePath()
    ctx.fill()

    // Deep dark crease near base so each petal separates crisply in ASCII!
    const shadow = ctx.createRadialGradient(0, -length * 0.16, 0, 0, -length * 0.16, length * 0.48)
    shadow.addColorStop(0, 'rgba(6, 4, 18, 0.72)')
    shadow.addColorStop(1, 'rgba(6, 4, 18, 0)')
    ctx.fillStyle = shadow
    ctx.fill()

    // Blazing bright edge highlight (turns into crisp @@##SS on petal tips!)
    ctx.strokeStyle = rim
    ctx.lineWidth = Math.max(2.6, size * 0.028)
    ctx.stroke()
    ctx.restore()
  }

  // Outer lush ring (9 petals: deep indigo -> electric violet -> bright cyan/white rims)
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + 0.14
    const isCyan = i % 3 !== 1
    drawPetal(
      a,
      size * 1.12,
      size * 0.48,
      '#1e1b4b',
      isCyan ? '#4f46e5' : '#7c3aed',
      isCyan ? '#38bdf8' : '#c084fc',
      isCyan ? '#bae6fd' : '#f3e8ff',
    )
  }

  // Mid sculpted ring (7 petals: royal purple -> hot magenta -> luminous orchid/white)
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.52
    const warmAccent = i === 4
    drawPetal(
      a,
      size * 0.86,
      size * 0.42,
      '#2e1065',
      warmAccent ? '#ea580c' : '#a21caf',
      warmAccent ? '#fbbf24' : '#e879f9',
      warmAccent ? '#fef08a' : '#ffffff',
    )
  }

  // Inner blooming crown (5 petals: deep magenta -> electric neon pink -> white tips)
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.25
    drawPetal(
      a,
      size * 0.56,
      size * 0.34,
      '#581c87',
      '#d946ef',
      '#f472b6',
      '#ffffff',
    )
  }

  // Electric neon magenta-white flower heart
  const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.32)
  heart.addColorStop(0, '#ffffff')
  heart.addColorStop(0.28, '#f0abfc')
  heart.addColorStop(0.55, '#e879f9')
  heart.addColorStop(0.85, 'rgba(192, 38, 211, 0.55)')
  heart.addColorStop(1, 'rgba(192, 38, 211, 0)')
  ctx.fillStyle = heart
  ctx.beginPath()
  ctx.arc(cx, cy, size * 0.32, 0, Math.PI * 2)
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

    // Offscreen painted flower sprite + half-res soft glow sprite (computed ONCE on resize!)
    const flowerCanvas = document.createElement('canvas')
    const flowerCtx = flowerCanvas.getContext('2d', { alpha: true })
    const softCanvas = document.createElement('canvas')
    const softCtx = softCanvas.getContext('2d', { alpha: true })

    let rafId = 0
    let width = 0
    let height = 0
    let cellW = 14
    let cellH = 18
    let time = 0
    let lastTs = 0
    let cells = []

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const rebuildFlower = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))

      const isMobile = width < 640
      // Chunkier, bolder ASCII cells like @kail_designs's viral ASCII flower!
      cellW = isMobile ? 12 : 14
      cellH = isMobile ? 16 : 18

      canvas.width = width
      canvas.height = height
      ctx.font = `700 ${isMobile ? 13 : 15}px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      flowerCanvas.width = width
      flowerCanvas.height = height
      if (!flowerCtx) return

      paintKailFlower(flowerCtx, width, height)

      // Downscale painted flower into tiny soft-glow buffer (1/8th size) so upscaling gives
      // buttery-smooth holographic bloom strictly inside the flower silhouette at 0ms CPU cost!
      softCanvas.width = Math.max(1, Math.round(width / 10))
      softCanvas.height = Math.max(1, Math.round(height / 10))
      if (softCtx) {
        softCtx.clearRect(0, 0, softCanvas.width, softCanvas.height)
        softCtx.imageSmoothingEnabled = true
        softCtx.drawImage(flowerCanvas, 0, 0, softCanvas.width, softCanvas.height)
      }

      // Sample flower pixels at each bold ASCII cell center ONCE
      const img = flowerCtx.getImageData(0, 0, width, height).data
      const nextCells = []
      const cols = Math.ceil(width / cellW)
      const rows = Math.ceil(height / cellH)
      const cx = width * 0.5
      const cy = height * 0.37

      for (let r = 0; r < rows; r += 1) {
        const py = Math.min(height - 1, Math.floor(r * cellH + cellH * 0.5))
        for (let c = 0; c < cols; c += 1) {
          const px = Math.min(width - 1, Math.floor(c * cellW + cellW * 0.5))
          const idx = (py * width + px) * 4
          const a = img[idx + 3] / 255
          if (a < 0.16) continue

          const R = img[idx]
          const G = img[idx + 1]
          const B = img[idx + 2]
          const lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255
          const intensity = Math.min(1, lum * 0.92 + a * 0.24)
          if (intensity < 0.16) continue

          // Boost bright glyphs toward crisp luminous white/cyan/magenta
          const boost = intensity > 0.72 ? 48 : 22
          const br = Math.min(255, Math.round(R + boost))
          const bg = Math.min(255, Math.round(G + boost))
          const bb = Math.min(255, Math.round(B + boost))
          const alpha = Math.min(1, 0.52 + intensity * 0.52)

          const dist = Math.hypot(px - cx, py - cy)
          nextCells.push({
            x: c * cellW,
            y: r * cellH,
            baseIdx: Math.min(RAMP_LEN, Math.floor(intensity * RAMP_LEN)),
            wavePhase: dist * 0.026 + (c * 0.18 - r * 0.12),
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

      const breathe = 1 + 0.024 * Math.sin(t * 1.4) + warp * 1.05
      const tilt = Math.sin(t * 0.75) * 0.02 + pointer.x * 0.032
      const shiftX = -pointer.x * 18
      const shiftY = -pointer.y * 12 + Math.sin(t * 1.1) * 4

      ctx.save()
      ctx.translate(width * 0.5 + shiftX, height * 0.42 + shiftY)
      ctx.rotate(tilt)
      ctx.scale(breathe, breathe)
      ctx.translate(-width * 0.5, -height * 0.42)

      // 1. Soft holographic bloom strictly inside the flower silhouette (GPU bilinear blit!)
      ctx.imageSmoothingEnabled = true
      ctx.globalAlpha = Math.max(0, 0.88 - warp * 0.45)
      ctx.drawImage(softCanvas, 0, 0, width, height)

      // 2. Bold, crisp ASCII characters rippling organically across the petals & stem!
      ctx.globalAlpha = Math.max(0, 1 - warp * 0.5)
      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i]
        const ripple = Math.sin(t * 2.8 - cell.wavePhase)
        const offset = ripple > 0.65 ? 1 : ripple < -0.78 ? -1 : 0
        const gIdx = Math.max(1, Math.min(RAMP_LEN, cell.baseIdx + offset))
        ctx.fillStyle = cell.color
        ctx.fillText(RAMP[gIdx], cell.x, cell.y)
      }

      ctx.restore()
    }

    const tick = (ts) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden) return
      if (lastTs && ts - lastTs < 30) return
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.03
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
