import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'
import { z } from 'zod'
import { parseBody, assertPayloadBounds } from './parseBody'
import { groupExpenseSchema, aiPlanSchema } from './tripModules.schema'

describe('Zod payload bounds (GHSA-mrhx-c7xc-m3w5 mitigation)', () => {
  it('rejects oversized arrays before Zod parses every item', async () => {
    const req = new NextRequest('http://localhost/api/test', {
      method: 'POST',
      body: JSON.stringify({ items: Array.from({ length: 600 }, () => 'x') }),
      headers: { 'content-type': 'application/json' },
    })

    await expect(
      parseBody(req, z.object({ items: z.array(z.string()).max(100) }))
    ).rejects.toThrow('Request payload exceeds size limits.')
  })

  it('rejects oversized objects / records and deep nesting', () => {
    const bigRecord: Record<string, number> = {}
    for (let i = 0; i < 600; i++) bigRecord[`k${i}`] = i
    expect(() => assertPayloadBounds({ customValues: bigRecord })).toThrow(
      'Request payload exceeds size limits.'
    )

    let deep: Record<string, unknown> = { a: 1 }
    for (let i = 0; i < 20; i++) deep = { nested: deep }
    expect(() => assertPayloadBounds(deep)).toThrow('Request payload exceeds size limits.')
  })

  it('enforces size limits on groupExpenseSchema and aiPlanSchema', () => {
    const manyEmails = Array.from({ length: 51 }, (_, i) => `u${i}@example.com`)
    expect(
      groupExpenseSchema.safeParse({
        label: 'Dinner',
        category: 'FOOD',
        amount: 100,
        paidByEmail: 'u0@example.com',
        participantEmails: manyEmails,
      }).success
    ).toBe(false)

    const tooManyCustom: Record<string, number> = {}
    for (let i = 0; i < 51; i++) tooManyCustom[`u${i}@example.com`] = 1
    expect(
      groupExpenseSchema.safeParse({
        label: 'Dinner',
        category: 'FOOD',
        amount: 100,
        paidByEmail: 'u0@example.com',
        participantEmails: ['u0@example.com'],
        customValues: tooManyCustom,
      }).success
    ).toBe(false)

    expect(
      aiPlanSchema.safeParse({
        title: 'Long trip',
        summary: 'Too many days',
        days: Array.from({ length: 32 }, (_, i) => ({
          dayNumber: i + 1,
          cityLabel: 'Paris',
          theme: 'Explore',
          activities: [],
        })),
      }).success
    ).toBe(false)
  })
})
