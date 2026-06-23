import type { IssData } from '../types'
import { fetchJson } from './net'

// ISS (NORAD 25544) live position — free, no key, CORS-enabled.
const ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544'

interface IssResponse {
  latitude: number
  longitude: number
  altitude: number // km
  velocity: number // km/h
  timestamp: number // epoch seconds
}

export async function fetchIss(): Promise<IssData> {
  const d = await fetchJson<IssResponse>(ISS_URL, 8000)
  return {
    lat: d.latitude,
    lon: d.longitude,
    altitude: d.altitude,
    velocity: d.velocity,
    timestamp: d.timestamp * 1000,
  }
}
