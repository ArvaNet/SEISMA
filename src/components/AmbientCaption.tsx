import type { Quake } from '../types'
import { magClass, magHex, timeAgo } from '../lib/format'

interface Props {
  quake: Quake | null
  now: number
}

export function AmbientCaption({ quake, now }: Props) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center px-6 pb-[8vh] text-center">
      <div className="mb-3 flex items-center gap-2 opacity-70">
        <span className="live-dot" />
        <span className="eyebrow">SEISMA · ambient</span>
      </div>
      {quake && (
        <div key={quake.id} className="animate-rise">
          <p className="eyebrow mb-2" style={{ color: magHex(quake.mag) }}>
            {magClass(quake.mag)} earthquake · {timeAgo(quake.time, now)} ago
          </p>
          <h2 className="font-display text-3xl font-semibold leading-tight text-paper sm:text-5xl">
            {quake.place}
          </h2>
          <p className="tnum mt-3 text-sm text-haze">
            M{quake.mag.toFixed(1)} · {Math.round(quake.depth)} km deep
          </p>
        </div>
      )}
    </div>
  )
}
