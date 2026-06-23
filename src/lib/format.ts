// ---- magnitude color scale: cool (small) → hot (large) ----
// Stops chosen to align with the legend bands used across the UI.
const STOPS: { at: number; rgb: [number, number, number] }[] = [
  { at: 1, rgb: [0x36, 0xd6, 0xc3] }, // micro — teal
  { at: 3, rgb: [0xf2, 0xc1, 0x4e] }, // minor — amber
  { at: 5, rgb: [0xf2, 0x69, 0x3c] }, // moderate — vermilion
  { at: 7, rgb: [0xe5, 0x48, 0x4d] }, // major — red
]

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** Magnitude → normalized RGB (0–1) for three.js materials. */
export function magColorRgb(mag: number): [number, number, number] {
  if (mag <= STOPS[0].at) return norm(STOPS[0].rgb)
  if (mag >= STOPS[STOPS.length - 1].at) return norm(STOPS[STOPS.length - 1].rgb)
  for (let i = 0; i < STOPS.length - 1; i++) {
    const lo = STOPS[i]
    const hi = STOPS[i + 1]
    if (mag >= lo.at && mag <= hi.at) {
      const t = (mag - lo.at) / (hi.at - lo.at)
      return [
        lerp(lo.rgb[0], hi.rgb[0], t) / 255,
        lerp(lo.rgb[1], hi.rgb[1], t) / 255,
        lerp(lo.rgb[2], hi.rgb[2], t) / 255,
      ]
    }
  }
  return norm(STOPS[0].rgb)
}

function norm(rgb: [number, number, number]): [number, number, number] {
  return [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255]
}

/** Magnitude → CSS hex, matching magColorRgb. */
export function magHex(mag: number): string {
  const [r, g, b] = magColorRgb(mag)
  const h = (n: number) =>
    Math.round(n * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

/** Richter descriptor. */
export function magClass(mag: number): string {
  if (mag < 2) return 'Micro'
  if (mag < 4) return 'Minor'
  if (mag < 5) return 'Light'
  if (mag < 6) return 'Moderate'
  if (mag < 7) return 'Strong'
  if (mag < 8) return 'Major'
  return 'Great'
}

/** Compact "time since" — e.g. 12s, 5m, 3h, 2d. */
export function timeAgo(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  return `${d}d`
}

export function formatClock(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatUtcTime(ms: number): string {
  return (
    new Date(ms).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
    }) + ' UTC'
  )
}

export function formatCoord(value: number, kind: 'lat' | 'lon'): string {
  const hemi =
    kind === 'lat' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W'
  return `${Math.abs(value).toFixed(2)}°${hemi}`
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/** Bearing in degrees → 8-point compass label. */
export function compass(bearing: number): string {
  return COMPASS[Math.round(bearing / 45) % 8]
}

/** Distance in km → compact label (e.g. 940 m, 6.2 km, 142 km, 3,400 km). */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km).toLocaleString()} km`
}
