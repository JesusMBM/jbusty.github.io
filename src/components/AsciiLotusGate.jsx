import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AsciiScramble, EASE_OUT_EXPO } from '../motion/primitives'

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
const RAMP_LEN = RAMP.length - 1

// Obsidian -> Electric Violet -> Iris -> Orchid -> Luminous White-Lavender
const PALETTE = [
  'rgba(91, 33, 182, 0.22)',
  'rgba(124, 58, 237, 0.42)',
  'rgba(139, 92, 246, 0.62)',
  'rgba(167, 139, 250, 0.78)',
  'rgba(192, 132, 252, 0.90)',
  'rgba(216, 180, 254, 0.96)',
  'rgba(248, 245, 255, 1.0)',
]

// Pure 2D signed-distance-inspired lotus petal field with 3 concentric tiers,
// 3D cupped lighting, glowing stamen core, and calm concentric water ripples.
function sampleLotus(x, y, t, bloom, warp) {
  // Subtle organic breathing + warp zoom when entering
  const zoom = 1 / (1 + warp * 1.45)
  const px = x * zoom
  const py = (y + 0.04) * zoom

  const r = Math.hypot(px, py)
  const theta = Math.atan2(py, px)

  // Gentle water ripples radiating underneath the lotus
  const ripple =
    Math.exp(-Math.pow((r - (0.86 + 0.04 * Math.sin(t * 1.1))) * 3.8, 2)) *
    (0.24 + 0.12 * Math.sin(r * 22 - t * 2.4))

  // Expanding ASCII shockwave ring during entry warp
  const shockR = warp * 1.65
  const shock =
    warp > 0.01
      ? Math.exp(-Math.pow((r - shockR) * 7.5, 2)) * (1.15 - warp * 0.45)
      : 0

  // Helper for one tier of pointed cupped lotus petals
  const petalTier = (count, radius, widthSharpness, angleOffset, lift, sheen) => {
    const a = theta + angleOffset
    // Fold angle into [-pi/count, pi/count] for each petal
    const sector = (Math.PI * 2) / count
    const local = ((a % sector) + sector * 1.5) % sector - sector * 0.5
    const normA = Math.abs(local) / (sector * 0.5) // 0 at petal centerline, 1 at edge

    // Pointed lotus petal silhouette: broad belly, tapered tip
    const petalLen = radius * Math.pow(Math.max(0, Math.cos(normA * Math.PI * 0.5)), widthSharpness)
    if (petalLen <= 0.001 || r > petalLen) return 0

    const u = r / petalLen // 0 at base, 1 at tip
    // Cupped 3D shading: bright ridge along center vein & luminous tip edge
    const ridge = Math.exp(-Math.pow(normA * 2.3, 2)) * 0.45
    const rim = Math.exp(-Math.pow((1 - u) * 5.2, 2)) * 0.55
    const edgeRim = Math.exp(-Math.pow((1 - normA) * 4.5, 2)) * Math.sin(u * Math.PI) * 0.34
    const body = Math.sin(u * Math.PI) * (0.48 + 0.25 * Math.cos(normA * Math.PI * 0.5))

    // Directional top-left 3D light
    const light = 0.72 + 0.28 * Math.cos(a + 0.75)

    return Math.min(1, (body + ridge + rim + edgeRim) * light * sheen + lift * u * 0.22)
  }

  const rot = t * 0.14 + warp * 0.85
  const breathe = 1 + 0.045 * Math.sin(t * 1.35) + bloom * 0.28

  // 3 layered tiers of lotus petals (outer -> mid -> inner crown)
  const outer = petalTier(10, 0.84 * breathe, 0.62, rot * 0.45, 0.18, 0.78)
  const mid = petalTier(8, 0.64 * breathe, 0.56, -rot * 0.55 + Math.PI / 8, 0.28, 0.92)
  const inner = petalTier(6, 0.41 * breathe, 0.50, rot * 0.75, 0.38, 1.05)

  // Glowing stamen crown & luminous center
  const coreRing = Math.exp(-Math.pow((r - 0.16 * breathe) * 14, 2)) * (0.72 + 0.28 * Math.sin(theta * 12 + t * 2.2))
  const coreGlow = Math.exp(-r * r * 38) * (0.92 + 0.18 * Math.sin(t * 2.4))

  // Combine with natural layering (inner petals sit on top of outer)
  let val = Math.max(ripple, outer * 0.82)
  if (mid > 0.05) val = Math.max(val * 0.45, mid)
  if (inner > 0.05) val = Math.max(val * 0.38, inner)
  val = Math.max(val, coreRing, coreGlow) + shock

  // Subtle floating ASCII stardust around the lotus
  const dust =
    Math.sin(px * 19 + t * 0.9) *
    Math.cos(py * 17 - t * 1.15) *
    Math.exp(-Math.pow(r - 0.98, 2) * 3.2)
  if (dust > 0.62) {
    val = Math.max(val, (dust - 0.52) * 1.15)
  }

  return Math.max(0, Math.min(1, val))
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

    const delay = reduced ? 240 : 760
    window.setTimeout(() => {
      onEnter()
      exitingRef.current = false
      setExiting(false)
    }, delay)
  }

  // Allow Enter or Space to trigger entry while gate is open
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

  // Lock body scroll while splash gate is active
  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  // Real-time 60fps ASCII Lotus Canvas renderer
  useEffect(() => {
    if (!open) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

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
      ctx.font = `500 ${fontSize}px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      cols = Math.ceil(width / cellW)
      rows = Math.ceil(height / cellH)
    }

    const drawFrame = (t, now) => {
      ctx.clearRect(0, 0, width, height)

      pointer.x += (pointer.tx - pointer.x) * 0.07
      pointer.y += (pointer.ty - pointer.y) * 0.07

      let warp = 0
      if (exitingRef.current && !reduced) {
        const elapsed = Math.max(0, (now - warpStartRef.current) / 760)
        // Ease-in-out cubic acceleration into bloom warp
        warp = Math.min(1, elapsed * elapsed * (3 - 2 * elapsed))
      }

      const aspect = width / Math.max(1, height)
      const scale = width < 640 ? 1.18 : 1.04
      const buckets = PALETTE.map(() => [])

      for (let r = 0; r < rows; r += 1) {
        const ny = ((r + 0.5) / rows - 0.44) * 2 * scale
        const y = r * cellH
        for (let c = 0; c < cols; c += 1) {
          const nx = ((c + 0.5) / cols - 0.5) * 2 * aspect * scale

          const intensity = sampleLotus(
            nx - pointer.x * 0.14,
            ny - pointer.y * 0.14,
            t,
            warp * 0.9,
            warp,
          )

          if (intensity < 0.09) continue

          const glyphIndex = Math.min(RAMP_LEN, Math.floor(intensity * RAMP_LEN))
          const ch = RAMP[glyphIndex]
          if (ch === ' ') continue

          const colorIndex = Math.min(
            PALETTE.length - 1,
            Math.floor(intensity * PALETTE.length),
          )
          buckets[colorIndex].push(ch, c * cellW, y)
        }
      }

      for (let b = 0; b < buckets.length; b += 1) {
        const list = buckets[b]
        if (list.length === 0) continue
        ctx.fillStyle = PALETTE[b]
        for (let i = 0; i < list.length; i += 3) {
          ctx.fillText(list[i], list[i + 1], list[i + 2])
        }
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
            scale: reduced ? 1 : 1.08,
            transition: { duration: reduced ? 0.25 : 0.65, ease: EASE_OUT_EXPO },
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
              <span className="lotus-enter-glow" aria-hidden="true" />
              <span className="lotus-enter-label">
                {exiting ? 'Entering…' : 'Enter portfolio'}
              </span>
              <span className="lotus-enter-arrow" aria-hidden="true">→</span>
            </button>
            <p className="lotus-hint">Click the lotus or press Enter</p>
          </motion.div>

          <div className="lotus-chrome lotus-chrome-bottom">
            <span className="lotus-meta">└─ ASCII_LOTUS // 60FPS</span>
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
