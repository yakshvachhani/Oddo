'use client'

// One small column chart (hand-made SVG). One series per chart, so the title
// says what is plotted. Hover, touch or arrow keys show a bar's value; the
// same numbers are in the table underneath.

import * as React from 'react'
import type { GrowthSeries } from '@/lib/admin/types'
import { CARD, count, utcDate } from './kit'

const H = 120
const TOP = 8

/** A round number at or above the highest bar, always with a whole number halfway. */
function niceMax(max: number) {
  if (max <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(max))
  return [1, 2, 4, 6, 8, 10].map((m) => m * power).find((m) => m >= max)!
}

const label = (p: GrowthSeries['points'][number]) => (p.from === p.to ? utcDate(p.from) : `${utcDate(p.from)} – ${utcDate(p.to)}`)

export function GrowthChart({ title, series, days }: { title: string; series: GrowthSeries; days: number }) {
  const [active, setActive] = React.useState<number | null>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(300)

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(120, entry.contentRect.width)))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const { points, total, previousTotal } = series
  const max = niceMax(Math.max(...points.map((p) => p.count)))
  const left = String(count(max)).length * 7 + 8
  const band = (width - left) / points.length
  const bar = Math.min(24, Math.max(2, band - Math.max(2, band * 0.25)))
  const y = (n: number) => TOP + (H - TOP) * (1 - n / max)
  const shown = active !== null && active < points.length ? points[active] : null
  const diff = total - previousTotal

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left - left
    setActive(Math.min(points.length - 1, Math.max(0, Math.floor(x / band))))
  }
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setActive((a) => Math.min(points.length - 1, Math.max(0, (a ?? (step > 0 ? -1 : points.length)) + step)))
  }

  return (
    <section className={`${CARD} min-w-0 p-4`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs text-muted">{diff === 0 ? 'Same as' : `${diff > 0 ? '+' : '−'}${count(Math.abs(diff))} vs`} previous {days} days</p>
      </div>
      <p className="mt-1 text-2xl font-semibold text-navy">{count(total)}</p>

      <div ref={box} className="relative mt-2">
        <svg
          width={width}
          height={H + 20}
          tabIndex={0}
          role="img"
          aria-label={`${title}: ${count(total)} in the last ${days} days. Use the left and right arrow keys to read each bar.`}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          className="block touch-pan-y rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean"
        >
          {[max, max / 2, 0].map((tick) => (
            <g key={tick}>
              <line x1={left} x2={width} y1={y(tick)} y2={y(tick)} stroke="#EAE5DA" />
              <text x={left - 6} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="#5B6470" className="tabular-nums">{count(tick)}</text>
            </g>
          ))}
          {points.map((p, i) => {
            const h = H - y(p.count)
            const x = left + i * band + (band - bar) / 2
            const r = Math.min(4, bar / 2, h)
            return h > 0 ? (
              // Rounded at the top, square on the baseline
              <path
                key={p.from}
                d={`M${x},${H} v${-(h - r)} q0,${-r} ${r},${-r} h${bar - 2 * r} q${r},0 ${r},${r} v${h - r} z`}
                fill={i === active ? '#765A26' : '#263F5B'}
              />
            ) : null
          })}
          <text x={left} y={H + 16} fontSize="12" fill="#5B6470">{utcDate(points[0].from).replace(/,? \d{4}$/, '')}</text>
          <text x={width} y={H + 16} fontSize="12" textAnchor="end" fill="#5B6470">Today</text>
        </svg>
        {shown && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-lg bg-navy px-3 py-1.5 text-xs text-ivory shadow-lg"
            style={{
              left: Math.min(width, Math.max(0, left + (active + 0.5) * band)),
              transform: `translateX(-${Math.round((active / Math.max(1, points.length - 1)) * 100)}%)`,
            }}
          >
            <strong className="text-sm text-white">{count(shown.count)}</strong> · {label(shown)}
          </div>
        )}
      </div>

      <details className="mt-2 text-xs">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-muted hover:text-navy lg:min-h-0">Show as table</summary>
        <div className="max-h-48 overflow-y-auto">
          <table className="w-full">
            <thead><tr className="text-left text-muted"><th className="py-1 font-medium">{days === 90 ? 'Week' : 'Day'} (UTC)</th><th className="py-1 text-right font-medium">Count</th></tr></thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.from} className="border-t border-sand"><td className="py-1">{label(p)}</td><td className="py-1 text-right tabular-nums">{count(p.count)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
