'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useFavorites } from '@/store/favorites';

export default function FavoritesPage() {
  const { items, remove } = useFavorites();
  const list = Object.values(items).sort((a, b) => b.savedAt - a.savedAt);

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Favorites</h1>
      {list.length === 0 ? (
        <p className="text-neutral-600">No favorites yet. Swipe right to save.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {list.map(({ recipe }) => (
            <div key={recipe.id} className="relative rounded-lg overflow-hidden border">
              {recipe.images[0] && (
                <Image src={recipe.images[0]} alt={recipe.title} width={400} height={300} className="object-cover w-full h-32" />
              )}
              <div className="p-2">
                <div className="text-sm font-medium line-clamp-2">{recipe.title}</div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  {recipe.sourceUrl ? (
                    <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">Open</a>
                  ) : (
                    <span className="text-neutral-500">No source</span>
                  )}
                  <button onClick={() => remove(recipe.id)} aria-label="Remove from favorites" className="text-red-600">Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
