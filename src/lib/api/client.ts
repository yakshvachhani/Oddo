// ============================================================
// Core API Client
// Owner: Yaksh (Technical Lead + Backend Architect)
// ============================================================
// Standardized client-side fetch wrapper matching the Master Specification.
// Automatically serializes JSON, parses the standard { data, error } envelope,
// and throws structured errors.
// ============================================================

import type { ApiResponse } from '@/types'

export class ApiClientError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public originalError?: unknown,
    /** Seconds from the Retry-After header (429 responses) */
    public retryAfterSeconds?: number,
    /** Machine-readable X-Error-Code header, e.g. CONFIRM_REMOVE_DAYS */
    public code?: string
  ) {
    super(message)
    this.name = 'ApiClientError'
  }
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>
}

/** An admin suspended this account: drop saved offline copies and show the notice. */
export async function leaveSuspendedAccount() {
  if (typeof window === 'undefined' || window.location.pathname === '/suspended') return
  const { clearAllOffline } = await import('@/lib/offline/offlineStore')
  await clearAllOffline()
  window.location.replace('/suspended')
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, headers, ...customConfig } = options

  let url = endpoint
  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value))
      }
    })
    const queryString = searchParams.toString()
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString
    }
  }

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }

  const config: RequestInit = {
    method: options.method || 'GET',
    headers: {
      ...defaultHeaders,
      ...headers,
    },
    ...customConfig,
  }

  try {
    const response = await fetch(url, config)

    // Handle 204 No Content
    if (response.status === 204) {
      return null as T
    }

    const json: ApiResponse<T> = await response.json()

    if (!response.ok || json.error) {
      if (response.headers.get('X-Error-Code') === 'ACCOUNT_SUSPENDED') void leaveSuspendedAccount()
      throw new ApiClientError(
        json.error || `HTTP Error ${response.status}: ${response.statusText}`,
        response.status,
        undefined,
        Number(response.headers.get('Retry-After')) || undefined,
        response.headers.get('X-Error-Code') || undefined
      )
    }

    return json.data as T
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error
    }
    throw new ApiClientError(
      error instanceof Error ? error.message : 'Network request failed',
      undefined,
      error
    )
  }
}
