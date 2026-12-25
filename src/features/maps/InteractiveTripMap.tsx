'use client'

// ============================================================
// InteractiveTripMap — Zero-Dependency Slippy OSM Tile Map
// ============================================================
// - Real OpenStreetMap tiles (Web Mercator) with offline SVG grid fallback
// - Drag-to-pan, Zoom +/-, Fit Bounds
// - Color-coded pins by PlaceCategory (Hotel, Restaurant, Attraction, etc.)
// - Sequential SVG route lines connecting Day N stops in order
// - Click pin <-> highlight corresponding itinerary item
// ============================================================

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Minus, Crosshair, MapPin } from 'lucide-react'
import type { Coordinates, PlaceCategory, TripActivity } from '@/types/trip'
import {
  computeBoundsCenterAndZoom,
  latLngToWorldPixel,
  worldPixelToLatLng,
} from './routeOptimizer'

interface InteractiveTripMapProps {
  activities: TripActivity[]
  fallbackCenter?: Coordinates
  highlightedActivityId?: string | null
  onSelectPin: (activityId: string) => void
}

const PIN_STYLES: Record<PlaceCategory, { bg: string; label: string }> = {
  HOTEL: { bg: '#4f46e5', label: 'Hotel' },
  RESTAURANT: { bg: '#d97706', label: 'Restaurant' },
  ATTRACTION: { bg: '#2563eb', label: 'Attraction' },
  NATURE: { bg: '#059669', label: 'Nature' },
  SHOPPING: { bg: '#db2777', label: 'Shopping' },
  TRANSIT: { bg: '#475569', label: 'Transit' },
  OTHER: { bg: '#64748b', label: 'Other' },
}

const TILE_SIZE = 256
const MAP_WIDTH = 680
const MAP_HEIGHT = 420

export function InteractiveTripMap({
  activities,
  fallbackCenter = { lat: 35.6762, lng: 139.6503 },
  highlightedActivityId,
  onSelectPin,
}: InteractiveTripMapProps) {
  const pinnedActivities = useMemo(
    () =>
      activities
        .filter((a): a is TripActivity & { coordinates: Coordinates } => Boolean(a.coordinates))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [activities]
  )

  const [zoom, setZoom] = useState(12)
  const [center, setCenter] = useState<Coordinates>(fallbackCenter)
  const [failedTiles, setFailedTiles] = useState<Record<string, boolean>>({})
  const dragRef = useRef<{ x: number; y: number; centerWorld: { x: number; y: number } } | null>(null)

  const fitBounds = () => {
    const pts = pinnedActivities.map((a) => a.coordinates)
    if (pts.length === 0) {
      setCenter(fallbackCenter)
      setZoom(11)
      return
    }
    const fit = computeBoundsCenterAndZoom(pts, MAP_WIDTH, MAP_HEIGHT)
    setCenter(fit.center)
    setZoom(fit.zoom)
  }

  // Auto-fit when pinned activity set changes
  const pinSignature = pinnedActivities.map((a) => `${a.id}:${a.coordinates.lat}:${a.coordinates.lng}`).join('|')
  const [prevPinSignature, setPrevPinSignature] = useState<string | null>(null)
  if (pinSignature !== prevPinSignature) {
    setPrevPinSignature(pinSignature)
    const pts = pinnedActivities.map((a) => a.coordinates)
    if (pts.length === 0) {
      setCenter(fallbackCenter)
      setZoom(11)
    } else {
      const fit = computeBoundsCenterAndZoom(pts, MAP_WIDTH, MAP_HEIGHT)
      setCenter(fit.center)
      setZoom(fit.zoom)
    }
  }

  // Smoothly pan to highlighted item when clicked from itinerary
  const [prevHighlightedId, setPrevHighlightedId] = useState<string | null | undefined>(highlightedActivityId)
  if (highlightedActivityId !== prevHighlightedId) {
    setPrevHighlightedId(highlightedActivityId)
    if (highlightedActivityId) {
      const match = pinnedActivities.find((a) => a.id === highlightedActivityId)
      if (match) setCenter(match.coordinates)
    }
  }

  const centerWorld = latLngToWorldPixel(center.lat, center.lng, zoom)
  const topLeftX = centerWorld.x - MAP_WIDTH / 2
  const topLeftY = centerWorld.y - MAP_HEIGHT / 2

  // Compute visible OSM tiles
  const minTileX = Math.floor(topLeftX / TILE_SIZE)
  const maxTileX = Math.floor((topLeftX + MAP_WIDTH) / TILE_SIZE)
  const minTileY = Math.floor(topLeftY / TILE_SIZE)
  const maxTileY = Math.floor((topLeftY + MAP_HEIGHT) / TILE_SIZE)
  const maxTileIndex = Math.pow(2, zoom)

  const tiles: Array<{ key: string; url: string; left: number; top: number }> = []
  for (let tx = minTileX; tx <= maxTileX; tx++) {
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty >= maxTileIndex) continue
      const wrappedX = ((tx % maxTileIndex) + maxTileIndex) % maxTileIndex
      const key = `${zoom}/${wrappedX}/${ty}`
      tiles.push({
        key,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
        left: tx * TILE_SIZE - topLeftX,
        top: ty * TILE_SIZE - topLeftY,
      })
    }
  }

  const projectedPins = pinnedActivities.map((act, idx) => {
    const world = latLngToWorldPixel(act.coordinates.lat, act.coordinates.lng, zoom)
    return {
      activity: act,
      order: idx + 1,
      x: world.x - topLeftX,
      y: world.y - topLeftY,
    }
  })

  const polylinePoints = projectedPins.map((p) => `${p.x},${p.y}`).join(' ')

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { x: e.clientX, y: e.clientY, centerWorld }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.x
    const dy = e.clientY - dragRef.current.y
    const next = worldPixelToLatLng(
      dragRef.current.centerWorld.x - dx,
      dragRef.current.centerWorld.y - dy,
      zoom
    )
    setCenter(next)
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  return (
    <div className="rounded-2xl border border-[#EAE5DA] bg-white overflow-hidden shadow-sm">
      {/* Interactive Viewport */}
      <div
        className="relative w-full h-[380px] sm:h-[420px] overflow-hidden bg-sky-50 select-none cursor-grab active:cursor-grabbing"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Inner normalized coordinate plane centered at viewport */}
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: MAP_WIDTH,
            height: MAP_HEIGHT,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {/* OpenStreetMap Tiles */}
          {tiles.map((tile) =>
            failedTiles[tile.key] ? null : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={tile.key}
                src={tile.url}
                alt=""
                draggable={false}
                onError={() =>
                  setFailedTiles((prev) => ({ ...prev, [tile.key]: true }))
                }
                style={{
                  position: 'absolute',
                  left: tile.left,
                  top: tile.top,
                  width: TILE_SIZE,
                  height: TILE_SIZE,
                  pointerEvents: 'none',
                }}
              />
            )
          )}

          {/* Sequential Route Polylines */}
          {projectedPins.length > 1 && (
            <svg
              width={MAP_WIDTH}
              height={MAP_HEIGHT}
              className="absolute inset-0 pointer-events-none"
            >
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#ffffff"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#2563eb"
                strokeWidth="3.5"
                strokeDasharray="8 6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}

          {/* Numbered Color-Coded Pins */}
          {projectedPins.map(({ activity, order, x, y }) => {
            const style = PIN_STYLES[activity.category] ?? PIN_STYLES.OTHER
            const isActive = highlightedActivityId === activity.id
            return (
              <button
                key={activity.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectPin(activity.id)
                }}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  transform: 'translate(-50%, -100%)',
                  zIndex: isActive ? 30 : 10 + order,
                }}
                className="group flex flex-col items-center focus:outline-none"
                title={`${order}. ${activity.title} (${style.label})`}
              >
                <span
                  className={`flex items-center justify-center rounded-full text-white font-black text-xs shadow-lg border-2 border-white transition-transform ${
                    isActive ? 'h-9 w-9 scale-110 ring-4 ring-primary-400/50' : 'h-7 w-7 group-hover:scale-110'
                  }`}
                  style={{ backgroundColor: style.bg }}
                >
                  {order}
                </span>
                <span
                  className={`mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm whitespace-nowrap transition-opacity border ${
                    isActive
                      ? 'bg-[#14243A] text-white border-slate-700 opacity-100'
                      : 'bg-white/95 text-[#252A31] border-[#EAE5DA] opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {activity.title}
                </span>
              </button>
            )
          })}
        </div>

        {/* Empty State Overlay */}
        {pinnedActivities.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-white/90 backdrop-blur-xs border border-[#EAE5DA] rounded-2xl px-4 py-3 text-center shadow-sm">
              <MapPin className="h-5 w-5 text-[#77808C] mx-auto mb-1" />
              <p className="text-xs font-semibold text-[#252A31]">No pinned stops on this day</p>
              <p className="text-[11px] text-[#77808C]">
                Add a nearby place or apply an AI plan to see pins & routes.
              </p>
            </div>
          </div>
        )}

        {/* Map Controls */}
        <div className="absolute top-3 right-3 z-40 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(17, z + 1))}
            aria-label="Zoom in"
            className="h-8 w-8 rounded-lg bg-white border border-[#EAE5DA] shadow-sm flex items-center justify-center text-[#252A31] hover:bg-[#F8F6F1]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(2, z - 1))}
            aria-label="Zoom out"
            className="h-8 w-8 rounded-lg bg-white border border-[#EAE5DA] shadow-sm flex items-center justify-center text-[#252A31] hover:bg-[#F8F6F1]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={fitBounds}
            aria-label="Fit all pins"
            title="Fit all pins"
            className="h-8 w-8 rounded-lg bg-white border border-[#EAE5DA] shadow-sm flex items-center justify-center text-[#14243A] hover:bg-[#F8F6F1]"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        </div>

        {/* Attribution */}
        <div className="absolute bottom-2 right-2 z-40 text-[9px] text-[#77808C] bg-white/80 px-1.5 py-0.5 rounded">
          © OpenStreetMap contributors
        </div>
      </div>

      {/* Category Color Legend */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-[#F8F6F1] border-t border-[#EAE5DA] text-[11px] text-[#77808C]">
        {(['HOTEL', 'ATTRACTION', 'RESTAURANT', 'NATURE', 'SHOPPING', 'TRANSIT'] as PlaceCategory[]).map(
          (cat) => (
            <span key={cat} className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: PIN_STYLES[cat].bg }}
              />
              {PIN_STYLES[cat].label}
            </span>
          )
        )}
      </div>
    </div>
  )
}
