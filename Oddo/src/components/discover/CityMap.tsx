'use client'

// ============================================================
// CityMap Component (Interactive Leaflet Map for Discover)
// Displays seeded City latitude/longitude markers with popups.
// Load via next/dynamic(..., { ssr: false }) because Leaflet
// requires the browser window object.
// ============================================================

import React, { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import type { City } from '@/types'

export interface CityMapProps {
  cities: City[]
  onAddToTrip?: (city: City) => void
  onSelectCity?: (city: City) => void
  heightClassName?: string
  singleCityZoom?: number
  className?: string
}

type ValidCityPoint = {
  city: City
  lat: number
  lng: number
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function createPinIcon(isHighlighted = false): L.DivIcon {
  const color = isHighlighted ? '#0f172a' : '#2563eb'
  return L.divIcon({
    className: 'globetrotter-map-pin',
    html: `<div style="
      width: 28px;
      height: 28px;
      border-radius: 9999px 9999px 9999px 0;
      background: ${color};
      border: 2.5px solid #ffffff;
      box-shadow: 0 4px 10px rgba(15, 23, 42, 0.35);
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
    "><div style="
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      background: #ffffff;
      transform: rotate(45deg);
    "></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26],
  })
}

export function CityMap({
  cities,
  onAddToTrip,
  onSelectCity,
  heightClassName = 'h-[500px]',
  singleCityZoom = 10,
  className = '',
}: CityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersLayerRef = useRef<L.LayerGroup | null>(null)
  const onAddToTripRef = useRef(onAddToTrip)
  const onSelectCityRef = useRef(onSelectCity)

  onAddToTripRef.current = onAddToTrip
  onSelectCityRef.current = onSelectCity

  const validPoints = useMemo<ValidCityPoint[]>(() => {
    return cities.reduce<ValidCityPoint[]>((acc, city) => {
      if (city.latitude === null || city.longitude === null) return acc
      const lat = parseFloat(city.latitude)
      const lng = parseFloat(city.longitude)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return acc
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return acc
      acc.push({ city, lat, lng })
      return acc
    }, [])
  }, [cities])

  // Initialize Leaflet map instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [20, 0],
      zoom: 2,
      minZoom: 2,
      worldCopyJump: true,
      scrollWheelZoom: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map)

    markersLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markersLayerRef.current = null
    }
  }, [])

  // Update markers & bounds whenever filtered cities change
  useEffect(() => {
    const map = mapRef.current
    const layer = markersLayerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    if (validPoints.length === 0) {
      map.setView([20, 0], 2)
      return
    }

    const bounds: L.LatLngExpression[] = []

    validPoints.forEach(({ city, lat, lng }) => {
      bounds.push([lat, lng])

      const marker = L.marker([lat, lng], {
        icon: createPinIcon(validPoints.length === 1),
        title: `${city.name}, ${city.country}`,
      })

      const popupEl = document.createElement('div')
      popupEl.className = 'min-w-[200px] space-y-2'
      popupEl.innerHTML = `
        <div>
          <div style="font-weight:700;font-size:14px;color:#0f172a;line-height:1.2;">${escapeHtml(city.name)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">${escapeHtml(city.country)} (${escapeHtml(city.countryCode)})</div>
          <div style="font-size:10px;color:#94a3b8;font-family:monospace;margin-top:4px;">${lat.toFixed(4)}, ${lng.toFixed(4)}</div>
        </div>
        ${
          city.description
            ? `<p style="font-size:11px;color:#475569;line-height:1.4;margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(city.description)}</p>`
            : ''
        }
        <div style="display:flex;gap:6px;padding-top:4px;">
          <a href="/discover/${encodeURIComponent(city.id)}" style="
            flex:1;
            text-align:center;
            font-size:11px;
            font-weight:600;
            padding:6px 8px;
            border-radius:8px;
            background:#eff6ff;
            color:#1d4ed8;
            text-decoration:none;
          ">View City</a>
          ${
            onAddToTripRef.current
              ? `<button type="button" data-add-trip="true" style="
                  flex:1;
                  font-size:11px;
                  font-weight:600;
                  padding:6px 8px;
                  border-radius:8px;
                  border:none;
                  cursor:pointer;
                  background:#2563eb;
                  color:#ffffff;
                ">+ Add to Trip</button>`
              : ''
          }
        </div>
      `

      if (onAddToTripRef.current) {
        const btn = popupEl.querySelector('[data-add-trip="true"]')
        if (btn) {
          btn.addEventListener('click', (e) => {
            e.preventDefault()
            e.stopPropagation()
            onAddToTripRef.current?.(city)
          })
        }
      }

      marker.bindPopup(popupEl)
      marker.on('click', () => {
        onSelectCityRef.current?.(city)
      })
      marker.addTo(layer)

      if (validPoints.length === 1) {
        marker.openPopup()
      }
    })

    if (validPoints.length === 1) {
      map.setView([validPoints[0].lat, validPoints[0].lng], singleCityZoom)
    } else {
      map.fitBounds(L.latLngBounds(bounds), { padding: [48, 48], maxZoom: 12 })
    }

    // Ensure proper layout after toggling from hidden/list view
    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 50)
    return () => clearTimeout(timer)
  }, [validPoints, singleCityZoom])

  if (validPoints.length === 0) {
    return (
      <div
        className={`rounded-2xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center p-8 text-center ${heightClassName} ${className}`}
      >
        <MapPin className="h-8 w-8 text-slate-400 mb-2" />
        <p className="text-sm font-semibold text-slate-700">No map coordinates available</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          None of the matching cities include latitude and longitude data yet. Switch to List View to browse them.
        </p>
      </div>
    )
  }

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 ${className}`}>
      <div ref={containerRef} className={`w-full ${heightClassName} z-0`} />
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm pointer-events-none">
        Showing {validPoints.length} {validPoints.length === 1 ? 'city' : 'cities'} on map
      </div>
    </div>
  )
}
