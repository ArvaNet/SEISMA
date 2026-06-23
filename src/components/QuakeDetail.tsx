import { useState } from 'react'
import type { Quake } from '../types'
import {
  formatClock,
  formatCoord,
  formatDistance,
  formatUtcTime,
  magClass,
  timeAgo,
} from '../lib/format'
import { MagChip } from './MagChip'

interface Props {
  quake: Quake
  now: number
  onClose: () => void
  onShare: (q: Quake) => Promise<void>
  distanceKm?: number | null
}

const ALERT_COLOR: Record<string, string> = {
  green: '#36d6c3',
  yellow: '#f2c14e',
  orange: '#f2693c',
  red: '#e5484d',
}

export function QuakeDetail({ quake, now, onClose, onShare, distanceKm }: Props) {
  const [busy, setBusy] = useState(false)
  const share = async () => {
    setBusy(true)
    try {
      await onShare(quake)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="panel panel-corner animate-rise pointer-events-auto w-full p-4">
      <div className="flex items-start gap-3">
        <MagChip mag={quake.mag} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{magClass(quake.mag)} earthquake</p>
          <h2 className="font-display mt-1 text-[15px] font-medium leading-tight text-paper">
            {quake.place}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="-mr-1 -mt-1 rounded-md p-1 text-haze transition-colors hover:bg-ink-2 hover:text-paper"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="When">
          <span className="block text-paper">{timeAgo(quake.time, now)} ago</span>
          <span className="tnum block text-[11px] text-haze">{formatUtcTime(quake.time)}</span>
          <span className="tnum block text-[11px] text-haze-dim">{formatClock(quake.time)}</span>
        </Field>
        <Field label="Depth">
          <span className="tnum text-paper">{quake.depth.toFixed(1)} km</span>
        </Field>
        <Field label="Coordinates">
          <span className="tnum block text-[12px] text-paper">{formatCoord(quake.lat, 'lat')}</span>
          <span className="tnum block text-[12px] text-paper">{formatCoord(quake.lon, 'lon')}</span>
        </Field>
        <Field label="Significance">
          <span className="tnum text-paper">{quake.sig.toLocaleString()}</span>
        </Field>
        {distanceKm != null && (
          <Field label="From you">
            <span className="tnum text-paper">{formatDistance(distanceKm)}</span>
          </Field>
        )}
        {quake.felt != null && (
          <Field label="Felt reports">
            <span className="tnum text-paper">{quake.felt.toLocaleString()}</span>
          </Field>
        )}
        {quake.alert && (
          <Field label="PAGER alert">
            <span
              className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-wider"
              style={{ color: ALERT_COLOR[quake.alert] }}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: ALERT_COLOR[quake.alert] }}
              />
              {quake.alert}
            </span>
          </Field>
        )}
      </div>

      {quake.tsunami && (
        <div className="mt-3 rounded-lg border border-mag-strong/40 bg-mag-strong/10 px-3 py-2 text-[12px] text-mag-strong">
          ⚠ Tsunami evaluation issued for this event.
        </div>
      )}

      <div className="mt-3.5 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={share}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-ink-2/60 py-2 text-[12px] tracking-[0.08em] text-paper transition-colors hover:bg-ink-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'PREPARING…' : 'SHARE'}
          {!busy && (
            <svg width="13" height="13" viewBox="0 0 12 12" aria-hidden>
              <path
                d="M6 1.4v6M3.9 3.5 6 1.4l2.1 2.1M2.6 7v2.1c0 .5.4.9.9.9h5c.5 0 .9-.4.9-.9V7"
                stroke="currentColor"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          )}
        </button>
        <a
          href={quake.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-signal/40 bg-signal/10 py-2 text-[12px] tracking-[0.08em] text-signal transition-colors hover:bg-signal/20"
        >
          USGS REPORT
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <path d="M3 9l6-6M4.5 3H9v4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </section>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <div className="mt-1 text-[13px] leading-tight">{children}</div>
    </div>
  )
}
