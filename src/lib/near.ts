import type { Quake } from '../types'
import { bearingDeg, haversineKm } from './distance'

export interface NearItem {
  quake: Quake
  distanceKm: number
  bearing: number
}

export interface NearInfo {
  nearest: NearItem | null
  strongestNearby: NearItem | null // most powerful within RADIUS_KM
  within: number // count within RADIUS_KM
  radiusKm: number
}

const RADIUS_KM = 1000

export function computeNear(quakes: Quake[], lat: number, lon: number): NearInfo {
  let nearest: NearItem | null = null
  let strongestNearby: NearItem | null = null
  let within = 0

  for (const q of quakes) {
    const distanceKm = haversineKm(lat, lon, q.lat, q.lon)
    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = { quake: q, distanceKm, bearing: bearingDeg(lat, lon, q.lat, q.lon) }
    }
    if (distanceKm <= RADIUS_KM) {
      within++
      if (!strongestNearby || q.mag > strongestNearby.quake.mag) {
        strongestNearby = { quake: q, distanceKm, bearing: bearingDeg(lat, lon, q.lat, q.lon) }
      }
    }
  }

  return { nearest, strongestNearby, within, radiusKm: RADIUS_KM }
}
