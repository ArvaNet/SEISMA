import type { MagBand, Period, ViewMode } from '../types'
import type { GeoStatus } from '../hooks/useGeolocation'

interface Props {
  view: ViewMode
  setView: (v: ViewMode) => void
  period: Period
  setPeriod: (p: Period) => void
  band: MagBand
  setBand: (b: MagBand) => void
  issEnabled: boolean
  setIssEnabled: (v: boolean) => void
  issError: boolean
  geoStatus: GeoStatus
  hasLocation: boolean
  onLocate: () => void
  onAmbient: () => void
}

const PERIODS: { value: Period; label: string }[] = [
  { value: 'hour', label: '1H' },
  { value: 'day', label: '24H' },
  { value: 'week', label: '7D' },
]

const BANDS: { value: MagBand; label: string }[] = [
  { value: 'all', label: 'ALL' },
  { value: '2.5', label: 'M2.5+' },
  { value: '4.5', label: 'M4.5+' },
  { value: 'significant', label: 'SIG' },
]

const VIEWS: { value: ViewMode; label: string }[] = [
  { value: 'instrument', label: 'INSTRUMENT' },
  { value: 'satellite', label: 'SATELLITE' },
]

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div>
      <p className="eyebrow mb-1.5">{label}</p>
      <div
        role="group"
        aria-label={label}
        className="flex gap-0.5 rounded-lg border border-line bg-abyss/60 p-0.5"
      >
        {options.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={`tnum flex-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium tracking-[0.08em] transition-colors ${
                active
                  ? 'bg-signal text-abyss'
                  : 'text-haze hover:bg-ink-2 hover:text-paper'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const GEO_LABEL: Record<GeoStatus, string> = {
  idle: 'on',
  prompting: 'locating…',
  granted: 'on',
  denied: 'blocked',
  unavailable: 'n/a',
}

export function Controls({
  view,
  setView,
  period,
  setPeriod,
  band,
  setBand,
  issEnabled,
  setIssEnabled,
  issError,
  geoStatus,
  hasLocation,
  onLocate,
  onAmbient,
}: Props) {
  return (
    <div className="panel panel-corner pointer-events-auto w-full space-y-3 p-3.5">
      <Segmented label="View" options={VIEWS} value={view} onChange={setView} />
      <Segmented label="Time window" options={PERIODS} value={period} onChange={setPeriod} />
      <Segmented label="Magnitude" options={BANDS} value={band} onChange={setBand} />

      <button
        type="button"
        aria-pressed={issEnabled}
        onClick={() => setIssEnabled(!issEnabled)}
        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-[11px] tracking-[0.1em] transition-colors ${
          issEnabled
            ? 'border-signal/50 bg-signal/10 text-signal'
            : 'border-line bg-abyss/60 text-haze hover:text-paper'
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              issEnabled ? 'bg-signal' : 'bg-haze-dim'
            }`}
          />
          TRACK ISS
        </span>
        <span className="text-haze-dim">
          {issEnabled ? (issError ? 'no signal' : 'on') : 'off'}
        </span>
      </button>

      <button
        type="button"
        aria-pressed={hasLocation}
        disabled={geoStatus === 'prompting' || geoStatus === 'unavailable'}
        onClick={onLocate}
        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-[11px] tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          hasLocation
            ? 'border-white/40 bg-white/10 text-paper'
            : geoStatus === 'denied'
              ? 'border-mag-strong/40 bg-mag-strong/10 text-mag-strong'
              : 'border-line bg-abyss/60 text-haze hover:text-paper'
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              hasLocation ? 'bg-white' : geoStatus === 'denied' ? 'bg-mag-strong' : 'bg-haze-dim'
            }`}
          />
          NEAR ME
        </span>
        <span className="text-haze-dim">{hasLocation ? 'on' : GEO_LABEL[geoStatus]}</span>
      </button>

      <button
        type="button"
        onClick={onAmbient}
        className="flex w-full items-center justify-between rounded-lg border border-line bg-abyss/60 px-3 py-2 text-[11px] tracking-[0.1em] text-haze transition-colors hover:text-paper"
      >
        <span className="flex items-center gap-2">
          <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden className="text-haze-dim">
            <path
              d="M1.5 4V2.5a1 1 0 0 1 1-1H4M8 1.5h1.5a1 1 0 0 1 1 1V4M10.5 8v1.5a1 1 0 0 1-1 1H8M4 10.5H2.5a1 1 0 0 1-1-1V8"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          AMBIENT MODE
        </span>
        <span className="text-haze-dim">fullscreen</span>
      </button>
    </div>
  )
}
