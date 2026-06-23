import type { Quake } from '../types'
import { renderEventCard } from './shareCard'

export type ShareResult = 'shared' | 'downloaded' | 'cancelled' | 'error'

export function eventShareUrl(id: string): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}?event=${encodeURIComponent(id)}`
}

/**
 * Share an event card. Prefers the native share sheet (with the PNG + deep link);
 * falls back to downloading the card and copying the link to the clipboard.
 */
export async function shareEvent(q: Quake): Promise<ShareResult> {
  const url = eventShareUrl(q.id)
  let blob: Blob
  try {
    blob = await renderEventCard(q, url)
  } catch {
    return 'error'
  }
  const filename = `seisma-M${q.mag.toFixed(1)}.png`
  const file = new File([blob], filename, { type: 'image/png' })

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean
  }
  if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({
        files: [file],
        title: `M${q.mag.toFixed(1)} — ${q.place}`,
        text: `M${q.mag.toFixed(1)} earthquake · ${q.place}`,
        url,
      })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // otherwise fall through to the download path
    }
  }

  try {
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(href), 4000)
    try {
      await navigator.clipboard?.writeText(url)
    } catch {
      /* clipboard is best-effort */
    }
    return 'downloaded'
  } catch {
    return 'error'
  }
}
