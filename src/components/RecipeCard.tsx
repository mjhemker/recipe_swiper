'use client';

import Image from 'next/image';
import type { Recipe } from '@/lib/models';
import { useState } from 'react';
import clsx from 'clsx';

export default function RecipeCard({
  recipe,
  onOpenDetail,
  onLike,
  onSkip,
}: {
  recipe: Recipe;
  onOpenDetail?: () => void;
  onLike?: () => void;
  onSkip?: () => void;
}) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const primary = recipe.images[0];

  return (
    <div className="relative w-full h-[70vh] max-h-[720px] rounded-2xl overflow-hidden shadow-lg bg-neutral-200">
      {!imgLoaded && (
        <div className="absolute inset-0 animate-pulse bg-neutral-300" aria-hidden />
      )}
      {primary && (
        <Image
          src={primary}
          alt={recipe.title}
          fill
          sizes="(max-width: 640px) 100vw, 640px"
          className={clsx('object-cover', imgLoaded ? 'opacity-100' : 'opacity-0')}
          onLoad={() => setImgLoaded(true)}
          priority={true}
        />
      )}
      {/* Gradient overlay for text legibility */}
      <div className="absolute inset-x-0 bottom-0 p-4 pt-16 bg-gradient-to-t from-black/70 via-black/30 to-transparent text-white">
        <h2 className="text-xl font-semibold line-clamp-2" aria-label={`Recipe: ${recipe.title}`}>{recipe.title}</h2>
        <div className="mt-2 flex items-center gap-3 text-sm">
          {recipe.totalTime ? <span aria-label={`Total time ${recipe.totalTime} minutes`}>⏱ {recipe.totalTime}m</span> : null}
          {typeof recipe.servings === 'number' ? <span aria-label={`Servings ${recipe.servings}`}>👥 {recipe.servings}</span> : null}
          {recipe.difficulty ? (
            <span aria-label={`Difficulty ${recipe.difficulty}`} className={clsx('px-2 py-0.5 rounded-full text-xs font-medium',
              recipe.difficulty === 'Easy' && 'bg-green-600',
              recipe.difficulty === 'Medium' && 'bg-amber-600',
              recipe.difficulty === 'Hard' && 'bg-red-600'
            )}>{recipe.difficulty}</span>
          ) : null}
        </div>
      </div>

      {/* Action buttons */}
      <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-6 pointer-events-none">
        <button
          aria-label="Skip recipe"
          onClick={onSkip}
          className="pointer-events-auto h-12 w-12 rounded-full bg-white/90 text-black shadow-md hover:bg-white"
        >
          ←
        </button>
        <button
          aria-label="Open details"
          onClick={onOpenDetail}
          className="pointer-events-auto h-12 w-12 rounded-full bg-white/90 text-black shadow-md hover:bg-white"
        >
          ↑
        </button>
        <button
          aria-label="Save recipe"
          onClick={onLike}
          className="pointer-events-auto h-12 w-12 rounded-full bg-white/90 text-black shadow-md hover:bg-white"
        >
          ♥
        </button>
      </div>

      {/* Image dots */}
      {recipe.images.length > 1 && (
        <div className="absolute top-3 inset-x-0 flex justify-center gap-1">
          {recipe.images.map((_, idx) => (
            <span key={idx} className={clsx('h-1.5 w-1.5 rounded-full', idx === 0 ? 'bg-white' : 'bg-white/60')} />
          ))}
        </div>
      )}
    </div>
  );
}
