import { useCallback, useState } from 'react'

export type GeoStatus = 'idle' | 'prompting' | 'granted' | 'denied' | 'unavailable'

export interface GeoState {
  coords: { lat: number; lon: number } | null
  status: GeoStatus
  request: () => void
  clear: () => void
}

export function useGeolocation(): GeoState {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [status, setStatus] = useState<GeoStatus>('idle')

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable')
      return
    }
    setStatus('prompting')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude })
        setStatus('granted')
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    )
  }, [])

  const clear = useCallback(() => {
    setCoords(null)
    setStatus('idle')
  }, [])

  return { coords, status, request, clear }
}
