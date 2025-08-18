'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import RecipeCard from './RecipeCard';
import type { Recipe } from '@/lib/models';
import { usePreferences } from '@/store/preferences';
import { useFavorites } from '@/store/favorites';
import { track } from '@/lib/analytics';

const PAGE_SIZE = 25;

function buildQueryString(p: ReturnType<typeof usePreferences.getState>) {
  const params = new URLSearchParams();
  if (p.dietRestrictions.length) params.set('diet', p.dietRestrictions.join(','));
  if (p.allergens.length) params.set('allergens', p.allergens.join(','));
  if (p.cuisines.length) params.set('cuisine', p.cuisines.join(','));
  if (p.mealTypes.length) params.set('mealType', p.mealTypes.join(','));
  if (p.maxTime) params.set('maxTime', String(p.maxTime));
  params.set('limit', String(PAGE_SIZE));
  return params.toString();
}

export default function SwipeDeck() {
  const prefs = usePreferences();
  const { add: addFavorite } = useFavorites();
  const reduceMotion = useReducedMotion();

  const qs = useMemo(() => buildQueryString(prefs), [
    prefs.dietRestrictions.join(','),
    prefs.allergens.join(','),
    prefs.cuisines.join(','),
    prefs.mealTypes.join(','),
    prefs.maxTime,
  ]);

  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['recipes', qs],
    queryFn: async ({ pageParam }: { pageParam?: string }) => {
      const url = `/api/recipes?${qs}${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ''}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch recipes');
      return res.json() as Promise<{ recipes: Recipe[]; cursor?: string }>; 
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
  });

  const recipes: Recipe[] = useMemo(() => (data?.pages ?? []).flatMap((p) => p.recipes), [data]);
  const [index, setIndex] = useState(0);

  // Prefetch when near end
  useEffect(() => {
    const remaining = recipes.length - index;
    if (remaining < 10 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [recipes.length, index, hasNextPage, isFetchingNextPage, fetchNextPage]);

  useEffect(() => {
    // Reset deck when filters change
    setIndex(0);
  }, [qs]);

  // Keyboard controls
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') handleSkip();
      else if (e.key === 'ArrowRight') handleLike();
      else if (e.key === 'ArrowUp') handleOpenDetail();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const current = recipes[index];

  const advance = useCallback(() => setIndex((i) => i + 1), []);

  const handleLike = useCallback(() => {
    if (!current) return;
    addFavorite(current);
    track('recipe_like', { id: current.id, title: current.title });
    advance();
  }, [current, addFavorite, advance]);

  const handleSkip = useCallback(() => {
    if (!current) return;
    track('recipe_skip', { id: current.id, title: current.title });
    advance();
  }, [current, advance]);

  const [detailOpen, setDetailOpen] = useState(false);
  const handleOpenDetail = useCallback(() => {
    if (!current) return;
    setDetailOpen(true);
    track('recipe_detail_open', { id: current.id, title: current.title });
  }, [current]);

  const handleCloseDetail = useCallback(() => setDetailOpen(false), []);

  if (isLoading) {
    return (
      <div className="mt-6">
        <div className="h-[70vh] rounded-2xl bg-neutral-200 animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mt-6 text-center">
        <p className="mb-3">We couldn\'t load recipes. Please try again.</p>
        <button onClick={() => refetch()} className="px-4 py-2 rounded bg-black text-white">Retry</button>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="mt-6 text-center">
        <p className="mb-2">No more recipes match your filters.</p>
        <p className="text-sm text-neutral-500">Try loosening time or removing a restriction.</p>
      </div>
    );
  }

  return (
    <div>
      <motion.div
        drag={reduceMotion ? false : 'x'}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.5}
        onDragEnd={(e, info) => {
          const vx = info.velocity.x;
          const dx = info.offset.x;
          const vy = info.velocity.y;
          const dy = info.offset.y;
          if (dx > 120 || vx > 600) handleLike();
          else if (dx < -120 || vx < -600) handleSkip();
          else if (dy < -120 || vy < -600) handleOpenDetail();
        }}
        className="touch-pan-y"
      >
        <RecipeCard recipe={current} onOpenDetail={handleOpenDetail} onLike={handleLike} onSkip={handleSkip} />
      </motion.div>

      {detailOpen && (
        <div role="dialog" aria-modal className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center">
          <div className="bg-white dark:bg-neutral-900 w-full sm:max-w-screen-md max-h-[85vh] rounded-t-2xl sm:rounded-2xl overflow-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">{current.title}</h3>
              <button aria-label="Close details" onClick={handleCloseDetail} className="p-2">✕</button>
            </div>
            <div className="space-y-4">
              <section>
                <h4 className="font-medium mb-1">Ingredients</h4>
                <ul className="list-disc pl-5 text-sm">
                  {current.ingredients?.map((ing, i) => (
                    <li key={i}>{ing.text}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h4 className="font-medium mb-1">Instructions</h4>
                {current.steps && current.steps.length ? (
                  <ol className="list-decimal pl-5 text-sm space-y-1">
                    {current.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-neutral-600">Steps not available. See the source link below.</p>
                )}
              </section>
              <section className="text-sm text-neutral-600">
                {current.sourceUrl && (
                  <a href={current.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">View original source</a>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 text-center text-xs text-neutral-500">
        {isFetchingNextPage ? 'Loading more…' : hasNextPage ? '' : 'End of results'}
      </div>
    </div>
  );
}
