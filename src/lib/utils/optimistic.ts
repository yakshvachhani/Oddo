// A one-click change shown at once, and taken back if the server doesn't save it.

import type { KeyedMutator } from 'swr'

/** `undo` must reverse only this change, so that other quick clicks survive it. Rethrows the failure. */
export async function optimisticToggle<T>(
  mutate: KeyedMutator<T>,
  apply: (data: NonNullable<T>) => NonNullable<T>,
  undo: (data: NonNullable<T>) => NonNullable<T>,
  save: () => Promise<unknown>
): Promise<void> {
  const change = (fn: (data: NonNullable<T>) => NonNullable<T>) =>
    mutate((data) => (data ? fn(data) : data), { revalidate: false })
  await change(apply)
  try {
    await save()
  } catch (err) {
    await change(undo)
    throw err
  } finally {
    // A failed reload must not hide the result of the save
    mutate().catch(() => {})
  }
}
