import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO } from '../motion/primitives'

const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

// Paints a sculpted rose/lotus blossom + curved stem + 3 leaves strictly against pure black
// so the ASCII silhouette pops with razor contrast on both desktop and portrait mobile screens.
function paintKailFlower(ctx, w, h, isMobile) {
  ctx.clearRect(0, 0, w, h)

  const cx = w * 0.5
  const cy = isMobile ? h * 0.33 : h * 0.37
  const size = isMobile
    ? Math.min(w * 0.43, h * 0.24)
    : Math.min(w * 0.42, h * 0.31)

  // 1. Curved botanical stem flowing downward
  ctx.save()
  const stemGrad = ctx.createLinearGradient(cx, cy + size * 0.45, cx, cy + size * 1.82)
  stemGrad.addColorStop(0, '#a855f7')
  stemGrad.addColorStop(0.5, '#6366f1')
  stemGrad.addColorStop(1, '#22d3ee')
  ctx.strokeStyle = stemGrad
  ctx.lineWidth = Math.max(8, size * 0.085)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx, cy + size * 0.48)
  ctx.bezierCurveTo(
    cx + size * 0.16,
    cy + size * 0.9,
    cx - size * 0.12,
    cy + size * 1.35,
    cx + size * 0.06,
    cy + size * 1.82,
  )
  ctx.stroke()
  ctx.restore()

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

  drawLeaf(
    cx - size * 0.02,
    cy + size * 1.0,
    2.62,
    size * 0.76,
    size * 0.27,
    '#1e1b4b',
    '#4f46e5',
    '#38bdf8',
  )
  drawLeaf(
    cx + size * 0.05,
    cy + size * 0.8,
    0.46,
    size * 0.7,
    size * 0.24,
    '#312e81',
    '#fb923c',
    '#38bdf8',
  )
  drawLeaf(
    cx - size * 0.04,
    cy + size * 1.38,
    2.45,
    size * 0.88,
    size * 0.29,
    '#1e1b4b',
    '#0284c7',
    '#67e8f9',
  )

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

    const shadow = ctx.createRadialGradient(0, -length * 0.16, 0, 0, -length * 0.16, length * 0.48)
    shadow.addColorStop(0, 'rgba(6, 4, 18, 0.72)')
    shadow.addColorStop(1, 'rgba(6, 4, 18, 0)')
    ctx.fillStyle = shadow
    ctx.fill()

    ctx.strokeStyle = rim
    ctx.lineWidth = Math.max(2.4, size * 0.028)
    ctx.stroke()
    ctx.restore()
  }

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

    const flowerCanvas = document.createElement('canvas')
    const flowerCtx = flowerCanvas.getContext('2d', { alpha: true })
    const softCanvas = document.createElement('canvas')
    const softCtx = softCanvas.getContext('2d', { alpha: true })

    let rafId = 0
    let width = 0
    let height = 0
    let isMobile = false
    let cellW = 14
    let cellH = 18
    let time = 0
    let lastTs = 0
    let cells = []

    const pointer = {
      nx: 0,
      ny: 0,
      tnx: 0,
      tny: 0,
      px: 0,
      py: 0,
      tpx: 0,
      tpy: 0,
      active: false,
    }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const rebuildFlower = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      isMobile = width < 640

      cellW = isMobile ? 13 : 14
      cellH = isMobile ? 17 : 18

      canvas.width = width
      canvas.height = height
      ctx.font = `700 ${isMobile ? 13 : 15}px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      flowerCanvas.width = width
      flowerCanvas.height = height
      if (!flowerCtx) return

      paintKailFlower(flowerCtx, width, height, isMobile)

      softCanvas.width = Math.max(1, Math.round(width / 10))
      softCanvas.height = Math.max(1, Math.round(height / 10))
      if (softCtx) {
        softCtx.clearRect(0, 0, softCanvas.width, softCanvas.height)
        softCtx.imageSmoothingEnabled = true
        softCtx.drawImage(flowerCanvas, 0, 0, softCanvas.width, softCanvas.height)
      }

      const img = flowerCtx.getImageData(0, 0, width, height).data
      const nextCells = []
      const cols = Math.ceil(width / cellW)
      const rows = Math.ceil(height / cellH)
      const cx = width * 0.5
      const cy = isMobile ? height * 0.33 : height * 0.37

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

      // Smooth spring-like cursor tracking on desktop
      if (isFinePointer && !isMobile) {
        pointer.nx += (pointer.tnx - pointer.nx) * 0.085
        pointer.ny += (pointer.tny - pointer.ny) * 0.085
        pointer.px += (pointer.tpx - pointer.px) * 0.14
        pointer.py += (pointer.tpy - pointer.py) * 0.14
      }

      let warp = 0
      if (exitingRef.current && !reduced) {
        const elapsed = Math.max(0, (now - warpStartRef.current) / 720)
        warp = Math.min(1, elapsed * elapsed * (3 - 2 * elapsed))
      }

      const breathe = 1 + 0.024 * Math.sin(t * 1.4) + warp * 1.05
      // Desktop: flower magnetically follows & tilts toward mouse; Mobile: gentle botanical sway
      const shiftX = isFinePointer && !isMobile ? pointer.nx * Math.min(82, width * 0.075) : 0
      const shiftY =
        (isFinePointer && !isMobile ? pointer.ny * Math.min(52, height * 0.065) : 0) +
        Math.sin(t * 1.1) * 4
      const tilt =
        Math.sin(t * 0.75) * 0.02 +
        (isFinePointer && !isMobile ? pointer.nx * 0.11 : 0)

      const pivotY = isMobile ? height * 0.36 : height * 0.42

      ctx.save()
      ctx.translate(width * 0.5 + shiftX, pivotY + shiftY)
      ctx.rotate(tilt)
      ctx.scale(breathe, breathe)
      ctx.translate(-width * 0.5, -pivotY)

      // 1. Soft holographic bloom strictly inside the flower silhouette
      ctx.imageSmoothingEnabled = true
      ctx.globalAlpha = Math.max(0, 0.88 - warp * 0.45)
      ctx.drawImage(softCanvas, 0, 0, width, height)

      // 2. Bold ASCII characters rippling across the petals (+ interactive cursor brush on desktop!)
      ctx.globalAlpha = Math.max(0, 1 - warp * 0.5)
      const useCursorBrush = isFinePointer && !isMobile && pointer.active && warp < 0.05
      const localMouseX = pointer.px - shiftX
      const localMouseY = pointer.py - shiftY
      const brushRadius = 115
      const brushR2 = brushRadius * brushRadius

      for (let i = 0; i < cells.length; i += 1) {
        const cell = cells[i]
        const ripple = Math.sin(t * 2.8 - cell.wavePhase)
        let offset = ripple > 0.65 ? 1 : ripple < -0.78 ? -1 : 0
        let drawX = cell.x
        let drawY = cell.y
        let fill = cell.color

        if (useCursorBrush) {
          const dx = cell.x - localMouseX
          const dy = cell.y - localMouseY
          const d2 = dx * dx + dy * dy
          if (d2 < brushR2 && d2 > 1) {
            const dist = Math.sqrt(d2)
            const pull = 1 - dist / brushRadius
            const push = pull * pull * 14
            drawX += (dx / dist) * push
            drawY += (dy / dist) * push
            offset += pull > 0.45 ? 2 : 1
            if (pull > 0.5) fill = 'rgba(248, 245, 255, 0.98)'
          }
        }

        const gIdx = Math.max(1, Math.min(RAMP_LEN, cell.baseIdx + offset))
        ctx.fillStyle = fill
        ctx.fillText(RAMP[gIdx], drawX, drawY)
      }

      ctx.restore()
    }

    const tick = (ts) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden) return
      const minDelta = isMobile ? 42 : 28 // ~24fps on mobile, ~36fps on desktop
      if (lastTs && ts - lastTs < minDelta) return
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
      pointer.tnx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      pointer.tny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
      pointer.tpx = event.clientX
      pointer.tpy = event.clientY
      pointer.active = true
    }

    const onPointerLeave = () => {
      pointer.tnx = 0
      pointer.tny = 0
      pointer.active = false
    }

    if (isFinePointer && !reduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      document.addEventListener('pointerleave', onPointerLeave)
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      ro.disconnect()
      if (isFinePointer && !reduced) {
        window.removeEventListener('pointermove', onPointerMove)
        document.removeEventListener('pointerleave', onPointerLeave)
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
            <p className="lotus-hint">Tap or click the flower to enter</p>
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
