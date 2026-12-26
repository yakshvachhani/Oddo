import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { ApiError } from '@/lib/auth/helpers'
import { ADMIN_PAGE_SIZE, type AdminPageOf } from '@/lib/admin/types'

/** Validate the query string; an empty value counts as not given. */
export function parseQuery<S extends z.ZodTypeAny>(request: NextRequest, schema: S): z.infer<S> {
  const given = [...new URL(request.url).searchParams].filter(([, value]) => value !== '')
  const result = schema.safeParse(Object.fromEntries(given))
  if (!result.success) {
    const issue = result.error.errors[0]
    throw new ApiError(400, `${issue?.path.join('.') || 'query'}: ${issue?.message ?? 'invalid'}`)
  }
  return result.data
}

export const pageArgs = (page: number) => ({ skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE })

export function pageOf<T>(items: T[], total: number, page: number): AdminPageOf<T> {
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) }
}

export const like = (q: string) => ({ contains: q, mode: 'insensitive' as const })

export const hiddenFilter = (visibility: 'all' | 'visible' | 'hidden') =>
  visibility === 'all' ? {} : { hiddenAt: visibility === 'hidden' ? { not: null } : null }

/** PATCH bodies are { hidden } or the full set of fields. Unlike z.union, errors name the bad field. */
export const hiddenOrFields = <H extends z.ZodTypeAny, F extends z.ZodTypeAny>(hidden: H, fields: F) =>
  z.unknown().transform((body, ctx): z.output<H> | z.output<F> => {
    const isHide = typeof body === 'object' && body !== null && 'hidden' in body
    const result = (isHide ? hidden : fields).safeParse(body)
    if (result.success) return result.data
    result.error.issues.forEach((issue) => ctx.addIssue(issue))
    return z.NEVER
  })
