import { join } from 'node:path'

/** Import a source file by a path worked out at run time, e.g. load('src/app/api/trips/route.ts'). */
export const load = <T = Record<string, unknown>>(path: string): Promise<T> => {
  const file = join(process.cwd(), path).replace(/\\/g, '/')
  return import(/* @vite-ignore */ file) as Promise<T>
}
