'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type PreferencesState = {
  dietRestrictions: string[];
  allergens: string[];
  cuisines: string[];
  mealTypes: string[];
  maxTime?: number; // minutes
  difficultyRange?: { min?: number; max?: number };
  onboardingCompleted: boolean;
  // actions
  setDiet: (arr: string[]) => void;
  setAllergens: (arr: string[]) => void;
  setCuisines: (arr: string[]) => void;
  setMealTypes: (arr: string[]) => void;
  setMaxTime: (v?: number) => void;
  setDifficultyRange: (r?: { min?: number; max?: number }) => void;
  completeOnboarding: () => void;
  reset: () => void;
};

const initial: Omit<PreferencesState, 'setDiet'|'setAllergens'|'setCuisines'|'setMealTypes'|'setMaxTime'|'setDifficultyRange'|'completeOnboarding'|'reset'> = {
  dietRestrictions: [],
  allergens: [],
  cuisines: [],
  mealTypes: [],
  maxTime: 30,
  difficultyRange: undefined,
  onboardingCompleted: false,
};

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...initial,
      setDiet: (arr) => set({ dietRestrictions: arr }),
      setAllergens: (arr) => set({ allergens: arr }),
      setCuisines: (arr) => set({ cuisines: arr }),
      setMealTypes: (arr) => set({ mealTypes: arr }),
      setMaxTime: (v) => set({ maxTime: v }),
      setDifficultyRange: (r) => set({ difficultyRange: r }),
      completeOnboarding: () => set({ onboardingCompleted: true }),
      reset: () => set({ ...initial }),
    }),
    {
      name: 'prefs',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') return window.localStorage;
        const noop: Storage = {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
          key: () => null,
          length: 0,
          clear: () => {},
        };
        return noop;
      }),
      partialize: (s) => ({
        dietRestrictions: s.dietRestrictions,
        allergens: s.allergens,
        cuisines: s.cuisines,
        mealTypes: s.mealTypes,
        maxTime: s.maxTime,
        difficultyRange: s.difficultyRange,
        onboardingCompleted: s.onboardingCompleted,
      }),
    }
  )
);
