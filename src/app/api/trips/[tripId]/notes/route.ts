import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const NoteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  folder: z.string().optional().default('General'),
  isPinned: z.boolean().optional().default(false),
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

  const notes = await prisma.travelNote.findMany({
    where: { tripId: params.tripId, userId: user.id },
    orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
  });
  return NextResponse.json({ notes });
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

  const body = await req.json();
  const parsed = NoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const note = await prisma.travelNote.create({
    data: {
      tripId: params.tripId,
      userId: user.id,
      ...parsed.data,
    },
  });
  return NextResponse.json({ note }, { status: 201 });
}
