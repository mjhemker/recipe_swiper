export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type Ingredient = {
  text: string;
  quantity?: number;
  measure?: string;
  food?: string;
};

export type Nutrition = {
  calories?: number; // kcal
  protein?: number; // g
  fat?: number;     // g
  carbs?: number;   // g
};

export type Recipe = {
  id: string;
  title: string;
  images: string[]; // ordered large->small
  totalTime?: number; // minutes
  prepTime?: number; // minutes
  cookTime?: number; // minutes
  servings?: number;
  difficulty?: Difficulty;
  cuisine: string[];
  mealType: string[];
  dietTags: string[];
  allergenTags: string[];
  sourceUrl?: string;
  ingredients: Ingredient[];
  steps?: string[]; // if unavailable, omit or empty
  nutrition?: Nutrition;
};

export type DifficultyRange = { min?: number; max?: number };

export type FetchParams = {
  q?: string; // free text search
  diets?: string[]; // vegan, vegetarian, keto, paleo ...
  allergens?: string[]; // nuts, shellfish, eggs, soy, sesame, dairy, gluten
  cuisines?: string[]; // e.g., italian, mexican
  mealTypes?: string[]; // breakfast, lunch, dinner, snack
  maxTime?: number; // minutes
  difficultyRange?: DifficultyRange; // heuristic-based (client-side)
  limit?: number; // page size
  cursor?: string; // provider-specific opaque cursor
};

export type ProviderResult = {
  recipes: Recipe[];
  cursor?: string; // opaque, pass back as next page cursor
};

export interface RecipeProvider {
  search(params: FetchParams): Promise<ProviderResult>;
}

export function inferDifficulty(totalTime?: number, stepCount?: number): Difficulty | undefined {
  if (totalTime && totalTime > 0) {
    if (totalTime <= 20) return 'Easy';
    if (totalTime <= 45) return 'Medium';
    return 'Hard';
  }
  if (typeof stepCount === 'number') {
    if (stepCount <= 6) return 'Easy';
    if (stepCount <= 12) return 'Medium';
    return 'Hard';
  }
  return undefined;
}
