// ============================================================
// POST /api/trips/[tripId]/bookings/parse — read a pasted confirmation email.
// Returns suggested booking fields for the user to check; saves NOTHING.
// The pasted text is only held in memory for this request: it is not stored
// and not logged (the error handler logs error objects, never request bodies,
// and parse failures are converted to a fixed message below).
// Owners and editors only; rate limited per user.
// ============================================================

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireTripAccess } from '@/lib/auth/tripAccess'
import { withErrorHandler, apiSuccess, ApiError } from '@/lib/auth/helpers'
import { parseBody } from '@/lib/validation/parseBody'
import { enforceRateLimit, BOOKING_PARSE_LIMIT } from '@/lib/rateLimit'
import { parseConfirmationText, MAX_CONFIRMATION_TEXT } from '@/lib/bookings/parseConfirmation'

const schema = z.object({
  text: z.string().trim().min(1, 'Paste the confirmation text first.').max(MAX_CONFIRMATION_TEXT, 'That text is too long. Paste just the confirmation part.'),
})

export const POST = withErrorHandler(
  async (request: NextRequest, { params }: { params: { tripId: string } }) => {
    const { userId } = await requireTripAccess(request, params.tripId, 'edit')
    await enforceRateLimit(userId, BOOKING_PARSE_LIMIT)
    const { text } = await parseBody(request, schema)

    try {
      return apiSuccess({ parsed: parseConfirmationText(text) })
    } catch {
      throw new ApiError(422, 'Could not read that text. Fill the form in by hand.')
    }
  }
)
