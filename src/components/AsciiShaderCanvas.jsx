import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

const PALETTE = [
  'rgba(124, 58, 237, 0.22)',
  'rgba(139, 92, 246, 0.38)',
  'rgba(167, 139, 250, 0.56)',
  'rgba(216, 180, 254, 0.74)',
  'rgba(103, 232, 249, 0.82)',
  'rgba(248, 245, 255, 0.94)',
]

function sampleWave(nx, ny, t, mx, my, hasMouse) {
  const v1 = Math.sin(nx * 5.0 + t * 0.85)
  const v2 = Math.cos(ny * 4.2 - t * 0.65)
  const v3 = Math.sin(nx * 2.8 + ny * 2.6 + t * 0.5)
  let val = (v1 * 0.34 + v2 * 0.32 + v3 * 0.34 + 1.0) * 0.44

  if (hasMouse) {
    const dx = nx - mx
    const dy = ny - my
    const d2 = dx * dx + dy * dy
    if (d2 < 0.22) {
      val += Math.exp(-d2 * 14) * 0.48
    }
  }

  return val < 0 ? 0 : val > 1 ? 1 : val
}

function sampleOrbit(nx, ny, t, mx, my, hasMouse) {
  const cx = hasMouse ? (mx - 0.5) * 0.2 : 0
  const cy = hasMouse ? (my - 0.5) * 0.14 : 0
  const x = (nx - 0.5 - cx) * 2.1
  const y = (ny - 0.5 - cy) * 1.35

  const r2 = x * x + y * y
  const r = Math.sqrt(r2)
  const a = Math.atan2(y, x)

  const d1 = (r - (0.58 + 0.08 * Math.sin(a * 3 + t * 1.1))) * 4.6
  const d2 = (r - (0.31 + 0.05 * Math.cos(a * 2 - t * 1.4))) * 6.0
  const ring1 = Math.exp(-(d1 * d1))
  const ring2 = Math.exp(-(d2 * d2))
  const core = Math.exp(-r2 * 6.5) * 0.65

  const val = ring1 * 0.82 + ring2 * 0.62 + core
  return val > 1 ? 1 : val
}

function sampleSignal(col, row, cols, rows, t, mx, my, hasMouse) {
  const seed = Math.sin(col * 12.9898) * 43758.5453
  const frac = seed - Math.floor(seed)
  const speed = 1.5 + frac * 3.0
  const head = (t * speed * 3.6 + frac * rows) % (rows + 12)
  const trail = head - row

  let val = 0
  if (trail >= 0 && trail < 12) {
    const u = 1 - trail / 12
    val = u * u * 0.92
  }

  if (hasMouse) {
    const dx = col / Math.max(1, cols) - mx
    const dy = row / Math.max(1, rows) - my
    const d2 = dx * dx + dy * dy
    if (d2 < 0.12) val += Math.exp(-d2 * 18) * 0.42
  }

  return val > 1 ? 1 : val
}

export default function AsciiShaderCanvas({ mode = 'wave', paused = false, fullPage = false }) {
  const canvasRef = useRef(null)
  const reduced = useReducedMotion() === true
  const modeRef = useRef(mode)
  const pausedRef = useRef(paused)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    let rafId = 0
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let cellW = 16
    let cellH = 22
    let time = 0
    let lastTs = 0

    const pointer = { x: 0.65, y: 0.42, tx: 0.65, ty: 0.42, active: false }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))

      const isMobile = width < 640
      cellW = isMobile ? 18 : 16
      cellH = isMobile ? 24 : 22

      // Native 1x DPR for ambient background = 2.25x-4x less GPU fill rate!
      canvas.width = width
      canvas.height = height
      ctx.font = `500 ${isMobile ? 13 : 13}px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      cols = Math.ceil(width / cellW)
      rows = Math.ceil(height / cellH)
    }

    const drawFrame = (t) => {
      ctx.clearRect(0, 0, width, height)

      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08

      const activeMode = modeRef.current
      const buckets = PALETTE.map(() => [])

      for (let r = 0; r < rows; r += 1) {
        const ny = r / Math.max(1, rows)
        const y = r * cellH
        for (let c = 0; c < cols; c += 1) {
          const nx = c / Math.max(1, cols)

          let intensity
          if (activeMode === 'orbit') {
            intensity = sampleOrbit(nx, ny, t, pointer.x, pointer.y, pointer.active)
          } else if (activeMode === 'signal') {
            intensity = sampleSignal(c, r, cols, rows, t, pointer.x, pointer.y, pointer.active)
          } else {
            intensity = sampleWave(nx, ny, t, pointer.x, pointer.y, pointer.active)
          }

          if (intensity < 0.16) continue

          const colorIndex = Math.min(
            PALETTE.length - 1,
            Math.floor(intensity * PALETTE.length),
          )

          if (activeMode === 'dotted') {
            const radius = 1.0 + intensity * (cellW * 0.28)
            buckets[colorIndex].push(radius, c * cellW + cellW * 0.5, y + cellH * 0.5)
            continue
          }

          const ch = RAMP[Math.min(RAMP_LEN, Math.floor(intensity * RAMP_LEN))]
          if (ch === ' ') continue

          buckets[colorIndex].push(ch, c * cellW, y)
        }
      }

      for (let b = 0; b < buckets.length; b += 1) {
        const list = buckets[b]
        if (list.length === 0) continue
        ctx.fillStyle = PALETTE[b]
        if (activeMode === 'dotted') {
          ctx.beginPath()
          for (let i = 0; i < list.length; i += 3) {
            const rad = list[i]
            const cx = list[i + 1]
            const cy = list[i + 2]
            ctx.moveTo(cx + rad, cy)
            ctx.arc(cx, cy, rad, 0, 6.2831853)
          }
          ctx.fill()
        } else {
          for (let i = 0; i < list.length; i += 3) {
            ctx.fillText(list[i], list[i + 1], list[i + 2])
          }
        }
      }
    }

    const tick = (ts) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden || pausedRef.current) return
      // Throttle ambient background to ~24fps (42ms) — super smooth waves, ultra-light CPU/GPU!
      if (lastTs && ts - lastTs < 42) return
      const dt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.042
      lastTs = ts
      time += dt
      drawFrame(time)
    }

    resize()
    drawFrame(1.4)

    if (!reduced) {
      rafId = window.requestAnimationFrame(tick)
    }

    const ro = new ResizeObserver(() => {
      resize()
      drawFrame(time || 1.4)
    })
    ro.observe(canvas)

    const onPointerMove = (event) => {
      pointer.tx = event.clientX / Math.max(1, window.innerWidth)
      pointer.ty = event.clientY / Math.max(1, window.innerHeight)
      pointer.active = true
    }

    const onPointerLeave = () => {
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
  }, [reduced])

  return (
    <div className={fullPage ? 'ascii-stage-bg ascii-fullpage-bg' : 'ascii-stage-bg'} aria-hidden="true">
      <div className="ascii-aurora" />
      <canvas ref={canvasRef} className="ascii-canvas" />
      <div className="ascii-vignette" />
    </div>
  )
}
