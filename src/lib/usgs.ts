import type { MagBand, Period, Quake } from '../types'
import { fetchJson } from './net'

/**
 * USGS publishes one summary GeoJSON feed per (magnitude band × period).
 * Picking the matching feed keeps payloads small — no need to download every
 * micro-quake when the user only wants significant events.
 * Docs: https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/
 */
const BAND_SLUG: Record<MagBand, string> = {
  all: 'all',
  '2.5': '2.5',
  '4.5': '4.5',
  significant: 'significant',
}

export function feedUrl(band: MagBand, period: Period): string {
  return `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${BAND_SLUG[band]}_${period}.geojson`
}

interface UsgsFeature {
  id: string
  properties: {
    mag: number | null
    place: string | null
    time: number | null
    tsunami: number | null
    felt: number | null
    alert: string | null
    sig: number | null
    url: string | null
    title: string | null
  }
  geometry: { coordinates: [number, number, number] } | null
}

interface UsgsResponse {
  features: UsgsFeature[]
}

function toQuake(f: UsgsFeature): Quake | null {
  if (!f.geometry || !f.geometry.coordinates) return null
  const [lon, lat, depth] = f.geometry.coordinates
  const p = f.properties
  if (p.mag == null || p.time == null || lon == null || lat == null) return null
  return {
    id: f.id,
    mag: p.mag,
    place: p.place ?? 'Unknown region',
    time: p.time,
    lon,
    lat,
    depth: depth ?? 0,
    tsunami: p.tsunami === 1,
    felt: p.felt ?? null,
    alert: (p.alert as Quake['alert']) ?? null,
    sig: p.sig ?? 0,
    url: p.url ?? 'https://earthquake.usgs.gov',
    title: p.title ?? p.place ?? 'Earthquake',
  }
}

export async function fetchQuakes(band: MagBand, period: Period): Promise<Quake[]> {
  const data = await fetchJson<UsgsResponse>(feedUrl(band, period))
  const quakes = data.features
    .map(toQuake)
    .filter((q): q is Quake => q !== null)
    .sort((a, b) => b.time - a.time)
  return quakes
}

/** Fetch a single event by USGS id — used so shared deep-links resolve even if
 * the event has aged out of the current feed window. */
export async function fetchQuakeById(id: string): Promise<Quake | null> {
  const url = `https://earthquake.usgs.gov/fdsnws/event/1/query?eventid=${encodeURIComponent(
    id,
  )}&format=geojson`
  const feature = await fetchJson<UsgsFeature>(url)
  return toQuake(feature)
}
