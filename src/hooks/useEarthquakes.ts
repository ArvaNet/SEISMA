import { useEffect, useRef, useState } from 'react'
import type { FetchStatus, MagBand, Period, Quake } from '../types'
import { fetchQuakes } from '../lib/usgs'

const REFRESH_MS = 60_000

export interface QuakeFeed {
  quakes: Quake[]
  status: FetchStatus
  error: string | null
  lastUpdated: number | null
  reconnecting: boolean
  refresh: () => void
}

export function useEarthquakes(band: MagBand, period: Period): QuakeFeed {
  const [quakes, setQuakes] = useState<Quake[]>([])
  const [status, setStatus] = useState<FetchStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<number | null>(null)
  const [reconnecting, setReconnecting] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const reqId = useRef(0)
  const hadData = useRef(false)

  useEffect(() => {
    let stopped = false

    const tick = async () => {
      const id = ++reqId.current
      try {
        const data = await fetchQuakes(band, period)
        if (stopped || id !== reqId.current) return // unmounted or superseded
        setQuakes(data)
        setStatus('ready')
        setError(null)
        setReconnecting(false)
        setLastUpdated(Date.now())
        hadData.current = true
      } catch (e) {
        if (stopped || id !== reqId.current) return
        setError(e instanceof Error ? e.message : 'Network error')
        // Keep the last good data if we have it; otherwise it's a hard error.
        if (hadData.current) setReconnecting(true)
        else setStatus('error')
      }
    }

    tick()
    const t = setInterval(tick, REFRESH_MS)
    return () => {
      stopped = true
      clearInterval(t)
    }
  }, [band, period, reloadKey])

  return {
    quakes,
    status,
    error,
    lastUpdated,
    reconnecting,
    refresh: () => setReloadKey((k) => k + 1),
  }
}
