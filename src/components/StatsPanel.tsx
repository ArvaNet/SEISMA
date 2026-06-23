import type { QuakeStats } from '../lib/stats'
import type { Period } from '../types'
import { timeAgo } from '../lib/format'
import { MagChip } from './MagChip'

interface Props {
  stats: QuakeStats
  period: Period
  now: number
  onSelect: (id: string) => void
}

const PERIOD_LABEL: Record<Period, string> = {
  hour: 'past hour',
  day: 'past 24 hours',
  week: 'past 7 days',
}

export function StatsPanel({ stats, period, now, onSelect }: Props) {
  const maxBand = Math.max(1, ...stats.bands.map((b) => b.count))

  return (
    <section className="panel panel-corner pointer-events-auto w-full p-4">
      <div className="flex items-end justify-between">
        <div>
          <span className="font-display tnum text-[40px] font-bold leading-none text-paper">
            {stats.total.toLocaleString()}
          </span>
          <p className="eyebrow mt-1.5">events · {PERIOD_LABEL[period]}</p>
        </div>
        {stats.strongest && (
          <button
            type="button"
            onClick={() => onSelect(stats.strongest!.id)}
            className="text-right"
            title="Focus strongest event"
          >
            <p className="eyebrow mb-1 text-right">peak</p>
            <MagChip mag={stats.strongest.mag} />
          </button>
        )}
      </div>

      {/* magnitude distribution */}
      <div className="mt-4 space-y-1.5">
        {stats.bands.map((b) => (
          <div key={b.label} className="flex items-center gap-2.5">
            <span className="tnum w-12 shrink-0 text-right text-[10.5px] text-haze">
              {b.label}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-abyss/70">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{
                  width: `${(b.count / maxBand) * 100}%`,
                  background: b.color,
                  boxShadow: `0 0 10px -2px ${b.color}`,
                }}
              />
            </div>
            <span className="tnum w-8 shrink-0 text-[11px] text-paper">{b.count}</span>
          </div>
        ))}
      </div>

      <div className="my-3 h-px bg-line" />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        <Stat label="Latest">
          {stats.mostRecent ? `${timeAgo(stats.mostRecent.time, now)} ago` : '—'}
        </Stat>
        <Stat label="Felt reports">{stats.feltTotal.toLocaleString()}</Stat>
        <Stat label="Tsunami alerts" alert={stats.tsunamiCount > 0}>
          {stats.tsunamiCount}
        </Stat>
        <Stat label="Strongest">M{stats.maxMag.toFixed(1)}</Stat>
      </dl>
    </section>
  )
}

function Stat({
  label,
  children,
  alert,
}: {
  label: string
  children: React.ReactNode
  alert?: boolean
}) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd
        className={`tnum mt-0.5 text-[15px] ${alert ? 'text-mag-strong' : 'text-paper'}`}
      >
        {children}
      </dd>
    </div>
  )
}
