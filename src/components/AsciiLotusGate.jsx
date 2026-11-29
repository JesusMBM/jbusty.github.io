import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO } from '../motion/primitives'

const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

// Precomputed iridescent palette buckets (zero string allocation per cell per frame!)
const GLYPH_PALETTE = [
  'rgba(124, 58, 237, 0.52)',
  'rgba(147, 51, 234, 0.66)',
  'rgba(167, 139, 250, 0.78)',
  'rgba(216, 180, 254, 0.90)',
  'rgba(232, 121, 249, 0.94)',
  'rgba(248, 245, 255, 0.98)',
  // Cyan highlights (indices 6..8)
  'rgba(56, 189, 248, 0.74)',
  'rgba(103, 232, 249, 0.90)',
  'rgba(224, 242, 254, 0.98)',
]

function sampleHolographicFlower(x, y, t, warp) {
  const zoom = 1 / (1 + warp * 1.55)
  const px = x * zoom
  const py = y * zoom

  const fx = px
  const fy = py + 0.16
  const r2 = fx * fx + fy * fy
  const r = Math.sqrt(r2)
  const theta = Math.atan2(fy, fx)

  const breathe = 1 + 0.04 * Math.sin(t * 1.25) + warp * 0.32
  const rot = t * 0.11 + warp * 0.7

  let shock = 0
  if (warp > 0.01) {
    const dShock = (r - warp * 1.75) * 7.2
    shock = Math.exp(-dShock * dShock) * (1.2 - warp * 0.45)
  }

  let flowerVal = 0
  let flowerEdge = 0

  // Quick bounding check for flower head
  if (r < 0.72 * breathe) {
    const evalTier = (count, radius, sharpness, angleOff, weight) => {
      const a = theta + angleOff
      const sector = 6.28318530718 / count
      const local = (((a % sector) + sector * 1.5) % sector) - sector * 0.5
      const normA = Math.abs(local) / (sector * 0.5)

      const cosA = Math.cos(normA * 1.5707963)
      if (cosA <= 0.001) return null
      const pLen = radius * Math.pow(cosA, sharpness)
      if (r > pLen) return null

      const u = r / pLen
      const sinU = Math.sin(u * 3.14159265)
      const body = sinU * (0.46 + 0.24 * cosA)
      const vein = Math.exp(-(normA * normA * 5.76)) * 0.36
      const tipD = (1 - u) * 5.8
      const tipRim = Math.exp(-(tipD * tipD)) * 0.62
      const sideD = (1 - normA) * 5.0
      const sideRim = Math.exp(-(sideD * sideD)) * sinU * 0.42
      const light = 0.72 + 0.28 * Math.cos(a + 0.6)

      return {
        val: Math.min(1, (body + vein + tipRim * 0.72 + sideRim * 0.6) * light * weight),
        edge: Math.min(1, (tipRim + sideRim) * weight),
      }
    }

    const outer = evalTier(9, 0.58 * breathe, 0.58, rot * 0.4, 0.84)
    if (outer) {
      flowerVal = outer.val
      flowerEdge = outer.edge
    }
    const mid = evalTier(7, 0.44 * breathe, 0.52, -rot * 0.5 + 0.4488, 0.96)
    if (mid && mid.val > 0.08) {
      flowerVal = Math.max(flowerVal * 0.45, mid.val)
      flowerEdge = Math.max(flowerEdge * 0.5, mid.edge)
    }
    const inner = evalTier(5, 0.28 * breathe, 0.46, rot * 0.65, 1.08)
    if (inner && inner.val > 0.08) {
      flowerVal = Math.max(flowerVal * 0.4, inner.val)
      flowerEdge = Math.max(flowerEdge * 0.5, inner.edge)
    }
  }

  const heart = r2 < 0.14 ? Math.exp(-r2 * 36) * (0.98 + 0.16 * Math.sin(t * 2.2)) : 0
  flowerVal = Math.max(flowerVal, heart)

  // Curved stem
  let stemVal = 0
  if (py > 0.18 && py < 1.08 && Math.abs(px) < 0.18) {
    const dy = py - 0.18
    const sCurve = Math.sin(dy * 3.4) * 0.075 - dy * 0.04
    const dStem = Math.abs(px - sCurve)
    const stemW = 0.028 * (1 - dy * 0.22)
    if (dStem < stemW * 2.4) {
      const ds = dStem / stemW
      stemVal = Math.exp(-(ds * ds)) * 0.72 * Math.min(1, (1.08 - py) * 3)
    }
  }

  // Sculpted leaves
  let leafVal = 0
  let leafEdge = 0
  if (py > 0.28 && py < 1.05 && Math.abs(px) < 0.48) {
    const evalLeaf = (cx, cy, ca, sa, len, width) => {
      const dx = px - cx
      const dy = py - cy
      const lx = dx * ca + dy * sa
      if (lx < 0 || lx > len) return
      const ly = -dx * sa + dy * ca
      const u = lx / len
      const sinU = Math.sin(u * 3.14159265)
      const halfW = width * sinU
      const d = Math.abs(ly)
      if (halfW <= 0.001 || d > halfW) return
      const norm = d / halfW
      const rimD = (1 - norm) * 4.5
      const rim = Math.exp(-(rimD * rimD)) * 0.55
      const body = (1 - norm * 0.55) * sinU * 0.78
      const v = Math.min(1, body + rim * 0.5)
      if (v > leafVal) leafVal = v
      if (rim > leafEdge) leafEdge = rim
    }

    evalLeaf(-0.02, 0.56, -0.846, 0.533, 0.36, 0.12)
    evalLeaf(0.03, 0.42, 0.868, 0.497, 0.30, 0.105)
    evalLeaf(-0.03, 0.80, -0.751, 0.660, 0.34, 0.115)
  }

  const val = Math.max(flowerVal, stemVal, leafVal) + shock
  if (val < 0.09) return null

  const edge = Math.max(flowerEdge, leafEdge, shock * 0.85)
  const isCyan = leafVal > flowerVal || (edge > 0.44 && Math.sin(theta * 2 + r * 4 - t * 0.5) > 0.15)
  const isCore = r < 0.24 && flowerVal > 0.28

  return { val: Math.min(1, val), edge: Math.min(1, edge), isCyan, isCore }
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

    // Tiny hardware-upscaled glow buffer (zero CPU blur filter!)
    const glowCanvas = document.createElement('canvas')
    const glowCtx = glowCanvas.getContext('2d', { alpha: true })

    let rafId = 0
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let cellW = 13
    let cellH = 19
    let time = 0
    let lastTs = 0

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))

      const isMobile = width < 640
      cellW = isMobile ? 13 : 13
      cellH = isMobile ? 19 : 18

      canvas.width = width
      canvas.height = height
      ctx.font = `600 13px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      cols = Math.ceil(width / cellW)
      rows = Math.ceil(height / cellH)

      // Half-resolution offscreen buffer upscales with GPU bilinear smoothing = instant soft bloom!
      glowCanvas.width = Math.max(1, Math.ceil(cols * 0.5))
      glowCanvas.height = Math.max(1, Math.ceil(rows * 0.5))
    }

    const drawFrame = (t, now) => {
      ctx.clearRect(0, 0, width, height)
      if (glowCtx) glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height)

      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08

      let warp = 0
      if (exitingRef.current && !reduced) {
        const elapsed = Math.max(0, (now - warpStartRef.current) / 720)
        warp = Math.min(1, elapsed * elapsed * (3 - 2 * elapsed))
      }

      const aspect = width / Math.max(1, height)
      const scale = width < 640 ? 1.15 : 1.02
      const buckets = GLYPH_PALETTE.map(() => [])

      for (let r = 0; r < rows; r += 1) {
        const ny = ((r + 0.5) / rows - 0.5) * 2 * scale
        const y = r * cellH
        for (let c = 0; c < cols; c += 1) {
          const nx = ((c + 0.5) / cols - 0.5) * 2 * aspect * scale

          const s = sampleHolographicFlower(
            nx - pointer.x * 0.1,
            ny - pointer.y * 0.1,
            t,
            warp,
          )
          if (!s) continue

          if (glowCtx && (r & 1) === 0 && (c & 1) === 0) {
            glowCtx.fillStyle = s.isCore
              ? 'rgba(232, 121, 249, 0.78)'
              : s.isCyan
                ? 'rgba(56, 189, 248, 0.58)'
                : 'rgba(139, 92, 246, 0.62)'
            glowCtx.fillRect(c >> 1, r >> 1, 1, 1)
          }

          const emphasis = Math.min(1, s.val * 0.72 + s.edge * 0.55)
          if (emphasis < 0.15) continue

          const ch = RAMP[Math.min(RAMP_LEN, Math.floor(emphasis * RAMP_LEN))]
          if (ch === ' ') continue

          let bucketIdx
          if (s.isCyan) {
            bucketIdx = emphasis > 0.8 ? 8 : emphasis > 0.48 ? 7 : 6
          } else if (s.isCore) {
            bucketIdx = emphasis > 0.82 ? 5 : 4
          } else {
            bucketIdx = Math.min(4, Math.floor(emphasis * 5))
          }

          buckets[bucketIdx].push(ch, c * cellW, y)
        }
      }

      // GPU bilinear upscaled soft bloom underlay (no software blur!)
      if (glowCtx) {
        ctx.save()
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.globalAlpha = 0.72
        ctx.drawImage(glowCanvas, 0, 0, width, height)
        ctx.restore()
      }

      // Batched ASCII glyph draw (9 fillStyle switches total!)
      for (let b = 0; b < buckets.length; b += 1) {
        const list = buckets[b]
        if (list.length === 0) continue
        ctx.fillStyle = GLYPH_PALETTE[b]
        for (let i = 0; i < list.length; i += 3) {
          ctx.fillText(list[i], list[i + 1], list[i + 2])
        }
      }
    }

    const tick = (ts) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden) return
      if (lastTs && ts - lastTs < 28) return // ~36fps cap: butter smooth, low CPU
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016
      lastTs = ts
      time += dt
      drawFrame(time, ts)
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
