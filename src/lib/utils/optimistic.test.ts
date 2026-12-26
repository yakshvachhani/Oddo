import { describe, expect, it } from 'vitest'
import type { KeyedMutator } from 'swr'
import { optimisticToggle } from './optimistic'

type List = Array<{ id: string; on: boolean }>
const set = (id: string, on: boolean) => (list: List) => list.map((i) => (i.id === id ? { ...i, on } : i))

function cache() {
  const state = { data: [{ id: 'a', on: false }, { id: 'b', on: false }] as List }
  const mutate = (async (update?: (d: List) => List) => {
    if (update) state.data = update(state.data)
  }) as unknown as KeyedMutator<List>
  return { state, mutate }
}

describe('optimisticToggle', () => {
  it('shows the change before the save finishes', async () => {
    const { state, mutate } = cache()
    await optimisticToggle(mutate, set('a', true), set('a', false), async () => expect(state.data[0].on).toBe(true))
    expect(state.data[0].on).toBe(true)
  })

  it('undoes only the failed change, not another one made meanwhile', async () => {
    const { state, mutate } = cache()
    await expect(
      optimisticToggle(mutate, set('a', true), set('a', false), async () => {
        await optimisticToggle(mutate, set('b', true), set('b', false), async () => {})
        throw new Error('nope')
      })
    ).rejects.toThrow('nope')
    expect(state.data.map((i) => i.on)).toEqual([false, true])
  })

  it('still reports the failure when reloading fails too', async () => {
    const { state } = cache()
    const offline = (async (update?: (d: List) => List) => {
      if (!update) throw new Error('offline')
      state.data = update(state.data)
    }) as unknown as KeyedMutator<List>
    await expect(optimisticToggle(offline, set('a', true), set('a', false), async () => { throw new Error('save failed') })).rejects.toThrow('save failed')
    expect(state.data[0].on).toBe(false)
  })
})
