'use client'

// ============================================================
// InteractiveTripMap — Zero-Dependency Slippy OSM Tile Map
// ============================================================
// - Real OpenStreetMap tiles (Web Mercator); grid background if they can't load
// - Drawn at the container's measured size, so pins always fit on phones and
//   the map corrects itself when its tab opens or the screen rotates
// - Drag to pan, pinch / buttons / double-click / Ctrl+wheel to zoom
// - Tap a pin for its details; activities without a location are listed and
//   can be placed by tapping the map (when onSetLocation is given)
// ============================================================

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Minus, Crosshair, MapPin, X, Clock } from 'lucide-react'
import type { Coordinates, PlaceCategory, TripActivity } from '@/types/trip'
import { Button } from '@/components/ui/Button'
import { formatTimeRange } from '@/lib/utils/date'
import {
  latLngToWorldPixel,
  worldPixelToLatLng,
} from './routeOptimizer'

interface InteractiveTripMapProps {
  activities: TripActivity[]
  /** Where to start when placing a pin and nothing is pinned yet */
  fallbackCenter?: Coordinates
  highlightedActivityId?: string | null
  onSelectPin: (activityId: string | null) => void
  /** Omit for read-only users */
  onSetLocation?: (activity: TripActivity, coordinates: Coordinates) => Promise<void>
}

type PinnedActivity = TripActivity & { coordinates: Coordinates }
type View = { center: Coordinates; zoom: number }

// All colours keep white pin numbers at 4.5:1 or better
const PIN_STYLES: Record<PlaceCategory, { bg: string; label: string }> = {
  HOTEL: { bg: '#4f46e5', label: 'Hotel' },
  RESTAURANT: { bg: '#b45309', label: 'Restaurant' },
  ATTRACTION: { bg: '#2563eb', label: 'Attraction' },
  NATURE: { bg: '#047857', label: 'Nature' },
  SHOPPING: { bg: '#be185d', label: 'Shopping' },
  TRANSIT: { bg: '#475569', label: 'Transit' },
  OTHER: { bg: '#64748b', label: 'Other' },
}

const TILE_SIZE = 256
const MIN_ZOOM = 0
const MAX_ZOOM = 18
const WORLD_VIEW: View = { center: { lat: 20, lng: 0 }, zoom: 1 }
/** Finger/mouse movement below this is a tap, not a drag */
const TAP_SLOP_PX = 8

/** Zoom buttons (44px + margin) plus half a pin */
const CONTROLS_GUTTER_PX = 76

const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z))

/** "35.6586, 139.7454" → coordinates, or null */
function parseCoordinateText(text: string): Coordinates | null {
  const match = /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(text)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  return Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

/** The closest view that shows every pin, clear of the edges and the zoom buttons. */
function fitPins(points: Coordinates[], w: number, h: number): View {
  const world = points.map((p) => latLngToWorldPixel(p.lat, p.lng, 0))
  const xs = world.map((p) => p.x)
  const ys = world.map((p) => p.y)
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const scale = Math.min(
    Math.max(w - 2 * CONTROLS_GUTTER_PX, 60) / (maxX - minX),
    Math.max(h - 90, 60) / (maxY - minY)
  )
  return {
    center: worldPixelToLatLng((minX + maxX) / 2, (minY + maxY) / 2, 0),
    // One pin, or several at the same spot: scale is Infinity, so use street level
    zoom: clampZoom(Math.min(Math.log2(scale), 14)),
  }
}

/** Moves the view so the point under (px, py) stays put while the zoom changes. */
function zoomAround(view: View, nextZoom: number, px: number, py: number, w: number, h: number): View {
  const zoom = clampZoom(nextZoom)
  const c = latLngToWorldPixel(view.center.lat, view.center.lng, view.zoom)
  const scale = 2 ** (zoom - view.zoom)
  const dx = px - w / 2
  const dy = py - h / 2
  return { zoom, center: worldPixelToLatLng((c.x + dx) * scale - dx, (c.y + dy) * scale - dy, zoom) }
}

export function InteractiveTripMap({
  activities,
  fallbackCenter,
  highlightedActivityId,
  onSelectPin,
  onSetLocation,
}: InteractiveTripMapProps) {
  const sorted = useMemo(() => [...activities].sort((a, b) => a.sortOrder - b.sortOrder), [activities])
  const pinned = useMemo(() => sorted.filter((a): a is PinnedActivity => Boolean(a.coordinates)), [sorted])
  const unpinned = useMemo(() => sorted.filter((a) => !a.coordinates), [sorted])

  const [viewport, setViewport] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  // null = follow the pins: always fitted to the current size. Panning or zooming sets it.
  const [userView, setUserView] = useState<View | null>(null)
  const [failedTiles, setFailedTiles] = useState<Record<string, boolean>>({})

  // Placing mode: which activity gets a location, and the pin position not yet saved
  const [placingId, setPlacingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Coordinates | null>(null)
  const [coordinateText, setCoordinateText] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const placing = placingId ? sorted.find((a) => a.id === placingId) ?? null : null

  // Real size of the map area. Also fires when a hidden tab becomes visible.
  useEffect(() => {
    if (!viewport) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setSize({ w: width, h: height })
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [viewport])

  // Tiles that failed while offline get another chance
  useEffect(() => {
    const retry = () => setFailedTiles({})
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [])

  // Refit when the set of pins changes (other day selected, pin added)
  const pinSignature = pinned.map((a) => `${a.id}:${a.coordinates.lat}:${a.coordinates.lng}`).join('|')
  const [prevPinSignature, setPrevPinSignature] = useState(pinSignature)
  if (pinSignature !== prevPinSignature) {
    setPrevPinSignature(pinSignature)
    if (!placing) setUserView(null)
  }

  const w = size?.w ?? 0
  const h = size?.h ?? 0
  const view = useMemo<View>(() => {
    if (userView) return userView
    if (pinned.length > 0) return fitPins(pinned.map((a) => a.coordinates), w, h)
    return fallbackCenter ? { center: fallbackCenter, zoom: 12 } : WORLD_VIEW
  }, [userView, pinned, fallbackCenter, w, h])

  const centerWorld = latLngToWorldPixel(view.center.lat, view.center.lng, view.zoom)
  const left = centerWorld.x - w / 2
  const top = centerWorld.y - h / 2
  const toScreen = ({ lat, lng }: Coordinates) => {
    const p = latLngToWorldPixel(lat, lng, view.zoom)
    return { x: p.x - left, y: p.y - top }
  }

  // Tiles exist for whole zoom levels only; in between (pinching) they are scaled
  const tileZoom = Math.round(view.zoom)
  const tileSize = TILE_SIZE * 2 ** (view.zoom - tileZoom)
  const tileCount = 2 ** tileZoom
  const tiles: Array<{ key: string; id: string; url: string; left: number; top: number }> = []
  if (size) {
    for (let tx = Math.floor(left / tileSize); tx * tileSize < left + w; tx++) {
      for (let ty = Math.max(0, Math.floor(top / tileSize)); ty * tileSize < top + h && ty < tileCount; ty++) {
        const wrappedX = ((tx % tileCount) + tileCount) % tileCount
        const id = `${tileZoom}/${wrappedX}/${ty}`
        tiles.push({
          key: `${tileZoom}/${tx}/${ty}`,
          id,
          url: `https://tile.openstreetmap.org/${id}.png`,
          left: tx * tileSize - left,
          top: ty * tileSize - top,
        })
      }
    }
  }
  const tilesUnavailable = tiles.length > 0 && tiles.every((t) => failedTiles[t.id])

  const pins = pinned.map((activity, i) => ({ activity, order: i + 1, ...toScreen(activity.coordinates) }))
  const selected = pinned.find((a) => a.id === highlightedActivityId) ?? null

  // ── Gestures ───────────────────────────────────────────────
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ view: View; x: number; y: number; distance: number; moved: boolean } | null>(null)

  const readGesture = () => {
    const pts = [...pointers.current.values()].slice(0, 2)
    const x = pts.reduce((s, p) => s + p.x, 0) / pts.length
    const y = pts.reduce((s, p) => s + p.y, 0) / pts.length
    return { x, y, distance: pts.length === 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0 }
  }
  const localPoint = (e: React.PointerEvent | React.MouseEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, localPoint(e))
    gesture.current = { view, ...readGesture(), moved: gesture.current?.moved ?? false }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    if (!start || !pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, localPoint(e))
    const now = readGesture()
    const isPinch = start.distance > 0 && now.distance > 0
    if (!start.moved && !isPinch && Math.hypot(now.x - start.x, now.y - start.y) < TAP_SLOP_PX) return
    start.moved = true
    const zoom = isPinch ? start.view.zoom + Math.log2(now.distance / start.distance) : start.view.zoom
    const zoomed = zoomAround(start.view, zoom, start.x, start.y, w, h)
    const c = latLngToWorldPixel(zoomed.center.lat, zoomed.center.lng, zoomed.zoom)
    setUserView({
      zoom: zoomed.zoom,
      center: worldPixelToLatLng(c.x - (now.x - start.x), c.y - (now.y - start.y), zoomed.zoom),
    })
  }

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    if (!pointers.current.delete(e.pointerId) || !start) return
    if (pointers.current.size > 0) {
      // One finger lifted after a pinch: carry on as a drag from here
      gesture.current = { view, ...readGesture(), moved: true }
      return
    }
    gesture.current = null
    if (start.moved || e.type === 'pointercancel') return
    if (placing) {
      const { x, y } = localPoint(e)
      setDraft(worldPixelToLatLng(left + x, top + y, view.zoom))
      setCoordinateText('')
    } else {
      onSelectPin(null)
    }
  }

  const zoomBy = (delta: number, x = w / 2, y = h / 2) =>
    setUserView(zoomAround(view, Math.round(view.zoom) + delta, x, y, w, h))

  // Ctrl/Cmd + wheel (and trackpad pinch) zooms; a plain wheel keeps scrolling the page
  useEffect(() => {
    if (!viewport || !size) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const box = viewport.getBoundingClientRect()
      setUserView(zoomAround(view, view.zoom - e.deltaY / 200, e.clientX - box.left, e.clientY - box.top, size.w, size.h))
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', onWheel)
  }, [viewport, size, view])

  /** On narrow maps the details card covers the lower part, so slide the tapped pin above it. */
  const handlePinClick = (clicked: (typeof pins)[number]) => {
    // Pins on top of each other: every further tap moves on to the next one underneath
    const stack = pins.filter((p) => Math.hypot(p.x - clicked.x, p.y - clicked.y) < 24)
    const current = stack.findIndex((p) => p.activity.id === selected?.id)
    const pin = current === -1 ? clicked : stack.length > 1 ? stack[(current + 1) % stack.length] : null
    if (pin && w < 640 && pin.y > h * 0.3) {
      setUserView({ zoom: view.zoom, center: worldPixelToLatLng(centerWorld.x, centerWorld.y + pin.y - h * 0.2, view.zoom) })
    }
    onSelectPin(pin?.activity.id ?? null)
  }

  // ── Placing ────────────────────────────────────────────────
  const startPlacing = (activity: TripActivity) => {
    setPlacingId(activity.id)
    setDraft(activity.coordinates ?? null)
    setCoordinateText('')
    setSaveError(null)
    onSelectPin(null)
    if (activity.coordinates) setUserView({ center: activity.coordinates, zoom: 14 })
  }
  const stopPlacing = () => {
    setPlacingId(null)
    setDraft(null)
    setUserView(null)
  }
  const savePlacing = async () => {
    if (!placing || !draft || !onSetLocation) return
    setIsSaving(true)
    setSaveError(null)
    try {
      // The database keeps 7 decimals; 6 is already about 10 cm
      await onSetLocation(placing, { lat: Number(draft.lat.toFixed(6)), lng: Number(draft.lng.toFixed(6)) })
      stopPlacing()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the location.')
    } finally {
      setIsSaving(false)
    }
  }

  const showMap = pinned.length > 0 || placing !== null
  const draftPoint = draft ? toScreen(draft) : null
  const usedCategories = (Object.keys(PIN_STYLES) as PlaceCategory[]).filter((c) => pinned.some((a) => a.category === c))

  return (
    <div className="rounded-2xl border border-sand bg-white overflow-hidden shadow-sm">
      {placing && (
        <div className="space-y-3 border-b border-sand bg-gold-subtle p-4" role="region" aria-label="Set location">
          <p className="text-sm text-ink">
            <span className="font-semibold text-navy">Tap the map</span> where “{placing.title}” takes place.
            {draft && ' Tap again to move the pin.'}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              aria-label="Coordinates"
              placeholder="Or paste: 35.6586, 139.7454"
              value={coordinateText}
              onChange={(e) => {
                setCoordinateText(e.target.value)
                const coords = parseCoordinateText(e.target.value)
                if (coords) {
                  setDraft(coords)
                  setUserView({ center: coords, zoom: 15 })
                }
              }}
              className="min-w-0 flex-1 rounded-lg border border-sand bg-white px-3 py-2 text-sm text-ink"
            />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={stopPlacing} disabled={isSaving} className="flex-1 sm:flex-none">
                Cancel
              </Button>
              <Button onClick={savePlacing} disabled={!draft} isLoading={isSaving} className="flex-1 whitespace-nowrap sm:flex-none">
                Save location
              </Button>
            </div>
          </div>
          {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
        </div>
      )}

      {showMap ? (
        <div
          ref={setViewport}
          role="application"
          aria-label="Trip map"
          className={`relative w-full h-[min(440px,62svh)] overflow-hidden bg-sky-50 select-none touch-none ${
            placing ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
          }`}
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onDoubleClick={(e) => {
            if (placing || (e.target as HTMLElement).closest('button, a')) return
            const { x, y } = localPoint(e)
            zoomBy(1, x, y)
          }}
        >
          {tiles.map((tile) =>
            failedTiles[tile.id] ? null : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={tile.key}
                src={tile.url}
                alt=""
                draggable={false}
                onError={() => setFailedTiles((prev) => ({ ...prev, [tile.id]: true }))}
                className="pointer-events-none absolute max-w-none"
                style={{ left: tile.left, top: tile.top, width: tileSize, height: tileSize }}
              />
            )
          )}

          {size && pins.length > 1 && (
            <svg width={w} height={h} className="pointer-events-none absolute inset-0" aria-hidden="true">
              <polyline
                points={pins.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#14243A"
                strokeWidth={3}
                strokeDasharray="6 6"
                strokeLinejoin="round"
                strokeOpacity={0.65}
              />
            </svg>
          )}

          {size &&
            pins.map((pin) => {
              const { activity, order, x, y } = pin
              const isActive = activity.id === selected?.id
              return (
                <button
                  key={activity.id}
                  type="button"
                  disabled={placing !== null}
                  onClick={() => handlePinClick(pin)}
                  aria-label={`Stop ${order}: ${activity.title}`}
                  aria-pressed={isActive}
                  className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-navy disabled:pointer-events-none disabled:opacity-75 shrink-0"
                  style={{ left: x, top: y, zIndex: isActive ? 30 : 10 }}
                >
                  <span
                    className={`flex items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-lg transition-all ${
                      isActive ? 'h-10 w-10 ring-4 ring-gold' : 'h-8 w-8'
                    }`}
                    style={{ backgroundColor: PIN_STYLES[activity.category].bg }}
                  >
                    {order}
                  </span>
                </button>
              )
            })}

          {draftPoint && (
            <MapPin
              className="pointer-events-none absolute z-30 h-10 w-10 -translate-x-1/2 -translate-y-full fill-gold text-navy drop-shadow-lg"
              style={{ left: draftPoint.x, top: draftPoint.y }}
              aria-hidden="true"
            />
          )}

          <div className="absolute right-3 top-3 z-40 flex flex-col gap-1.5">
            {[
              { label: 'Zoom in', icon: Plus, onClick: () => zoomBy(1) },
              { label: 'Zoom out', icon: Minus, onClick: () => zoomBy(-1) },
              { label: 'Fit all pins', icon: Crosshair, onClick: () => setUserView(null) },
            ].map(({ label, icon: Icon, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                aria-label={label}
                title={label}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-sand bg-white text-navy shadow-sm hover:bg-ivory shrink-0"
              >
                <Icon className="h-5 w-5" />
              </button>
            ))}
          </div>

          {tilesUnavailable && (
            <p className="pointer-events-none absolute left-3 right-16 top-3 z-40 rounded-lg border border-sand bg-white px-3 py-2 text-sm text-ink">
              The street map can’t load right now. Your pins are still in the right places.
            </p>
          )}

          {selected && !placing && (
            <div
              className="absolute inset-x-2 bottom-7 z-40 max-h-[60%] cursor-auto touch-auto select-text overflow-y-auto rounded-xl border border-sand bg-white p-4 shadow-xl sm:right-auto sm:w-80"
              role="dialog"
              aria-label={selected.title}
              onPointerDown={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-muted">
                    {selected.dayNumber ? `Day ${selected.dayNumber} · ` : ''}
                    {PIN_STYLES[selected.category].label}
                  </p>
                  <p className="text-base font-semibold text-navy break-words">{selected.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPin(null)}
                  aria-label="Close details"
                  className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-ivory"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink">
                <Clock className="h-4 w-4 text-muted" />
                {formatTimeRange(selected.startTime || null, selected.endTime || null)}
              </p>
              {selected.description && <p className="mt-2 text-sm text-ink break-words">{selected.description}</p>}
              {selected.notes && <p className="mt-2 text-sm italic text-muted break-words">{selected.notes}</p>}
              {onSetLocation && (
                <Button variant="secondary" size="sm" onClick={() => startPlacing(selected)} className="mt-3">
                  Change location
                </Button>
              )}
            </div>
          )}

          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-1 right-1 z-30 rounded bg-white/90 px-1.5 py-0.5 text-xs text-ink"
          >
            © OpenStreetMap contributors
          </a>
        </div>
      ) : (
        <div className="px-6 py-10 text-center">
          <MapPin className="mx-auto mb-2 h-7 w-7 text-muted" />
          <p className="text-base font-semibold text-navy">
            {activities.length === 0 ? 'No activities here yet' : 'No locations set yet'}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            {activities.length === 0
              ? 'Add activities to your itinerary, then give them a location to see them on the map.'
              : `${activities.length === 1 ? 'This activity has' : `These ${activities.length} activities have`} no location, so there is nothing to show on the map.${
                  onSetLocation ? ' Choose one below to place it.' : ''
                }`}
          </p>
        </div>
      )}

      {pinned.length > 0 && (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-sand bg-ivory px-4 py-2.5 text-xs font-medium text-muted">
          {usedCategories.map((cat) => (
            <li key={cat} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIN_STYLES[cat].bg }} />
              {PIN_STYLES[cat].label}
            </li>
          ))}
        </ul>
      )}

      {unpinned.length > 0 && !placing && (
        <div className="border-t border-sand px-4 py-3">
          <p className="text-sm font-semibold text-navy">
            {unpinned.length} {unpinned.length === 1 ? 'activity has' : 'activities have'} no location
          </p>
          <ul className="mt-1 divide-y divide-sand">
            {unpinned.map((activity) => (
              <li key={activity.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 text-sm text-ink break-words">
                  {activity.dayNumber ? <span className="text-muted">Day {activity.dayNumber} · </span> : null}
                  {activity.title}
                </span>
                {onSetLocation && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => startPlacing(activity)}
                    aria-label={`Set location for ${activity.title}`}
                    className="shrink-0 whitespace-nowrap"
                  >
                    <MapPin className="h-4 w-4" />
                    Set location
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
