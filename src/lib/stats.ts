import type { Quake } from '../types'

export interface Band {
  label: string
  count: number
  color: string
}

export interface QuakeStats {
  total: number
  maxMag: number
  strongest: Quake | null
  mostRecent: Quake | null
  feltTotal: number
  tsunamiCount: number
  bands: Band[]
}

const BAND_DEFS: { label: string; color: string; min: number; max: number }[] = [
  { label: '<2.5', color: '#36d6c3', min: -Infinity, max: 2.5 },
  { label: '2.5–4.4', color: '#f2c14e', min: 2.5, max: 4.5 },
  { label: '4.5–5.9', color: '#f2693c', min: 4.5, max: 6 },
  { label: '6.0+', color: '#e5484d', min: 6, max: Infinity },
]

export function computeStats(quakes: Quake[]): QuakeStats {
  const bands: Band[] = BAND_DEFS.map((b) => ({ label: b.label, color: b.color, count: 0 }))
  let strongest: Quake | null = null
  let feltTotal = 0
  let tsunamiCount = 0

  for (const q of quakes) {
    for (let i = 0; i < BAND_DEFS.length; i++) {
      if (q.mag >= BAND_DEFS[i].min && q.mag < BAND_DEFS[i].max) {
        bands[i].count++
        break
      }
    }
    if (!strongest || q.mag > strongest.mag) strongest = q
    if (q.felt) feltTotal += q.felt
    if (q.tsunami) tsunamiCount++
  }

  // quakes arrive sorted by time desc, so the first is the most recent
  const mostRecent = quakes[0] ?? null

  return {
    total: quakes.length,
    maxMag: strongest?.mag ?? 0,
    strongest,
    mostRecent,
    feltTotal,
    tsunamiCount,
    bands,
  }
}
