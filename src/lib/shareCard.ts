import type { Quake } from '../types'
import { formatCoord, formatUtcTime, magClass, magHex } from './format'

const W = 1200
const H = 630

async function ensureFonts() {
  if (typeof document === 'undefined' || !document.fonts) return
  try {
    await Promise.all([
      document.fonts.load('700 200px "Space Grotesk"'),
      document.fonts.load('500 40px "Space Grotesk"'),
      document.fonts.load('500 22px "IBM Plex Mono"'),
    ])
    await document.fonts.ready
  } catch {
    /* fonts are best-effort; canvas falls back to system fonts */
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, max = 3): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
      if (lines.length === max) {
        // out of room — ellipsize the last line and stop
        let last = lines[max - 1]
        while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1)
        lines[max - 1] = `${last}…`
        return lines
      }
    } else {
      line = test
    }
  }
  if (line && lines.length < max) lines.push(line)
  return lines
}

/** Render a branded share card for an event. Returns a PNG blob. */
export async function renderEventCard(q: Quake, shareUrl: string): Promise<Blob> {
  await ensureFonts()
  const dpr = 2
  const canvas = document.createElement('canvas')
  canvas.width = W * dpr
  canvas.height = H * dpr
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr, dpr)

  const color = magHex(q.mag)

  // background
  ctx.fillStyle = '#060810'
  ctx.fillRect(0, 0, W, H)

  // radial glow behind the magnitude
  const glow = ctx.createRadialGradient(300, 330, 20, 300, 330, 520)
  glow.addColorStop(0, `${color}33`)
  glow.addColorStop(1, '#06081000')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // hairline frame
  ctx.strokeStyle = 'rgba(110,193,255,0.18)'
  ctx.lineWidth = 1
  ctx.strokeRect(32.5, 32.5, W - 65, H - 65)

  // seismic spike motif across the lower third
  ctx.strokeStyle = `${color}cc`
  ctx.lineWidth = 2
  ctx.shadowColor = color
  ctx.shadowBlur = 16
  ctx.beginPath()
  const my = 470
  for (let x = 64; x <= W - 64; x += 2) {
    const c = x - 760
    const env = Math.exp(-Math.abs(c) / 60)
    const y = my - 60 * env * Math.sin(c * 0.22) - (Math.sin(x * 0.05) * 2)
    if (x === 64) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.shadowBlur = 0

  // header
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#e8ecf4'
  ctx.font = '700 30px "Space Grotesk", sans-serif'
  ctx.letterSpacing = '6px'
  ctx.fillText('SEISMA', 64, 90)
  ctx.font = '500 15px "IBM Plex Mono", monospace'
  ctx.letterSpacing = '4px'
  ctx.fillStyle = '#8a93a6'
  ctx.fillText('LIVE PLANETARY SEISMICITY', 64, 116)
  ctx.letterSpacing = '0px'

  // magnitude class eyebrow
  ctx.font = '500 22px "IBM Plex Mono", monospace'
  ctx.letterSpacing = '5px'
  ctx.fillStyle = color
  ctx.fillText(`${magClass(q.mag).toUpperCase()} EARTHQUAKE`, 64, 200)
  ctx.letterSpacing = '0px'

  // big magnitude
  ctx.font = '700 200px "Space Grotesk", sans-serif'
  ctx.fillStyle = color
  ctx.fillText(q.mag.toFixed(1), 60, 400)
  const magW = ctx.measureText(q.mag.toFixed(1)).width

  // place (to the right of the number, wrapped)
  ctx.fillStyle = '#e8ecf4'
  ctx.font = '500 40px "Space Grotesk", sans-serif'
  const placeX = 60 + magW + 48
  const placeMax = W - placeX - 64
  const lines = wrap(ctx, q.place, placeMax, 3)
  let py = 300 - (lines.length - 1) * 26
  for (const line of lines) {
    ctx.fillText(line, placeX, py)
    py += 52
  }

  // meta row
  ctx.font = '500 22px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#8a93a6'
  const meta = `${formatUtcTime(q.time)}   ·   ${q.depth.toFixed(0)} KM DEEP   ·   ${formatCoord(q.lat, 'lat')}  ${formatCoord(q.lon, 'lon')}`
  ctx.fillText(meta, 64, 545)

  // footer
  ctx.font = '500 18px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#6ec1ff'
  ctx.fillText(shareUrl, 64, 585)
  ctx.fillStyle = '#5b6478'
  ctx.textAlign = 'right'
  ctx.fillText('DATA · USGS', W - 64, 585)
  ctx.textAlign = 'left'

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  )
}
