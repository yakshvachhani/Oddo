'use client'

import React from 'react'

interface BudgetProgressRingProps {
  percent: number | null
  label: string
  sublabel?: string
  size?: number
  strokeWidth?: number
}

export function BudgetProgressRing({
  percent,
  label,
  sublabel,
  size = 112,
  strokeWidth = 9,
}: BudgetProgressRingProps) {
  const clamped = percent === null ? 0 : Math.min(Math.max(percent, 0), 100)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (clamped / 100) * circumference

  // Muted Sage under budget -> Champagne Gold near limit (>=75%) -> Crimson over 100%
  let strokeColor = '#879786'
  if (percent !== null) {
    if (percent > 100) strokeColor = '#B91C1C'
    else if (percent >= 75) strokeColor = '#C6A66B'
  }

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#EAE5DA"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-semibold text-[#14243A]">
            {percent !== null ? `${Math.round(percent)}%` : '—'}
          </span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-xs font-semibold text-[#14243A]">{label}</p>
        {sublabel && <p className="text-[11px] text-[#77808C]">{sublabel}</p>}
      </div>
    </div>
  )
}
