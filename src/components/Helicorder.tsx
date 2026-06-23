import { useEffect, useRef } from 'react'
import type { Quake } from '../types'
import { magHex, timeAgo } from '../lib/format'

interface Props {
  quakes: Quake[]
  now: number
  windowMs: number
  lastEventTime: number | null
  reducedMotion: boolean
}

interface Ping {
  t: number // event time (epoch ms)
  mag: number
  color: string
}

const CAP = 500 // most-recent events kept on the drum

function fmtAgo(ms: number): string {
  if (ms < 3600_000) return `-${Math.round(ms / 60_000)}m`
  if (ms < 86_400_000) return `-${Math.round(ms / 3600_000)}h`
  return `-${Math.round(ms / 86_400_000)}d`
}

export function Helicorder({ quakes, now, windowMs, lastEventTime, reducedMotion }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pings = useRef<Ping[]>([])
  const seen = useRef<Set<string>>(new Set())

  // Ingest events: every quake inside the window becomes a ping on the drum.
  // The seen-set means new arrivals are added without duplicating the backlog.
  useEffect(() => {
    const t = Date.now()
    for (const q of quakes) {
      if (seen.current.has(q.id)) continue
      seen.current.add(q.id)
      if (t - q.time < windowMs) {
        pings.current.push({ t: q.time, mag: q.mag, color: magHex(q.mag) })
      }
    }
    // prune off-window + cap to the most recent events
    pings.current = pings.current.filter((p) => t - p.t < windowMs)
    if (pings.current.length > CAP) {
      pings.current.sort((a, b) => b.t - a.t)
      pings.current.length = CAP
    }
  }, [quakes, windowMs])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // value-noise seed for the living baseline (visual only — fine to reseed)
    const noiseSeed = new Float32Array(512)
    for (let i = 0; i < noiseSeed.length; i++) noiseSeed[i] = Math.random() * 2 - 1

    let raf = 0
    let disposed = false
    const dpr = Math.min(2, window.devicePixelRatio || 1)

    const resize = () => {
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    const noise = (x: number) => {
      const i = Math.floor(x)
      const f = x - i
      const a = noiseSeed[((i % 512) + 512) % 512]
      const b = noiseSeed[(((i + 1) % 512) + 512) % 512]
      const s = f * f * (3 - 2 * f)
      return a + (b - a) * s
    }

    const draw = () => {
      const t = Date.now()
      const W = wrap.clientWidth
      const H = wrap.clientHeight
      const mid = H * 0.52
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      // time grid
      ctx.font = '9px "IBM Plex Mono", monospace'
      ctx.textAlign = 'center'
      for (let i = 0; i <= 4; i++) {
        const x = W * (1 - i / 4)
        ctx.strokeStyle = 'rgba(110,193,255,0.08)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H)
        ctx.stroke()
        ctx.fillStyle = 'rgba(138,147,166,0.5)'
        const label = i === 0 ? 'now' : fmtAgo((i / 4) * windowMs)
        ctx.fillText(label, Math.min(W - 14, Math.max(14, x)), H - 4)
      }

      // center line
      ctx.strokeStyle = 'rgba(110,193,255,0.1)'
      ctx.beginPath()
      ctx.moveTo(0, mid)
      ctx.lineTo(W, mid)
      ctx.stroke()

      // living baseline
      const scroll = reducedMotion ? 0 : t * 0.018
      const baseAmp = H * 0.05
      ctx.strokeStyle = 'rgba(110,193,255,0.4)'
      ctx.lineWidth = 1
      ctx.shadowColor = 'rgba(110,193,255,0.6)'
      ctx.shadowBlur = 5
      ctx.beginPath()
      for (let px = 0; px <= W; px += 1) {
        const n =
          noise(px * 0.05 + scroll) * 0.6 +
          noise(px * 0.13 + scroll * 1.7) * 0.3 +
          noise(px * 0.4 + scroll * 3.1) * 0.14
        const y = mid + n * baseAmp
        if (px === 0) ctx.moveTo(px, y)
        else ctx.lineTo(px, y)
      }
      ctx.stroke()
      ctx.shadowBlur = 0

      // event pings
      const peak = H * 0.42
      for (const p of pings.current) {
        const age = (t - p.t) / windowMs
        if (age < 0 || age > 1) continue
        const x = W * (1 - age)
        const A = Math.min(1, Math.max(0.16, p.mag / 8)) * peak * (1 - age * 0.5)
        ctx.globalAlpha = Math.max(0.18, 1 - age * 0.8)
        ctx.strokeStyle = p.color
        ctx.lineWidth = 1.4
        ctx.shadowColor = p.color
        ctx.shadowBlur = 8
        ctx.beginPath()
        const span = 24
        for (let dx = -span; dx <= span; dx += 1) {
          const env = Math.exp(-Math.abs(dx) / 9)
          const y = mid - A * env * Math.sin(dx * 0.5)
          if (dx === -span) ctx.moveTo(x + dx, y)
          else ctx.lineTo(x + dx, y)
        }
        ctx.stroke()
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(x, mid - A, 2.1, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.shadowBlur = 0
      }

      // playhead
      ctx.strokeStyle = 'rgba(110,193,255,0.5)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(W - 0.5, 0)
      ctx.lineTo(W - 0.5, H)
      ctx.stroke()

    }

    // The drum scrolls slowly, so 30fps is visually identical to 60 and halves
    // the per-frame canvas/shadowBlur cost on the main thread.
    let lastFrame = 0
    const FRAME_MS = 1000 / 30
    const loop = (ts: number) => {
      if (disposed) return
      raf = requestAnimationFrame(loop)
      if (ts - lastFrame < FRAME_MS) return
      lastFrame = ts
      draw()
    }

    let interval: ReturnType<typeof setInterval> | undefined
    if (reducedMotion) {
      draw() // paint once now; the interval only repaints every 2s
      interval = setInterval(draw, 2000)
    } else {
      raf = requestAnimationFrame(loop) // first frame draws immediately (lastFrame = 0)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      if (interval) clearInterval(interval)
      ro.disconnect()
    }
  }, [reducedMotion, windowMs])

  return (
    <div className="panel pointer-events-auto overflow-hidden">
      <div className="flex items-center justify-between px-3.5 pt-2.5">
        <div className="flex items-center gap-2">
          <span className="live-dot" />
          <p className="eyebrow">Seismograph · live recording</p>
        </div>
        <div className="flex items-center gap-4 text-[10.5px] text-haze">
          <span className="tnum">
            EVENTS <span className="text-paper">{quakes.length.toLocaleString()}</span>
          </span>
          <span className="tnum">
            LAST{' '}
            <span className="text-signal">
              {lastEventTime ? `${timeAgo(lastEventTime, now)} ago` : '—'}
            </span>
          </span>
        </div>
      </div>
      <div ref={wrapRef} className="h-[84px] w-full">
        <canvas ref={canvasRef} className="block" />
      </div>
    </div>
  )
}
