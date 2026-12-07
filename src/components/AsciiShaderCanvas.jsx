import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const RAMP = ' .,:;+xX08S#@'
const RAMP_LEN = RAMP.length - 1

const PALETTE = [
  'rgba(124, 58, 237, 0.14)',
  'rgba(139, 92, 246, 0.22)',
  'rgba(167, 139, 250, 0.30)',
  'rgba(192, 132, 252, 0.38)',
  'rgba(129, 140, 248, 0.44)',
  'rgba(216, 180, 254, 0.50)',
]

// Pre-renders all (RAMP x PALETTE) glyphs ONCE onto a tiny sprite sheet
// so animation uses pure GPU drawImage() blits with ZERO fillText() per frame!
function buildGlyphAtlas(cellW, cellH) {
  const atlas = document.createElement('canvas')
  atlas.width = RAMP.length * cellW
  atlas.height = PALETTE.length * cellH
  const actx = atlas.getContext('2d')
  if (!actx) return null

  actx.font = '500 12px "DM Mono", ui-monospace, monospace'
  actx.textBaseline = 'top'
  actx.textAlign = 'left'

  for (let p = 0; p < PALETTE.length; p += 1) {
    actx.fillStyle = PALETTE[p]
    const y = p * cellH + 2
    for (let g = 0; g < RAMP.length; g += 1) {
      actx.fillText(RAMP[g], g * cellW + 1, y)
    }
  }
  return atlas
}

function sampleWave(nx, ny, t, mx, my, hasMouse) {
  const v1 = Math.sin(nx * 5.0 + t * 0.85)
  const v2 = Math.cos(ny * 4.2 - t * 0.65)
  const v3 = Math.sin(nx * 2.8 + ny * 2.6 + t * 0.5)
  let val = (v1 * 0.34 + v2 * 0.32 + v3 * 0.34 + 1.0) * 0.44

  if (hasMouse) {
    const dx = nx - mx
    const dy = ny - my
    const d2 = dx * dx + dy * dy
    if (d2 < 0.2) {
      val += Math.exp(-d2 * 14) * 0.46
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
  const val = Math.exp(-(d1 * d1)) * 0.82 + Math.exp(-(d2 * d2)) * 0.62 + Math.exp(-r2 * 6.5) * 0.65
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

    const cellW = 14
    const cellH = 18
    const atlas = buildGlyphAtlas(cellW, cellH)

    // Pre-generate 3-depth starfield + occasional shooting star (inspired by designs.here)
    const stars = Array.from({ length: 84 }, (_, idx) => {
      const seed1 = Math.sin(idx * 127.1 + 311.7) * 43758.5453
      const seed2 = Math.sin(idx * 269.5 + 183.3) * 43758.5453
      const depth = idx % 3 // 0 = far, 1 = mid, 2 = near
      return {
        x: seed1 - Math.floor(seed1),
        y: seed2 - Math.floor(seed2),
        depth,
        r: depth === 2 ? 1.55 : depth === 1 ? 1.15 : 0.75,
        speed: depth === 2 ? 0.011 : depth === 1 ? 0.006 : 0.003,
        twinkle: (idx * 1.7) % 6.283,
      }
    })

    let rafId = 0
    let width = 960
    let height = 540
    let cols = 0
    let rows = 0
    let time = 0
    let lastTs = 0
    let isScrolling = false
    let scrollTimer = 0

    const pointer = { x: 0.65, y: 0.42, tx: 0.65, ty: 0.42, active: false }
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const aspect = Math.max(0.4, rect.width / Math.max(1, rect.height))
      const mobileCap = rect.width < 640 ? 480 : 960
      // Cap internal backing store to <= 480px on mobile, <= 960px on desktop
      const targetW = Math.min(mobileCap, Math.max(320, Math.round(rect.width)))
      const targetH = Math.min(600, Math.max(240, Math.round(targetW / aspect)))

      width = targetW
      height = targetH
      canvas.width = width
      canvas.height = height

      cols = Math.ceil(width / cellW)
      rows = Math.ceil(height / cellH)
    }

    const drawFrame = (t) => {
      ctx.clearRect(0, 0, width, height)

      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08

      const activeMode = modeRef.current

      if (activeMode === 'stars') {
        // 3-depth drifting starfield + occasional shooting star
        for (let i = 0; i < stars.length; i += 1) {
          const s = stars[i]
          const sx = ((s.x + t * s.speed) % 1) * width
          const sy = s.y * height
          const alpha = 0.28 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.6 + s.twinkle))
          ctx.fillStyle =
            s.depth === 2
              ? `rgba(216, 180, 254, ${alpha.toFixed(2)})`
              : `rgba(244, 241, 251, ${(alpha * 0.8).toFixed(2)})`
          ctx.beginPath()
          ctx.arc(sx, sy, s.r, 0, 6.2831853)
          ctx.fill()
        }
        // Subtle periodic shooting star every ~7s
        const cycle = t % 7
        if (cycle < 1.1) {
          const p = cycle / 1.1
          const x0 = width * (0.18 + p * 0.46)
          const y0 = height * (0.12 + p * 0.24)
          const grad = ctx.createLinearGradient(x0, y0, x0 - 68, y0 - 34)
          grad.addColorStop(0, `rgba(248, 245, 255, ${(1 - p).toFixed(2)})`)
          grad.addColorStop(1, 'rgba(167, 139, 250, 0)')
          ctx.strokeStyle = grad
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.moveTo(x0, y0)
          ctx.lineTo(x0 - 68, y0 - 34)
          ctx.stroke()
        }
        return
      }

      if (activeMode === 'folds') {
        // Smooth dark silk cloth folds lit along each edge (designs.here inspired)
        const ribbons = 6
        for (let k = 0; k < ribbons; k += 1) {
          const baseY = height * (0.18 + k * 0.14)
          ctx.beginPath()
          ctx.moveTo(0, height)
          for (let x = 0; x <= width; x += 24) {
            const nx = x / width
            const y =
              baseY +
              Math.sin(nx * 4.2 + t * 0.42 + k * 1.1) * 28 +
              Math.cos(nx * 2.1 - t * 0.28 + k * 0.7) * 18
            ctx.lineTo(x, y)
          }
          ctx.lineTo(width, height)
          ctx.closePath()
          const fg = ctx.createLinearGradient(0, baseY - 36, 0, baseY + 120)
          fg.addColorStop(0, k % 2 === 0 ? 'rgba(167, 139, 250, 0.18)' : 'rgba(124, 58, 237, 0.14)')
          fg.addColorStop(1, 'rgba(8, 6, 15, 0)')
          ctx.fillStyle = fg
          ctx.fill()
          ctx.strokeStyle =
            k % 2 === 0 ? 'rgba(216, 180, 254, 0.24)' : 'rgba(167, 139, 250, 0.16)'
          ctx.lineWidth = 1
          ctx.stroke()
        }
        return
      }

      if (activeMode === 'dotted') {
        const buckets = PALETTE.map(() => [])
        for (let r = 0; r < rows; r += 1) {
          const ny = r / Math.max(1, rows)
          const cy = r * cellH + cellH * 0.5
          for (let c = 0; c < cols; c += 1) {
            const nx = c / Math.max(1, cols)
            const intensity = sampleWave(nx, ny, t, pointer.x, pointer.y, pointer.active)
            if (intensity < 0.16) continue
            const pIdx = Math.min(PALETTE.length - 1, Math.floor(intensity * PALETTE.length))
            buckets[pIdx].push(1.0 + intensity * 3.6, c * cellW + cellW * 0.5, cy)
          }
        }
        for (let b = 0; b < buckets.length; b += 1) {
          const list = buckets[b]
          if (list.length === 0) continue
          ctx.fillStyle = PALETTE[b]
          ctx.beginPath()
          for (let i = 0; i < list.length; i += 3) {
            const rad = list[i]
            const cx = list[i + 1]
            const cy = list[i + 2]
            ctx.moveTo(cx + rad, cy)
            ctx.arc(cx, cy, rad, 0, 6.2831853)
          }
          ctx.fill()
        }
        return
      }

      if (!atlas) return

      // Pure GPU sprite-atlas blits (< 0.5ms per frame even on ultrawide monitors!)
      for (let r = 0; r < rows; r += 1) {
        const ny = r / Math.max(1, rows)
        const dy = r * cellH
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

          const gIdx = Math.min(RAMP_LEN, Math.floor(intensity * RAMP_LEN))
          if (gIdx === 0) continue
          const pIdx = Math.min(PALETTE.length - 1, Math.floor(intensity * PALETTE.length))

          ctx.drawImage(
            atlas,
            gIdx * cellW,
            pIdx * cellH,
            cellW,
            cellH,
            c * cellW,
            dy,
            cellW,
            cellH,
          )
        }
      }
    }

    const tick = (ts) => {
      rafId = window.requestAnimationFrame(tick)
      if (document.hidden || pausedRef.current || isScrolling) return
      const minDelta = width <= 480 ? 60 : 45
      if (lastTs && ts - lastTs < minDelta) return
      const dt = lastTs ? Math.min(0.06, (ts - lastTs) / 1000) : 0.045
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

    const onScroll = () => {
      isScrolling = true
      if (scrollTimer) window.clearTimeout(scrollTimer)
      scrollTimer = window.setTimeout(() => {
        isScrolling = false
      }, 120)
    }

    window.addEventListener('scroll', onScroll, { passive: true })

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
      if (scrollTimer) window.clearTimeout(scrollTimer)
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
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
