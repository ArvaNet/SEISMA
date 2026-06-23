export function BootOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-abyss">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 64 64" className="h-16 w-16">
            <circle cx="32" cy="32" r="22" fill="none" stroke="#6ec1ff" strokeOpacity="0.25" strokeWidth="1.5" />
            <circle
              cx="32"
              cy="32"
              r="22"
              fill="none"
              stroke="#6ec1ff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="20 120"
              style={{ transformOrigin: 'center', animation: 'spin 1.1s linear infinite' }}
            />
          </svg>
        </div>
        <p className="eyebrow blink">Establishing uplink · USGS feed</p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

export function ErrorOverlay({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-abyss/90 px-6">
      <div className="panel panel-corner max-w-sm p-6 text-center">
        <p className="eyebrow text-mag-major">Signal lost</p>
        <h2 className="font-display mt-2 text-lg text-paper">Couldn’t reach the seismic feed</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-haze">
          The USGS earthquake feed didn’t respond. Check your connection, then re-establish the
          uplink.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-lg border border-signal/50 bg-signal/10 px-5 py-2 text-[12px] tracking-[0.1em] text-signal transition-colors hover:bg-signal/20"
        >
          RETRY UPLINK
        </button>
      </div>
    </div>
  )
}
