import { formatUtcTime } from '../lib/format'

interface Props {
  now: number
  reconnecting: boolean
  hardError: boolean
}

export function Header({ now, reconnecting, hardError }: Props) {
  const status = hardError
    ? { label: 'SIGNAL LOST', dotClass: 'bg-mag-major' }
    : reconnecting
      ? { label: 'RECONNECTING', dotClass: 'bg-mag-light' }
      : { label: 'LIVE', dotClass: '' }

  return (
    <header className="pointer-events-auto select-none">
      <div className="flex items-center gap-3">
        <Mark />
        <div className="leading-none">
          <h1 className="font-display text-2xl font-bold tracking-[0.16em] text-paper sm:text-[28px]">
            SEISMA
          </h1>
          <p className="eyebrow mt-1.5">Live Global Seismicity</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 text-[11px] text-haze">
        <span className="inline-flex items-center gap-1.5">
          {status.label === 'LIVE' ? (
            <span className="live-dot" />
          ) : (
            <span className={`inline-block h-[7px] w-[7px] rounded-full ${status.dotClass} blink`} />
          )}
          <span className="tracking-[0.18em]">{status.label}</span>
        </span>
        <span className="text-haze-dim">·</span>
        <span className="tnum tracking-[0.1em] text-haze">{formatUtcTime(now)}</span>
      </div>
    </header>
  )
}

function Mark() {
  return (
    <svg width="38" height="38" viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <circle cx="32" cy="32" r="20" fill="none" stroke="#6ec1ff" strokeOpacity="0.4" strokeWidth="1.6" />
      <ellipse cx="32" cy="32" rx="20" ry="7.5" fill="none" stroke="#6ec1ff" strokeOpacity="0.28" strokeWidth="1.2" />
      <ellipse cx="32" cy="32" rx="7.5" ry="20" fill="none" stroke="#6ec1ff" strokeOpacity="0.28" strokeWidth="1.2" />
      <path
        d="M6 32 H21 l3.5 -12 6 24 4.5 -17 2.5 5 H58"
        fill="none"
        stroke="#f2693c"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="2.4" fill="#f2c14e" />
    </svg>
  )
}
