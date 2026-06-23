import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { MagBand, Period, Quake, ViewMode } from './types'
import { useEarthquakes } from './hooks/useEarthquakes'
import { useIss } from './hooks/useIss'
import { useNow } from './hooks/useNow'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useGeolocation } from './hooks/useGeolocation'
import { computeStats } from './lib/stats'
import { computeNear } from './lib/near'
import { haversineKm } from './lib/distance'
import { fetchQuakeById } from './lib/usgs'
import { shareEvent } from './lib/share'
import { Header } from './components/Header'
import { Controls } from './components/Controls'
import { StatsPanel } from './components/StatsPanel'
import { Legend } from './components/Legend'
import { EventFeed, type SortMode } from './components/EventFeed'
import { QuakeDetail } from './components/QuakeDetail'
import { Helicorder } from './components/Helicorder'
import { NearMe } from './components/NearMe'
import { Toast } from './components/Toast'
import { AmbientCaption } from './components/AmbientCaption'
import { EmbedBadge } from './components/EmbedBadge'
import { BootOverlay, ErrorOverlay } from './components/Overlays'

// The three.js scene is the heavy chunk — load it lazily so the HUD paints first.
const Scene = lazy(() => import('./three/Scene').then((m) => ({ default: m.Scene })))

const MAX_MARKERS = 1800
const PERIOD_MS: Record<Period, number> = {
  hour: 3600_000,
  day: 86_400_000,
  week: 604_800_000,
}
type MobileTab = 'feed' | 'stats' | 'setup'
const MOBILE_TABS: { id: MobileTab; label: string }[] = [
  { id: 'feed', label: 'FEED' },
  { id: 'stats', label: 'STATS' },
  { id: 'setup', label: 'SETUP' },
]

export default function App() {
  const [params] = useState(() => new URLSearchParams(window.location.search))
  const embed = params.get('embed') === '1'
  const initialEvent = params.get('event')
  const initialView: ViewMode = params.get('view') === 'satellite' ? 'satellite' : 'instrument'

  const [view, setView] = useState<ViewMode>(initialView)
  const [band, setBand] = useState<MagBand>('2.5')
  const [period, setPeriod] = useState<Period>('day')
  const [sort, setSort] = useState<SortMode>('recent')
  const [selectedId, setSelectedId] = useState<string | null>(initialEvent)
  const [issEnabled, setIssEnabled] = useState(true)
  const [mobileTab, setMobileTab] = useState<MobileTab>('feed')
  const [ambient, setAmbient] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [linkedQuake, setLinkedQuake] = useState<Quake | null>(null)

  const now = useNow(1000)
  const reduced = useReducedMotion()
  const feed = useEarthquakes(band, period)
  const issFeed = useIss(issEnabled)
  const geo = useGeolocation()

  const stats = useMemo(() => computeStats(feed.quakes), [feed.quakes])
  const near = useMemo(
    () => (geo.coords ? computeNear(feed.quakes, geo.coords.lat, geo.coords.lon) : null),
    [feed.quakes, geo.coords],
  )

  const selected = useMemo(() => {
    if (!selectedId) return null
    return (
      feed.quakes.find((q) => q.id === selectedId) ??
      (linkedQuake?.id === selectedId ? linkedQuake : null)
    )
  }, [feed.quakes, selectedId, linkedQuake])

  const rendered = useMemo(() => feed.quakes.slice(0, MAX_MARKERS), [feed.quakes])
  const truncated = Math.max(0, feed.quakes.length - MAX_MARKERS)
  const windowMs = PERIOD_MS[period]
  const lastEventTime = stats.mostRecent?.time ?? null

  const selectedDistance = useMemo(
    () =>
      selected && geo.coords
        ? haversineKm(geo.coords.lat, geo.coords.lon, selected.lat, selected.lon)
        : null,
    [selected, geo.coords],
  )
  const nearestPoint = near?.nearest
    ? { lat: near.nearest.quake.lat, lon: near.nearest.quake.lon }
    : null

  const selectId = (id: string) => setSelectedId(id)
  const selectQuake = (q: Quake) => setSelectedId(q.id)
  const clear = () => setSelectedId(null)

  const handleShare = useCallback(async (q: Quake) => {
    const r = await shareEvent(q)
    if (r === 'shared') setToast('Shared')
    else if (r === 'downloaded') setToast('Card saved · link copied')
    else if (r === 'error') setToast('Couldn’t create the card')
  }, [])

  // ---- ambient mode (fullscreen, auto-touring) ----
  const ambientRef = useRef(false)
  useEffect(() => {
    ambientRef.current = ambient
  }, [ambient])

  const enterExit = useCallback((on: boolean) => {
    setAmbient(on)
    if (on) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      setSelectedId(null)
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (embed) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (ambientRef.current) enterExit(false)
      } else if (e.key === 'a' || e.key === 'A') {
        enterExit(!ambientRef.current)
      }
    }
    const onFs = () => {
      if (!document.fullscreenElement && ambientRef.current) {
        setAmbient(false)
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFs)
    }
  }, [embed, enterExit])

  // featured events for the ambient camera tour (most significant first)
  const tour = useMemo(
    () => [...feed.quakes].sort((a, b) => b.sig - a.sig || b.mag - a.mag).slice(0, 12),
    [feed.quakes],
  )
  useEffect(() => {
    if (!ambient || embed || tour.length === 0) return
    let i = 0
    const advance = () => setSelectedId(tour[i % tour.length].id)
    const first = setTimeout(advance, 60)
    const t = setInterval(() => {
      i++
      advance()
    }, 7000)
    return () => {
      clearTimeout(first)
      clearInterval(t)
    }
  }, [ambient, embed, tour])

  // ---- deep-link: resolve a shared ?event= even if it aged out of the feed ----
  useEffect(() => {
    if (!initialEvent) return
    if (feed.quakes.some((q) => q.id === initialEvent)) return
    if (linkedQuake?.id === initialEvent) return
    let cancelled = false
    fetchQuakeById(initialEvent)
      .then((q) => {
        if (!cancelled && q) {
          setLinkedQuake(q)
          setSelectedId(q.id)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [initialEvent, feed.quakes, linkedQuake])

  const booting = feed.status === 'loading' && feed.quakes.length === 0
  const hardError = feed.status === 'error' && feed.quakes.length === 0

  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <Scene
            quakes={rendered}
            selected={selected}
            onSelect={selectQuake}
            issEnabled={issEnabled}
            iss={issFeed.iss}
            trail={issFeed.trail}
            reducedMotion={reduced}
            dataTime={feed.lastUpdated ?? 0}
            userLocation={geo.coords}
            nearestPoint={nearestPoint}
            view={view}
          />
        </Suspense>
      </div>

      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 50%, transparent 45%, rgba(6,8,16,0.55) 100%)',
        }}
      />

      {embed ? (
        <EmbedBadge />
      ) : ambient ? (
        <>
          <div className="pointer-events-none absolute left-5 top-5 z-30 flex items-center gap-2">
            <span className="live-dot" />
            <span className="font-display text-base font-bold tracking-[0.18em] text-paper">
              SEISMA
            </span>
          </div>
          <button
            type="button"
            onClick={() => enterExit(false)}
            className="pointer-events-auto absolute right-5 top-5 z-30 rounded-lg border border-line bg-ink/70 px-3 py-2 text-[11px] tracking-[0.14em] text-haze backdrop-blur transition-colors hover:text-paper"
          >
            EXIT · ESC
          </button>
          <AmbientCaption quake={selected} now={now} />
        </>
      ) : (
        <>
          {/* ---------- DESKTOP ---------- */}
          {/* click-through layer: only the panels (pointer-events-auto) catch the
              mouse, so dragging the empty space rotates the globe underneath */}
          <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
            <div className="absolute bottom-[140px] left-5 top-5 flex w-[300px] flex-col gap-3">
              <Header now={now} reconnecting={feed.reconnecting} hardError={false} />
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto scroll-thin pr-0.5">
                <StatsPanel stats={stats} period={period} now={now} onSelect={selectId} />
                {geo.coords && (
                  <NearMe
                    coords={geo.coords}
                    near={near}
                    now={now}
                    onSelect={selectId}
                    onClear={geo.clear}
                  />
                )}
              </div>
              {selected ? (
                <QuakeDetail
                  quake={selected}
                  now={now}
                  onClose={clear}
                  onShare={handleShare}
                  distanceKm={selectedDistance}
                />
              ) : (
                <Legend truncated={truncated} />
              )}
            </div>

            <div className="absolute bottom-[140px] right-5 top-5 flex w-[330px] flex-col gap-3">
              <Controls
                view={view}
                setView={setView}
                period={period}
                setPeriod={setPeriod}
                band={band}
                setBand={setBand}
                issEnabled={issEnabled}
                setIssEnabled={setIssEnabled}
                issError={issFeed.error}
                geoStatus={geo.status}
                hasLocation={!!geo.coords}
                onLocate={geo.request}
                onAmbient={() => enterExit(true)}
              />
              <div className="min-h-0 flex-1">
                <EventFeed
                  quakes={feed.quakes}
                  now={now}
                  selectedId={selectedId}
                  onSelect={selectId}
                  sort={sort}
                  setSort={setSort}
                />
              </div>
            </div>

            <div className="absolute bottom-5 left-5 right-5">
              <Helicorder
                key={`${band}-${period}`}
                quakes={feed.quakes}
                now={now}
                windowMs={windowMs}
                lastEventTime={lastEventTime}
                reducedMotion={reduced}
              />
            </div>
          </div>

          {/* ---------- MOBILE ---------- */}
          <div className="pointer-events-none absolute inset-0 z-20 lg:hidden">
            <div className="pointer-events-none absolute left-4 right-4 top-4">
              <Header now={now} reconnecting={feed.reconnecting} hardError={false} />
            </div>

            <div className="absolute inset-x-0 bottom-0 space-y-2 p-3">
              <Helicorder
                key={`m-${band}-${period}`}
                quakes={feed.quakes}
                now={now}
                windowMs={windowMs}
                lastEventTime={lastEventTime}
                reducedMotion={reduced}
              />

              <div className="pointer-events-auto overflow-hidden rounded-2xl border border-line bg-ink/95 backdrop-blur-xl">
                {selected ? (
                  <div className="p-3">
                    <QuakeDetail
                      quake={selected}
                      now={now}
                      onClose={clear}
                      onShare={handleShare}
                      distanceKm={selectedDistance}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex border-b border-line">
                      {MOBILE_TABS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={mobileTab === t.id}
                          onClick={() => setMobileTab(t.id)}
                          className={`flex-1 py-2.5 text-[11px] tracking-[0.16em] transition-colors ${
                            mobileTab === t.id ? 'text-signal' : 'text-haze hover:text-paper'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <div className="h-[42vh] overflow-y-auto p-3">
                      {mobileTab === 'feed' && (
                        <div className="h-full">
                          <EventFeed
                            quakes={feed.quakes}
                            now={now}
                            selectedId={selectedId}
                            onSelect={selectId}
                            sort={sort}
                            setSort={setSort}
                          />
                        </div>
                      )}
                      {mobileTab === 'stats' && (
                        <div className="space-y-3">
                          <StatsPanel stats={stats} period={period} now={now} onSelect={selectId} />
                          {geo.coords && (
                            <NearMe
                              coords={geo.coords}
                              near={near}
                              now={now}
                              onSelect={selectId}
                              onClear={geo.clear}
                            />
                          )}
                        </div>
                      )}
                      {mobileTab === 'setup' && (
                        <div className="space-y-3">
                          <Controls
                            view={view}
                            setView={setView}
                            period={period}
                            setPeriod={setPeriod}
                            band={band}
                            setBand={setBand}
                            issEnabled={issEnabled}
                            setIssEnabled={setIssEnabled}
                            issError={issFeed.error}
                            geoStatus={geo.status}
                            hasLocation={!!geo.coords}
                            onLocate={geo.request}
                            onAmbient={() => enterExit(true)}
                          />
                          <Legend truncated={truncated} />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      {booting && <BootOverlay />}
      {hardError && <ErrorOverlay onRetry={feed.refresh} />}
    </div>
  )
}
