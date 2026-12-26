import type { NextRequest } from 'next/server'
import type { z } from 'zod'
import { ApiError } from '@/lib/auth/helpers'

const MAX_JSON_BYTES = 512 * 1024
const MAX_COLLECTION_LENGTH = 500
const MAX_TOTAL_NODES = 10_000
const MAX_DEPTH = 16

/**
 * Rejects oversized or deeply nested JSON collections before passing input to
 * Zod so constrained collections cannot exhaust memory (GHSA-mrhx-c7xc-m3w5).
 */
export function assertPayloadBounds(root: unknown): void {
  const stack: Array<{ value: unknown; depth: number }> = [{ value: root, depth: 0 }]
  let nodes = 0

  while (stack.length > 0) {
    const { value, depth } = stack.pop()!
    if (++nodes > MAX_TOTAL_NODES || depth > MAX_DEPTH) {
      throw new ApiError(400, 'Request payload exceeds size limits.')
    }
    if (Array.isArray(value)) {
      if (value.length > MAX_COLLECTION_LENGTH) {
        throw new ApiError(400, 'Request payload exceeds size limits.')
      }
      for (let i = 0; i < value.length; i++) {
        stack.push({ value: value[i], depth: depth + 1 })
      }
    } else if (value !== null && typeof value === 'object') {
      const entries = Object.entries(value)
      if (entries.length > MAX_COLLECTION_LENGTH) {
        throw new ApiError(400, 'Request payload exceeds size limits.')
      }
      for (const [, child] of entries) {
        stack.push({ value: child, depth: depth + 1 })
      }
    }
  }
}

/** Parses the JSON body against a Zod schema, throwing ApiError(400/413) on failure. */
export async function parseBody<S extends z.ZodTypeAny>(
  request: NextRequest,
  schema: S
): Promise<z.infer<S>> {
  const rawLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(rawLength) && rawLength > MAX_JSON_BYTES) {
    throw new ApiError(413, 'Request body is too large.')
  }

  let rawText: string
  try {
    rawText = await request.text()
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.')
  }

  if (rawText.length > MAX_JSON_BYTES || Buffer.byteLength(rawText, 'utf8') > MAX_JSON_BYTES) {
    throw new ApiError(413, 'Request body is too large.')
  }

  let body: unknown
  try {
    body = JSON.parse(rawText)
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.')
  }

  assertPayloadBounds(body)

  const result = schema.safeParse(body)
  if (!result.success) {
    const issue = result.error.errors[0]
    const field = issue?.path.length ? `${issue.path.join('.')}: ` : ''
    throw new ApiError(400, issue ? `${field}${issue.message}` : 'Invalid input')
  }
  return result.data
}
