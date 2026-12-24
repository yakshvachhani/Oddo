import type { NextRequest } from 'next/server'
import type { z } from 'zod'
import { ApiError } from '@/lib/auth/helpers'

/** Parses the JSON body against a Zod schema, throwing ApiError(400) on failure. */
export async function parseBody<S extends z.ZodTypeAny>(
  request: NextRequest,
  schema: S
): Promise<z.infer<S>> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.')
  }
  const result = schema.safeParse(body)
  if (!result.success) {
    const issue = result.error.errors[0]
    const field = issue?.path.length ? `${issue.path.join('.')}: ` : ''
    throw new ApiError(400, issue ? `${field}${issue.message}` : 'Invalid input')
  }
  return result.data
}
