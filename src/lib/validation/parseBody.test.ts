import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'
import { z } from 'zod'
import { parseBody, assertPayloadBounds } from './parseBody'
import {
  createPackingSchema,
  groupExpenseSchema,
  aiPlanSchema,
  noteSchema,
  updateNoteSchema,
  journalEntrySchema,
} from './tripModules.schema'
import { createTripSchema, updateTripSchema } from './trip.schema'
import { applyPlanSchema, createItineraryItemSchema } from './itinerary.schema'
import { updateBudgetItemSchema } from './budget.schema'

const jsonReq = (body: unknown, headers?: Record<string, string>) =>
  new NextRequest('http://localhost/api/test', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...headers },
  })

describe('Zod payload bounds (GHSA-mrhx-c7xc-m3w5 mitigation)', () => {
  it('rejects oversized arrays before Zod parses every item', async () => {
    const req = jsonReq({ items: Array.from({ length: 600 }, () => 'x') })

    await expect(
      parseBody(req, z.object({ items: z.array(z.string()).max(100) }))
    ).rejects.toThrow('Request payload exceeds size limits.')
  })

  it('rejects oversized objects / records, deep nesting, and >10k total nodes', () => {
    const bigRecord: Record<string, number> = {}
    for (let i = 0; i < 600; i++) bigRecord[`k${i}`] = i
    expect(() => assertPayloadBounds({ customValues: bigRecord })).toThrow(
      'Request payload exceeds size limits.'
    )

    let deep: Record<string, unknown> = { a: 1 }
    for (let i = 0; i < 20; i++) deep = { nested: deep }
    expect(() => assertPayloadBounds(deep)).toThrow('Request payload exceeds size limits.')

    // 25 arrays of 450 strings = 11,276 nodes (> 10,000), each array <= 500
    const manyNodes = Array.from({ length: 25 }, () => Array.from({ length: 450 }, () => 'x'))
    expect(() => assertPayloadBounds(manyNodes)).toThrow('Request payload exceeds size limits.')
  })

  it('rejects oversized JSON bodies by content-length and by actual byte length', async () => {
    const reqWithHeader = jsonReq({ ok: true }, { 'content-length': String(600 * 1024) })
    await expect(parseBody(reqWithHeader, z.object({ ok: z.boolean() }))).rejects.toMatchObject({
      statusCode: 413,
    })

    const hugePayload = { content: 'a'.repeat(520 * 1024) }
    const reqWithoutLength = jsonReq(hugePayload)
    await expect(parseBody(reqWithoutLength, z.object({ content: z.string() }))).rejects.toMatchObject({
      statusCode: 413,
    })
  })

  it('rejects malformed JSON with 400', async () => {
    const req = jsonReq('{not valid json')
    await expect(parseBody(req, z.object({}))).rejects.toMatchObject({
      statusCode: 400,
      message: 'Request body must be valid JSON.',
    })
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

  it('rejects oversized string fields on trip, budget, and itinerary schemas', () => {
    expect(
      updateTripSchema.safeParse({ coverImageUrl: `https://example.com/${'a'.repeat(2040)}` }).success
    ).toBe(false)
    expect(
      createTripSchema.safeParse({
        title: 'Trip',
        startDate: '2026-06-01' + 'x'.repeat(20),
        endDate: '2026-06-05',
      }).success
    ).toBe(false)
    expect(updateBudgetItemSchema.safeParse({ paidAt: '2026-06-01T00:00:00Z' + 'x'.repeat(60) }).success).toBe(false)
    expect(
      createItineraryItemSchema.safeParse({
        title: 'Museum',
        activityId: '00000000-0000-4000-8000-000000000000' + 'x'.repeat(10),
      }).success
    ).toBe(false)
  })

  it('accepts normal trips including full 31-day applyPlan payloads', async () => {
    const trip = await parseBody(
      jsonReq({
        title: 'Grand European Tour',
        description: 'Three weeks across Italy and France.',
        startDate: '2026-06-01',
        endDate: '2026-07-01',
        totalBudget: 8500,
        currency: 'EUR',
      }),
      createTripSchema
    )
    expect(trip.title).toBe('Grand European Tour')

    const updated = await parseBody(
      jsonReq({
        coverImageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34',
        ifUpdatedAt: '2026-06-01T12:00:00.000Z',
      }),
      updateTripSchema
    )
    expect(updated.coverImageUrl).toContain('unsplash.com')

    const planDays = Array.from({ length: 31 }, (_, d) => ({
      dayNumber: d + 1,
      items: Array.from({ length: 12 }, (_, i) => ({
        title: `Activity ${i + 1}`,
        category: 'SIGHTSEEING' as const,
        startTime: '09:00',
        endTime: '10:30',
        durationMinutes: 90,
        estimatedCost: 25,
        currency: 'EUR',
        sortOrder: i,
      })),
    }))
    const plan = await parseBody(jsonReq({ mode: 'APPEND', days: planDays }), applyPlanSchema)
    expect(plan.days).toHaveLength(31)
  })

  it('accepts long notes and journal entries up to 10,000 characters', async () => {
    const longContent = 'Paragraph of travel notes. '.repeat(400).slice(0, 10_000)

    const note = await parseBody(
      jsonReq({ title: 'Detailed Packing & Transit Notes', content: longContent }),
      noteSchema
    )
    expect(note.content).toHaveLength(10_000)

    const patched = await parseBody(jsonReq({ content: longContent }), updateNoteSchema)
    expect(patched.content).toHaveLength(10_000)

    const journal = await parseBody(
      jsonReq({ dayNumber: 1, title: 'Day 1 Journal', content: longContent }),
      journalEntrySchema
    )
    expect(journal.content).toHaveLength(10_000)

    await expect(
      parseBody(jsonReq({ title: 'Too long', content: `${longContent}x` }), noteSchema)
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('accepts large packing lists up to 250 items and rejects lists above 250', async () => {
    const makeItems = (n: number) =>
      Array.from({ length: n }, (_, i) => ({
        name: `Packing item ${i + 1}`,
        category: 'CLOTHING' as const,
        quantity: 2,
      }))

    const largeList = await parseBody(jsonReq({ items: makeItems(250) }), createPackingSchema)
    expect('items' in largeList && largeList.items).toHaveLength(250)

    await expect(parseBody(jsonReq({ items: makeItems(251) }), createPackingSchema)).rejects.toMatchObject({
      statusCode: 400,
    })
  })
})
