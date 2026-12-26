// The "Paid" button must not keep showing a change the server refused.
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BudgetItem, BudgetSummary } from '@/types'
import { useBudget } from './useBudget'

const store: { data: BudgetSummary | undefined } = { data: undefined }

// Stand-in for SWR: a local cache whose reload does nothing, as when the connection is down
vi.mock('swr', () => ({
  default: () => ({
    data: store.data,
    isLoading: false,
    mutate: async (next?: BudgetSummary | ((prev: BudgetSummary | undefined) => BudgetSummary | undefined)) => {
      if (next !== undefined) store.data = typeof next === 'function' ? next(store.data) : next
      return store.data
    },
  }),
}))

const item = (id: string, isPaid: boolean): BudgetItem => ({
  id, tripId: 't', itineraryItemId: null, category: 'FOOD', label: id, amount: '10', currency: 'USD',
  isPaid, paidAt: null, createdAt: '2027-01-01T00:00:00.000Z',
})
const summary = () => ({ items: [item('a', false), item('b', true)], totalPaid: '10.00' }) as unknown as BudgetSummary

afterEach(() => vi.unstubAllGlobals())

describe('togglePaidStatus', () => {
  const failures = {
    'the server says no': async () => new Response(JSON.stringify({ data: null, error: 'View only.' }), { status: 403 }),
    'the connection is down': async () => { throw new TypeError('Failed to fetch') },
  }
  it.each(Object.entries(failures))('undoes the change and reports it when %s', async (_name, fetchImpl) => {
    store.data = summary()
    vi.stubGlobal('fetch', vi.fn(fetchImpl))
    await expect(useBudget('t').togglePaidStatus(store.data.items[0])).rejects.toThrow()
    expect(store.data!.items.map((i) => i.isPaid)).toEqual([false, true])
    expect(store.data!.totalPaid).toBe('10.00')
  })

  it('keeps the change when the save works', async () => {
    store.data = summary()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: {}, error: null }), { status: 200 })))
    await useBudget('t').togglePaidStatus(store.data.items[0])
    expect(store.data!.items[0].isPaid).toBe(true)
    expect(store.data!.totalPaid).toBe('20.00')
  })
})
