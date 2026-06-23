import { useEffect, useRef, useState } from 'react'
import type { IssData } from '../types'
import { fetchIss } from '../lib/iss'

const REFRESH_MS = 5000
const MAX_TRAIL = 90 // ~7.5 min of recorded ground track

export interface IssFeed {
  iss: IssData | null
  trail: IssData[]
  error: boolean
}

export function useIss(enabled: boolean): IssFeed {
  const [iss, setIss] = useState<IssData | null>(null)
  const [trail, setTrail] = useState<IssData[]>([])
  const [error, setError] = useState(false)
  const active = useRef(false)

  useEffect(() => {
    if (!enabled) return
    active.current = true

    const tick = async () => {
      try {
        const data = await fetchIss()
        if (!active.current) return
        setIss(data)
        setError(false)
        setTrail((prev) => {
          // Drop a discontinuous jump across the ±180° seam so the trail line
          // doesn't streak across the globe.
          const last = prev[prev.length - 1]
          const next =
            last && Math.abs(last.lon - data.lon) > 180 ? [data] : [...prev, data]
          return next.slice(-MAX_TRAIL)
        })
      } catch {
        if (!active.current) return
        setError(true)
      }
    }

    tick()
    const t = setInterval(tick, REFRESH_MS)
    return () => {
      active.current = false
      clearInterval(t)
    }
  }, [enabled])

  return { iss, trail, error }
}
