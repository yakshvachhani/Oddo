import { ApiClientError } from '@/lib/api/client'

/** The server refused a save because someone else changed the record first (409, X-Error-Code EDIT_CONFLICT). */
export const isEditConflict = (err: unknown): err is ApiClientError =>
  err instanceof ApiClientError && err.code === 'EDIT_CONFLICT'
