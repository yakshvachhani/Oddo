import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const PackingSchema = z.object({
  name: z.string().min(1).max(150),
  category: z.string().optional().default('OTHER'),
  quantity: z.number().int().min(1).optional().default(1),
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

  const items = await prisma.packingItem.findMany({
    where: { tripId: params.tripId, trip: { userId: user.id } },
  });
  return NextResponse.json({ items });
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
  const parsed = PackingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const item = await prisma.packingItem.create({
    data: {
      tripId: params.tripId,
      ...parsed.data,
    },
  });
  return NextResponse.json({ item }, { status: 201 });
}
