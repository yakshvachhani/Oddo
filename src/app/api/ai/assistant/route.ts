import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const PromptSchema = z.object({
  prompt: z.string().min(3).max(2000),
  destination: z.string().optional(),
  budget: z.number().optional(),
  days: z.number().int().min(1).max(30).optional(),
});

export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = PromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return NextResponse.json(
      {
        error:
          'AI Assistant is not configured. Set GEMINI_API_KEY in .env.local to enable real AI travel planning.',
      },
      { status: 503 }
    );
  }

  const systemContext = `You are a luxury travel concierge. Destination: ${
    parsed.data.destination ?? 'Any'
  }, Budget: ${parsed.data.budget ?? 'Flexible'}, Days: ${
    parsed.data.days ?? 'Flexible'
  }. Do not invent fake live hotel prices or flight availability.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemContext}\n\nUser request: ${parsed.data.prompt}` }],
          },
        ],
      }),
    }
  );

  if (!res.ok) {
    return NextResponse.json(
      { error: 'AI provider returned an error' },
      { status: 502 }
    );
  }

  const data = await res.json();
  const reply =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ??
    'No response generated.';

  return NextResponse.json({ reply });
}
