import { magHex } from '../lib/format'

interface Props {
  mag: number
  size?: 'sm' | 'lg'
}

/** A magnitude badge whose fill is driven by the seismic color scale. */
export function MagChip({ mag, size = 'sm' }: Props) {
  const color = magHex(mag)
  const isLg = size === 'lg'
  return (
    <span
      className={`font-display tnum inline-flex items-center justify-center font-semibold leading-none ${
        isLg ? 'h-12 w-12 rounded-xl text-2xl' : 'h-7 w-9 rounded-md text-[13px]'
      }`}
      style={{
        color,
        background: `color-mix(in oklab, ${color} 16%, transparent)`,
        border: `1px solid color-mix(in oklab, ${color} 45%, transparent)`,
        boxShadow: `0 0 14px -4px ${color}`,
      }}
    >
      {mag.toFixed(1)}
    </span>
  )
}
