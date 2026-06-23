import type { NearInfo } from '../lib/near'
import { compass, formatCoord, formatDistance, timeAgo } from '../lib/format'
import { MagChip } from './MagChip'

interface Props {
  coords: { lat: number; lon: number }
  near: NearInfo | null
  now: number
  onSelect: (id: string) => void
  onClear: () => void
}

export function NearMe({ coords, near, now, onSelect, onClear }: Props) {
  return (
    <section className="panel panel-corner pointer-events-auto w-full p-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
          <p className="eyebrow">Near you</p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="eyebrow text-haze-dim transition-colors hover:text-paper"
        >
          clear
        </button>
      </div>

      <p className="tnum mt-1.5 text-[11px] text-haze">
        {formatCoord(coords.lat, 'lat')} · {formatCoord(coords.lon, 'lon')}
      </p>

      {near?.nearest ? (
        <button
          type="button"
          onClick={() => onSelect(near.nearest!.quake.id)}
          className="mt-2.5 flex w-full items-center gap-3 rounded-lg border border-line bg-abyss/50 px-2.5 py-2 text-left transition-colors hover:bg-ink-2/70"
        >
          <MagChip mag={near.nearest.quake.mag} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] text-paper">
              {near.nearest.quake.place}
            </span>
            <span className="tnum mt-0.5 block text-[11px] text-signal">
              {formatDistance(near.nearest.distanceKm)} {compass(near.nearest.bearing)} ·{' '}
              {timeAgo(near.nearest.quake.time, now)} ago
            </span>
          </span>
        </button>
      ) : (
        <p className="mt-2.5 text-[12px] text-haze">No events in this window.</p>
      )}

      {near && (
        <p className="tnum mt-2 text-[11px] text-haze">
          <span className="text-paper">{near.within}</span> within{' '}
          {formatDistance(near.radiusKm)}
          {near.strongestNearby && near.strongestNearby.quake.id !== near.nearest?.quake.id && (
            <>
              {' '}· strongest{' '}
              <button
                type="button"
                onClick={() => onSelect(near.strongestNearby!.quake.id)}
                className="text-signal underline-offset-2 hover:underline"
              >
                M{near.strongestNearby.quake.mag.toFixed(1)}
              </button>
            </>
          )}
        </p>
      )}
    </section>
  )
}
