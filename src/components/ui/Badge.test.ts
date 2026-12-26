import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TRIP_STATUS_LABELS } from '@/types'
import { Badge } from './Badge'

describe('Badge', () => {
  it.each(Object.entries(TRIP_STATUS_LABELS))('shows %s as "%s"', (status, label) => {
    const html = renderToStaticMarkup(createElement(Badge, { tripStatus: status as keyof typeof TRIP_STATUS_LABELS }))
    expect(html).toContain(`>${label}</span>`)
  })
})
