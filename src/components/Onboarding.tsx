'use client';

import { useState } from 'react';
import { usePreferences } from '@/store/preferences';

const DIETS = ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'];

export default function Onboarding() {
  const prefs = usePreferences();
  const [diet, setDiet] = useState<string[]>(prefs.dietRestrictions);
  const [maxTime, setMaxTime] = useState<number | undefined>(prefs.maxTime);

  if (prefs.onboardingCompleted) return null;

  function toggleDiet(d: string) {
    setDiet((arr) => (arr.includes(d) ? arr.filter((x) => x !== d) : [...arr, d]));
  }

  function complete() {
    prefs.setDiet(diet);
    prefs.setMaxTime(maxTime);
    prefs.completeOnboarding();
  }

  function skip() {
    prefs.completeOnboarding();
  }

  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center">
      <div className="bg-white dark:bg-neutral-900 w-full sm:max-w-screen-md max-h-[85vh] rounded-t-2xl sm:rounded-2xl overflow-auto p-4">
        <h3 className="text-lg font-semibold mb-2">Welcome! Set a couple of preferences</h3>
        <div className="space-y-4">
          <section>
            <h4 className="font-medium mb-1">Diet</h4>
            <div className="flex flex-wrap gap-2">
              {DIETS.map((d) => (
                <button
                  key={d}
                  aria-pressed={diet.includes(d)}
                  onClick={() => toggleDiet(d)}
                  className={`px-3 py-1 rounded-full border ${diet.includes(d) ? 'bg-black text-white' : ''}`}
                >
                  {d}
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
          <button onClick={skip} className="px-4 py-2 rounded border">Skip</button>
          <button onClick={complete} className="px-4 py-2 rounded bg-black text-white">Continue</button>
        </div>
      </div>
    </div>
  );
}
