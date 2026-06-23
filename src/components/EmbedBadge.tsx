export function EmbedBadge() {
  const full =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '/'
  return (
    <>
      <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2">
        <span className="live-dot" />
        <span className="font-display text-sm font-bold tracking-[0.18em] text-paper">
          SEISMA
        </span>
      </div>
      <span className="pointer-events-none absolute bottom-4 left-4 z-20 text-[10px] tracking-[0.14em] text-haze-dim">
        DATA · USGS
      </span>
      <a
        href={full}
        target="_blank"
        rel="noopener noreferrer"
        className="pointer-events-auto absolute bottom-4 right-4 z-20 rounded-md border border-line bg-ink/70 px-2.5 py-1 text-[10px] tracking-[0.14em] text-haze backdrop-blur transition-colors hover:text-paper"
      >
        OPEN LIVE ↗
      </a>
    </>
  )
}
