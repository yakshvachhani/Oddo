import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const BookingSchema = z.object({
  type: z.enum(['HOTEL', 'FLIGHT', 'CAR_RENTAL', 'TRAIN', 'OTHER']),
  title: z.string().min(1).max(200),
  provider: z.string().optional(),
  confirmationNumber: z.string().optional(),
  startDateTime: z.string().min(1),
  endDateTime: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: { tripId: string } }
) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const bookings = await prisma.booking.findMany({
    where: { tripId: params.tripId, trip: { userId: user.id } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ bookings });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { tripId: string } }
) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const trip = await prisma.trip.findFirst({
    where: { id: params.tripId, userId: user.id },
  });
  if (!trip) return NextResponse.json({ error: 'Trip not found' }, { status: 404 });

  const body = await req.json();
  const parsed = BookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const booking = await prisma.booking.create({
    data: {
      tripId: params.tripId,
      ...parsed.data,
    },
  });
  return NextResponse.json({ booking }, { status: 201 });
}
