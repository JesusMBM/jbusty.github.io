import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
const RAMP_LEN = RAMP.length - 1

// Obsidian -> Electric Violet -> Iris -> Orchid -> Cyan Highlight -> Luminous Lavender
const PALETTE = [
  'rgba(124, 58, 237, 0.18)',
  'rgba(124, 58, 237, 0.32)',
  'rgba(139, 92, 246, 0.48)',
  'rgba(167, 139, 250, 0.62)',
  'rgba(216, 180, 254, 0.78)',
  'rgba(103, 232, 249, 0.84)',
  'rgba(248, 245, 255, 0.96)',
]

function sampleWave(nx, ny, t, mx, my, hasMouse) {
  const dx = nx - mx
  const dy = ny - my
  const dist = Math.hypot(dx, dy)

  const v1 = Math.sin(nx * 5.2 + t * 0.95)
  const v2 = Math.cos(ny * 4.4 - t * 0.72)
  const v3 = Math.sin((nx * 3.1 + ny * 2.8) + t * 0.55)
  const swirl = Math.sin(Math.hypot(nx - 0.12, ny + 0.04) * 7.2 - t * 1.45)

  let val = (v1 * 0.28 + v2 * 0.26 + v3 * 0.22 + swirl * 0.34 + 1.1) * 0.45

  if (hasMouse) {
    const ripple = Math.exp(-dist * 3.4) * (0.48 + 0.16 * Math.sin(dist * 18 - t * 4.2))
    val += ripple
  }

  return Math.max(0, Math.min(1, val))
}

function sampleOrbit(nx, ny, t, mx, my, hasMouse) {
  // Parametric luminous 3D torus + orbital ring interference field
  const cx = hasMouse ? (mx - 0.5) * 0.22 : 0
  const cy = hasMouse ? (my - 0.5) * 0.16 : 0
  const x = (nx - 0.5 - cx) * 2.15
  const y = (ny - 0.5 - cy) * 1.35

  const r = Math.hypot(x, y)
  const a = Math.atan2(y, x)

  const ring1 = Math.exp(-Math.pow((r - (0.58 + 0.08 * Math.sin(a * 3 + t * 1.2))) * 4.6, 2))
  const ring2 = Math.exp(-Math.pow((r - (0.31 + 0.05 * Math.cos(a * 2 - t * 1.6))) * 6.0, 2))
  const spiral = 0.5 + 0.5 * Math.sin(a * 4 - r * 9.5 + t * 2.1)
  const core = Math.exp(-r * r * 6.5) * (0.55 + 0.45 * Math.sin(t * 2.0 + r * 8))

  let val = ring1 * (0.55 + 0.45 * spiral) + ring2 * 0.62 + core * 0.68
  val += 0.14 * Math.sin(x * 6 + t) * Math.cos(y * 6 - t * 0.8)

  return Math.max(0, Math.min(1, val))
}

function sampleSignal(col, row, cols, rows, t, mx, my, hasMouse) {
  // Vertical cyber-telemetry streams + harmonic scanline
  const seed = Math.sin(col * 12.9898) * 43758.5453
  const speed = 1.6 + (seed - Math.floor(seed)) * 3.4
  const offset = (seed * 7.13) % rows
  const head = (t * speed * 4.2 + offset) % (rows + 14)
  const trail = head - row

  let val = 0
  if (trail >= 0 && trail < 14) {
    val = Math.pow(1 - trail / 14, 1.85) * 0.92
  }

  const nx = col / Math.max(1, cols)
  const ny = row / Math.max(1, rows)
  const scan = Math.exp(-Math.pow((ny - ((t * 0.18) % 1.2 - 0.1)) * 12, 2)) * 0.28
  val += scan

  if (hasMouse) {
    const d = Math.hypot(nx - mx, ny - my)
    val += Math.exp(-d * 4.2) * 0.45
  }

  return Math.max(0, Math.min(1, val))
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
    let isVisible = true
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let cellW = 11
    let cellH = 16
    let fontSize = 12
    let time = 0
    let lastTs = 0

    const pointer = { x: 0.65, y: 0.42, tx: 0.65, ty: 0.42, active: false }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))

      const isMobile = width < 640
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5)

      cellW = isMobile ? 13 : 11
      cellH = isMobile ? 19 : 16
      fontSize = isMobile ? 13 : 12

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `500 ${fontSize}px "DM Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      cols = Math.ceil(width / cellW)
      rows = Math.ceil(height / cellH)
    }

    const drawFrame = (t) => {
      ctx.clearRect(0, 0, width, height)

      // Smooth pointer easing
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

          if (intensity < 0.11) continue

          const colorIndex = Math.min(
            PALETTE.length - 1,
            Math.floor(intensity * PALETTE.length),
          )

          if (activeMode === 'dotted') {
            const radius = 0.8 + intensity * (cellW * 0.36)
            buckets[colorIndex].push(radius, c * cellW + cellW * 0.5, y + cellH * 0.5)
            continue
          }

          const glyphIndex = Math.min(RAMP_LEN, Math.floor(intensity * RAMP_LEN))
          const ch = RAMP[glyphIndex]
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
            ctx.arc(cx, cy, rad, 0, Math.PI * 2)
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
      rafId = 0
      if (!isVisible) return

      if (!lastTs) lastTs = ts
      const dt = Math.min(0.05, (ts - lastTs) / 1000)
      lastTs = ts

      if (!pausedRef.current && !reduced) {
        time += dt
      }

      drawFrame(time)

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const start = () => {
      if (rafId) return
      lastTs = 0
      rafId = window.requestAnimationFrame(tick)
    }

    const stop = () => {
      if (!rafId) return
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }

    resize()
    drawFrame(1.4)

    if (!reduced) {
      start()
    }

    const ro = new ResizeObserver(() => {
      resize()
      drawFrame(time || 1.4)
    })
    ro.observe(canvas)

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true
        if (isVisible && !reduced) start()
        else stop()
      },
      { threshold: 0.02 },
    )
    io.observe(canvas)

    const onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect()
      if (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      ) {
        pointer.tx = (event.clientX - rect.left) / Math.max(1, rect.width)
        pointer.ty = (event.clientY - rect.top) / Math.max(1, rect.height)
        pointer.active = true
      } else {
        pointer.active = false
      }
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    if (isFinePointer && !reduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      document.addEventListener('pointerleave', onPointerLeave)
    }

    return () => {
      stop()
      ro.disconnect()
      io.disconnect()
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
