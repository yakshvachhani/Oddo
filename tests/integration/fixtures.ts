import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { fakeBucket } from './session'

/** Wipe every application table (keeps Prisma's own bookkeeping). */
export async function resetDatabase() {
  fakeBucket.clear()
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename NOT LIKE '_prisma%'`
  if (tables.length === 0) return
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ')
  await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`)
}

export type TripFixture = Awaited<ReturnType<typeof seedTrip>>

/** A user and a trip with one record of every kind a nested route can address. */
export async function seedTrip(tag: string) {
  const email = `${tag}@example.test`
  const user = await prisma.user.create({ data: { email, fullName: `User ${tag}` } })
  const friendEmail = `${tag}-friend@example.test`

  const trip = await prisma.trip.create({
    data: {
      userId: user.id,
      title: `Trip ${tag}`,
      startDate: new Date('2027-06-01'),
      endDate: new Date('2027-06-02'),
      totalBudget: 1000,
      itineraryDays: {
        create: [
          { dayNumber: 1, date: new Date('2027-06-01'), notes: `secret day note ${tag}` },
          { dayNumber: 2, date: new Date('2027-06-02') },
        ],
      },
    },
    include: { itineraryDays: { orderBy: { dayNumber: 'asc' } } },
  })
  const [day1, day2] = trip.itineraryDays

  const item = await prisma.itineraryItem.create({
    data: { dayId: day1.id, title: `Item ${tag}`, estimatedCost: 25, notes: `secret item note ${tag}` },
  })
  const itemBudget = await prisma.budgetItem.create({
    data: { tripId: trip.id, itineraryItemId: item.id, category: 'ACTIVITY', label: item.title, amount: 25 },
  })
  const booking = await prisma.booking.create({
    data: {
      tripId: trip.id, type: 'HOTEL', title: `Booking ${tag}`, startDateTime: '2027-06-01T15:00',
      confirmationNumber: `CONF-${tag}`,
    },
  })
  const document = await prisma.travelDocument.create({
    data: { tripId: trip.id, userId: user.id, title: `Doc ${tag}`, fileUrl: 'https://example.com/doc.pdf' },
  })
  const note = await prisma.travelNote.create({
    data: { tripId: trip.id, userId: user.id, title: `Note ${tag}`, content: 'hello' },
  })
  const packing = await prisma.packingItem.create({ data: { tripId: trip.id, name: `Socks ${tag}` } })
  const journal = await prisma.journalEntry.create({
    data: { tripId: trip.id, userId: user.id, dayNumber: 1, title: `Journal ${tag}`, content: 'x' },
  })
  const member = await prisma.tripMember.create({
    data: { tripId: trip.id, email: friendEmail, name: 'Friend', role: 'EDITOR' },
  })
  const expense = await prisma.budgetItem.create({
    data: {
      tripId: trip.id,
      category: 'FOOD',
      label: `Dinner ${tag}`,
      amount: 60,
      paidByEmail: email,
      splits: {
        create: [
          { memberEmail: email, amount: 30, isSettled: true },
          { memberEmail: friendEmail, amount: 30, isSettled: false },
        ],
      },
    },
    include: { splits: true },
  })
  const friendSplit = expense.splits.find((s) => s.memberEmail === friendEmail)!
  const photoPath = `${user.id}/${trip.id}/fixture-${tag}.jpg`
  fakeBucket.set(photoPath, { contentType: 'image/jpeg', bytes: 3 })
  const photo = await prisma.placePhoto.create({
    data: { userId: user.id, tripId: trip.id, placeName: `Place ${tag}`, storagePath: photoPath },
  })

  return {
    session: { id: user.id, email },
    userId: user.id,
    tripId: trip.id,
    day1Id: day1.id,
    day2Id: day2.id,
    itemId: item.id,
    itemBudgetId: itemBudget.id,
    bookingId: booking.id,
    documentId: document.id,
    noteId: note.id,
    packingId: packing.id,
    journalId: journal.id,
    memberId: member.id,
    expenseId: expense.id,
    splitId: friendSplit.id,
    photoId: photo.id,
    photoPath,
    friendEmail,
  }
}

export type Persona = 'owner' | 'editor' | 'viewer' | 'pending' | 'removed' | 'outsider'
export type TestSessionData = { id: string; email: string; emailVerified?: boolean }

/**
 * One logged-in account per role on the trip:
 *   owner    the trip owner
 *   editor   accepted EDITOR          viewer   accepted VIEWER
 *   pending  invited (EDITOR) but never accepted: also the legacy list-only member
 *   removed  was an accepted EDITOR, then removed
 *   outsider has an account, no relation to the trip
 */
export async function seedPersonas(t: TripFixture): Promise<Record<Persona, TestSessionData>> {
  const mk = async (name: string, email = `${name}-${t.tripId.slice(0, 6)}@example.test`) => {
    const u = await prisma.user.create({ data: { email, fullName: name } })
    return { id: u.id, email }
  }
  const editor = await mk('editor')
  const viewer = await mk('viewer')
  const removed = await mk('removed')
  const outsider = await mk('outsider')
  // The fixture's legacy list-only member (EDITOR, PENDING): give them an account with that email
  const pending = await mk('pending', t.friendEmail)

  const member = (s: { id: string; email: string }, role: string, status: string, extra = {}) =>
    prisma.tripMember.create({
      data: { tripId: t.tripId, email: s.email, name: s.email.split('@')[0], role, status, userId: s.id, ...extra },
    })
  await member(editor, 'EDITOR', 'ACCEPTED', { acceptedAt: new Date() })
  await member(viewer, 'VIEWER', 'ACCEPTED', { acceptedAt: new Date() })
  await member(removed, 'EDITOR', 'REMOVED', { removedAt: new Date() })

  return { owner: t.session, editor, viewer, pending, removed, outsider }
}

// ─── Calling route handlers ──────────────────────────────────

/** POST multipart/form-data (photo upload). */
export async function callForm(
  handler: Handler,
  fields: Record<string, string | Blob>,
  filename = 'photo.jpg'
) {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) {
    if (value instanceof Blob) form.append(key, value, filename)
    else form.append(key, value)
  }
  const req = new NextRequest('http://localhost/api/photos/upload', { method: 'POST', body: form })
  const res = await handler(req, { params: Promise.resolve({}) })
  return { status: res.status, json: await res.json() }
}

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>

export async function call(
  handler: Handler,
  opts: { method: string; path?: string; params?: Record<string, string>; body?: unknown }
) {
  const req = new NextRequest(`http://localhost${opts.path ?? '/api/test'}`, {
    method: opts.method,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    headers: { 'Content-Type': 'application/json' },
  })
  const res = await handler(req, { params: Promise.resolve(opts.params ?? {}) })
  const json = res.status === 204 ? null : await res.json()
  return { status: res.status, json, headers: res.headers }
}
