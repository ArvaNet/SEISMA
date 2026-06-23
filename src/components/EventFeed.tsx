import { useMemo } from 'react'
import type { Quake } from '../types'
import { magClass, timeAgo } from '../lib/format'
import { MagChip } from './MagChip'

export type SortMode = 'recent' | 'magnitude'

interface Props {
  quakes: Quake[]
  now: number
  selectedId: string | null
  onSelect: (id: string) => void
  sort: SortMode
  setSort: (s: SortMode) => void
}

const MAX_ROWS = 250

export function EventFeed({ quakes, now, selectedId, onSelect, sort, setSort }: Props) {
  const rows = useMemo(() => {
    const copy = [...quakes]
    if (sort === 'magnitude') copy.sort((a, b) => b.mag - a.mag)
    else copy.sort((a, b) => b.time - a.time)
    return copy.slice(0, MAX_ROWS)
  }, [quakes, sort])

  return (
    <section className="panel panel-corner pointer-events-auto flex h-full w-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-3.5 py-3">
        <div className="flex items-center gap-2">
          <p className="eyebrow">Live feed</p>
          <span className="tnum rounded-full bg-ink-2 px-2 py-0.5 text-[10px] text-haze">
            {quakes.length.toLocaleString()}
          </span>
        </div>
        <div className="flex gap-0.5 rounded-md border border-line p-0.5">
          {(['recent', 'magnitude'] as SortMode[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sort === s}
              onClick={() => setSort(s)}
              className={`rounded px-2 py-0.5 text-[10px] tracking-[0.06em] transition-colors ${
                sort === s ? 'bg-signal text-abyss' : 'text-haze hover:text-paper'
              }`}
            >
              {s === 'recent' ? 'RECENT' : 'MAG'}
            </button>
          ))}
        </div>
      </div>

      <ul className="scroll-thin min-h-0 flex-1 divide-y divide-line/60 overflow-y-auto">
        {rows.length === 0 && (
          <li className="px-3.5 py-8 text-center text-[12px] text-haze">
            No events match this window.
          </li>
        )}
        {rows.map((q) => {
          const selected = q.id === selectedId
          const fresh = now - q.time < 10 * 60 * 1000
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onSelect(q.id)}
                className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors ${
                  selected ? 'bg-signal/10' : 'hover:bg-ink-2/70'
                }`}
              >
                <MagChip mag={q.mag} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-paper">{q.place}</span>
                  <span className="tnum mt-0.5 block text-[11px] text-haze">
                    {timeAgo(q.time, now)} ago · {Math.round(q.depth)} km · {magClass(q.mag)}
                  </span>
                </span>
                {q.tsunami && (
                  <span className="rounded bg-mag-strong/15 px-1.5 py-0.5 text-[9px] tracking-wider text-mag-strong">
                    TSUNAMI
                  </span>
                )}
                {!q.tsunami && fresh && sort === 'recent' && (
                  <span className="text-[9px] tracking-[0.12em] text-mag-micro blink">NEW</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
