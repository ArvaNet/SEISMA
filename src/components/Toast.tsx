import { useEffect } from 'react'

interface Props {
  message: string
  onDone: () => void
}

export function Toast({ message, onDone }: Props) {
  useEffect(() => {
    const t = setTimeout(onDone, 3500)
    return () => clearTimeout(t)
  }, [message, onDone])

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[120px] z-40 flex justify-center px-4 lg:bottom-[160px]">
      <div className="animate-rise panel pointer-events-auto flex items-center gap-2 px-4 py-2.5 text-[12px] text-paper">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-mag-micro" />
        {message}
      </div>
    </div>
  )
}
