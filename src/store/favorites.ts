'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Recipe } from '@/lib/models';

export type FavoriteItem = { recipe: Recipe; savedAt: number };

type FavoritesState = {
  items: Record<string, FavoriteItem>; // key by recipeId
  add: (recipe: Recipe) => void;
  remove: (recipeId: string) => void;
  toggle: (recipe: Recipe) => void;
  clear: () => void;
};

export const useFavorites = create<FavoritesState>()(
  persist(
    (set, get) => ({
      items: {},
      add: (recipe) => set((s) => ({ items: { ...s.items, [recipe.id]: { recipe, savedAt: Date.now() } } })),
      remove: (recipeId) => set((s) => {
        const { [recipeId]: _, ...rest } = s.items; // eslint-disable-line @typescript-eslint/no-unused-vars
        return { items: rest };
      }),
      toggle: (recipe) => {
        const exists = !!get().items[recipe.id];
        if (exists) get().remove(recipe.id);
        else get().add(recipe);
      },
      clear: () => set({ items: {} }),
    }),
    {
      name: 'favorites',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') return window.localStorage;
        // noop storage for SSR to satisfy type checker without using `any`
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
    }
  )
);
