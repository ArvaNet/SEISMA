export interface Quake {
  id: string
  mag: number
  place: string
  time: number // epoch ms
  lon: number
  lat: number
  depth: number // km
  tsunami: boolean
  felt: number | null
  alert: 'green' | 'yellow' | 'orange' | 'red' | null
  sig: number // USGS significance 0–1000+
  url: string
  title: string
}

export interface IssData {
  lat: number
  lon: number
  altitude: number // km
  velocity: number // km/h
  timestamp: number // epoch ms
}

export type Period = 'hour' | 'day' | 'week'
export type MagBand = 'all' | '2.5' | '4.5' | 'significant'
export type ViewMode = 'instrument' | 'satellite'

export type FetchStatus = 'idle' | 'loading' | 'ready' | 'error'
