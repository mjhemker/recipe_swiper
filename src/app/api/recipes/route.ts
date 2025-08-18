import { NextRequest, NextResponse } from 'next/server';
import { edamamProvider } from '@/lib/providers/edamam';
import { parseCsvParam } from '@/lib/providers/base';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  try {
    const diets = parseCsvParam(searchParams.getAll('diet')) || parseCsvParam(searchParams.get('diet') || undefined);
    const allergens = parseCsvParam(searchParams.getAll('allergen')) || parseCsvParam(searchParams.get('allergens') || undefined);
    const cuisines = parseCsvParam(searchParams.getAll('cuisine')) || parseCsvParam(searchParams.get('cuisines') || undefined);
    const mealTypes = parseCsvParam(searchParams.getAll('mealType')) || parseCsvParam(searchParams.get('mealTypes') || undefined);
    const maxTime = searchParams.get('maxTime') ? Number(searchParams.get('maxTime')) : undefined;
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : 20;
    const cursor = searchParams.get('cursor') || undefined;
    const q = searchParams.get('q') || undefined;

    const { recipes, cursor: nextCursor } = await edamamProvider.search({
      q,
      diets,
      allergens,
      cuisines,
      mealTypes,
      maxTime,
      limit,
      cursor,
    });

    return NextResponse.json(
      { recipes, cursor: nextCursor },
      {
        status: 200,
        headers: {
          'Cache-Control': 'private, max-age=60',
        },
      },
    );
  } catch (err: unknown) {
    console.error('API /recipes error', err);
    const message = err instanceof Error ? err.message : 'Internal error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
