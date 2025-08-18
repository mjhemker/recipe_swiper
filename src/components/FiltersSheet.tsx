'use client';

import { usePreferences } from '@/store/preferences';
import { useState, useEffect } from 'react';

const DIETS = ['vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'keto', 'paleo'];
const CUISINES = ['italian', 'mexican', 'indian', 'american', 'thai', 'japanese'];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function FiltersSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePreferences();
  const [diet, setDiet] = useState<string[]>([]);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [mealTypes, setMealTypes] = useState<string[]>([]);
  const [maxTime, setMaxTime] = useState<number | undefined>(prefs.maxTime);

  useEffect(() => {
    if (open) {
      setDiet(prefs.dietRestrictions);
      setCuisines(prefs.cuisines);
      setMealTypes(prefs.mealTypes);
      setMaxTime(prefs.maxTime);
    }
  }, [open]);

  function toggle(arr: string[], v: string, setter: (next: string[]) => void) {
    const exists = arr.includes(v);
    setter(exists ? arr.filter((x) => x !== v) : [...arr, v]);
  }

  function apply() {
    prefs.setDiet(diet);
    prefs.setCuisines(cuisines);
    prefs.setMealTypes(mealTypes);
    prefs.setMaxTime(maxTime);
    onClose();
  }

  function reset() {
    prefs.reset();
    onClose();
  }

  if (!open) return null;

  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center">
      <div className="bg-white dark:bg-neutral-900 w-full sm:max-w-screen-md max-h-[85vh] rounded-t-2xl sm:rounded-2xl overflow-auto p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Filters</h3>
          <button aria-label="Close filters" onClick={onClose} className="p-2">✕</button>
        </div>

        <div className="space-y-4">
          <section>
            <h4 className="font-medium mb-1">Dietary Restrictions</h4>
            <div className="flex flex-wrap gap-2">
              {DIETS.map((d) => (
                <button
                  key={d}
                  aria-pressed={diet.includes(d)}
                  onClick={() => toggle(diet, d, setDiet)}
                  className={`px-3 py-1 rounded-full border ${diet.includes(d) ? 'bg-black text-white' : ''}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h4 className="font-medium mb-1">Cuisines</h4>
            <div className="flex flex-wrap gap-2">
              {CUISINES.map((c) => (
                <button
                  key={c}
                  aria-pressed={cuisines.includes(c)}
                  onClick={() => toggle(cuisines, c, setCuisines)}
                  className={`px-3 py-1 rounded-full border ${cuisines.includes(c) ? 'bg-black text-white' : ''}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h4 className="font-medium mb-1">Meal Types</h4>
            <div className="flex flex-wrap gap-2">
              {MEAL_TYPES.map((m) => (
                <button
                  key={m}
                  aria-pressed={mealTypes.includes(m)}
                  onClick={() => toggle(mealTypes, m, setMealTypes)}
                  className={`px-3 py-1 rounded-full border ${mealTypes.includes(m) ? 'bg-black text-white' : ''}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h4 className="font-medium mb-1">Max Time (minutes)</h4>
            <input type="number" min={5} step={5} value={maxTime ?? ''} onChange={(e) => setMaxTime(Number(e.target.value))} className="w-28 px-2 py-1 rounded border" />
          </section>
        </div>

        <div className="flex items-center justify-between mt-6">
          <button onClick={reset} className="px-4 py-2 rounded border">Reset</button>
          <button onClick={apply} className="px-4 py-2 rounded bg-black text-white">Apply</button>
        </div>
      </div>
    </div>
  );
}
