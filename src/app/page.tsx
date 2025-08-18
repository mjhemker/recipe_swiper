'use client';

import { useState, useMemo } from 'react';
import SwipeDeck from '@/components/SwipeDeck';
import FiltersSheet from '@/components/FiltersSheet';
import Onboarding from '@/components/Onboarding';
import { usePreferences } from '@/store/preferences';

export default function Home() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const prefs = usePreferences();
  const activeCount = useMemo(() => {
    let c = 0;
    if (prefs.dietRestrictions.length) c++;
    if (prefs.cuisines.length) c++;
    if (prefs.mealTypes.length) c++;
    if (prefs.maxTime) c++;
    return c;
  }, [
    prefs.dietRestrictions.length,
    prefs.cuisines.length,
    prefs.mealTypes.length,
    prefs.maxTime,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm text-neutral-600">Swipe left to skip, right to save, up for details.</div>
        <button
          aria-label="Open filters"
          onClick={() => setFiltersOpen(true)}
          className="relative px-3 py-1.5 rounded-full border text-sm"
        >
          Filters
          {activeCount > 0 && (
            <span className="absolute -top-2 -right-2 text-[10px] h-5 min-w-5 px-1 rounded-full bg-black text-white flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      <SwipeDeck />

      <FiltersSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} />
      <Onboarding />
    </div>
  );
}
