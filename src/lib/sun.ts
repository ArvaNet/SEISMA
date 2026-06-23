/**
 * Subsolar point — the lat/lon where the sun is directly overhead at a given
 * instant. Drives the live day/night terminator on the satellite globe.
 * Approximate (ignores the equation of time) but well within a visual tolerance.
 */
export function subsolarPoint(nowMs: number): { lat: number; lon: number } {
  const date = new Date(nowMs)
  const rad = Math.PI / 180

  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear =
    (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) -
      startOfYear) /
    86_400_000

  // solar declination
  const lat = -23.44 * Math.cos(rad * (360 / 365) * (dayOfYear + 10))

  // subsolar longitude from UTC time (sun over 0° at ~noon UTC, moving west)
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  let lon = -15 * (utcHours - 12)
  lon = ((((lon + 180) % 360) + 360) % 360) - 180

  return { lat, lon }
}
