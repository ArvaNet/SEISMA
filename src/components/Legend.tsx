interface Props {
  truncated: number
}

export function Legend({ truncated }: Props) {
  return (
    <section className="panel pointer-events-auto w-full p-3.5">
      <p className="eyebrow">Magnitude</p>
      <p className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-haze-dim">
        depth · larger = stronger
      </p>
      <div
        className="mt-3 h-2.5 w-full rounded-full"
        style={{
          background:
            'linear-gradient(90deg, #36d6c3 0%, #f2c14e 42%, #f2693c 72%, #e5484d 100%)',
          boxShadow: '0 0 16px -6px #f2693c',
        }}
      />
      <div className="tnum mt-2 flex justify-between text-[10px] text-haze">
        <span>M1</span>
        <span>M3</span>
        <span>M5</span>
        <span>M7+</span>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-haze">
        {truncated > 0 ? (
          <span className="text-mag-light">
            Showing newest 1,800 of many — narrow the window for the full set.
          </span>
        ) : (
          'Click any marker or feed row to inspect an event.'
        )}
      </p>
    </section>
  )
}
