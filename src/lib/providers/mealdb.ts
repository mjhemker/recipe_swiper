/* eslint-disable @typescript-eslint/no-explicit-any */
import { FetchParams, ProviderResult, Recipe, RecipeProvider, inferDifficulty, Ingredient } from "@/lib/models";

const BASE = "https://www.themealdb.com/api/json/v1/1";

type Cursor =
  | { kind: 'search'; q: string; cuisines?: string[]; mealTypes?: string[]; offset: number }
  | { kind: 'filter'; cuisines?: string[]; mealTypes?: string[]; offset: number }
  | { kind: 'random'; page: number };

function encodeCursor(c: Cursor | undefined): string | undefined {
  if (!c) return undefined;
  const json = JSON.stringify(c);
  return Buffer.from(json, 'utf-8').toString('base64');
}

function decodeCursor(s?: string | null): Cursor | undefined {
  if (!s) return undefined;
  try {
    const json = Buffer.from(s, 'base64').toString('utf-8');
    return JSON.parse(json) as Cursor;
  } catch {
    return undefined;
  }
}

async function getJSON<T>(pathAndQuery: string): Promise<T> {
  const url = `${BASE}/${pathAndQuery}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`TheMealDB fetch failed: ${res.status}`);
  return res.json() as Promise<T>;
}

function toSteps(instructions?: string | null): string[] | undefined {
  if (!instructions) return undefined;
  // Split by newlines; fallback to sentences. Trim empties.
  const parts = instructions
    .split(/\r?\n+/)
    .flatMap((l) => l.split(/\.\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts.length ? parts : undefined;
}

function toIngredients(meal: any): Ingredient[] {
  const out: Ingredient[] = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const meas = meal[`strMeasure${i}`];
    if (ing && String(ing).trim()) {
      out.push({ text: `${meas ? String(meas).trim() + ' ' : ''}${String(ing).trim()}`, measure: meas ? String(meas).trim() : undefined, food: String(ing).trim() });
    }
  }
  return out;
}

function normalizeMeal(meal: any): Recipe {
  const images: string[] = [];
  if (meal.strMealThumb) images.push(meal.strMealThumb);
  const steps = toSteps(meal.strInstructions);
  const difficulty = inferDifficulty(undefined, steps?.length);
  const sourceUrl = meal.strSource || meal.strYoutube || undefined;
  const cuisine = meal.strArea ? [String(meal.strArea)] : [];
  const mealType = meal.strCategory ? [String(meal.strCategory)] : [];
  const dietTags = meal.strTags ? String(meal.strTags).split(',').map((s: string) => s.trim()).filter(Boolean) : [];

  return {
    id: String(meal.idMeal),
    title: String(meal.strMeal),
    images,
    totalTime: undefined,
    prepTime: undefined,
    cookTime: undefined,
    servings: undefined,
    difficulty,
    cuisine,
    mealType,
    dietTags,
    allergenTags: [],
    sourceUrl,
    ingredients: toIngredients(meal),
    steps,
    nutrition: undefined,
  };
}

async function searchByName(q: string): Promise<any[]> {
  const data = await getJSON<{ meals: any[] | null }>(`search.php?s=${encodeURIComponent(q)}`);
  return data.meals || [];
}

async function filterByCategory(cat: string): Promise<string[]> {
  const data = await getJSON<{ meals: Array<{ idMeal: string }> | null }>(`filter.php?c=${encodeURIComponent(cat)}`);
  return (data.meals || []).map((m) => m.idMeal);
}

async function filterByArea(area: string): Promise<string[]> {
  const data = await getJSON<{ meals: Array<{ idMeal: string }> | null }>(`filter.php?a=${encodeURIComponent(area)}`);
  return (data.meals || []).map((m) => m.idMeal);
}

async function lookupMany(ids: string[]): Promise<any[]> {
  const results = await Promise.all(
    ids.map(async (id) => {
      const d = await getJSON<{ meals: any[] | null }>(`lookup.php?i=${encodeURIComponent(id)}`);
      return d.meals && d.meals[0];
    })
  );
  return results.filter(Boolean);
}

async function randomSelection(): Promise<any[]> {
  const data = await getJSON<{ meals: any[] | null }>(`randomselection.php`);
  return data.meals || [];
}

export const mealdbProvider: RecipeProvider = {
  async search(params: FetchParams): Promise<ProviderResult> {
    const limit = Math.max(1, params.limit ?? 20);
    // Cuisine (Area) filters as-is
    const cuisines = (params.cuisines || []).filter(Boolean);

    // Map diet restrictions that TheMealDB represents as categories
    const diets = (params.diets || []).map((d) => String(d).toLowerCase()).filter(Boolean);
    const dietCategories: string[] = [];
    if (diets.includes('vegan')) dietCategories.push('Vegan');
    if (diets.includes('vegetarian')) dietCategories.push('Vegetarian');

    // Merge requested meal types with diet-derived categories and dedupe
    const mealTypes = Array.from(
      new Set([...(params.mealTypes || []), ...dietCategories].filter(Boolean)),
    );

    const cur = decodeCursor(params.cursor);

    // 1) q present -> search by name, then client-side filter and paginate via offset
    if (params.q) {
      const offset = cur && cur.kind === 'search' ? cur.offset : 0;
      const all = await searchByName(params.q);
      const filtered = all.filter((m) => {
        const okArea = cuisines.length ? cuisines.includes(String(m.strArea)) : true;
        const okCat = mealTypes.length ? mealTypes.includes(String(m.strCategory)) : true;
        return okArea && okCat;
      });
      const page = filtered.slice(offset, offset + limit);
      const recipes: Recipe[] = page.map(normalizeMeal);
      const nextOffset = offset + page.length;
      const cursor = nextOffset < filtered.length ? encodeCursor({ kind: 'search', q: params.q, cuisines, mealTypes, offset: nextOffset }) : undefined;
      return { recipes, cursor };
    }

    // 2) filters present -> use filter endpoints, intersect ids, then lookup details, paginate via offset
    if (cuisines.length || mealTypes.length) {
      const offset = cur && cur.kind === 'filter' ? cur.offset : 0;

      const idSets: string[][] = [];
      if (mealTypes.length) {
        const perCat = await Promise.all(mealTypes.map((c) => filterByCategory(c)));
        idSets.push(perCat.flat());
      }
      if (cuisines.length) {
        const perArea = await Promise.all(cuisines.map((a) => filterByArea(a)));
        idSets.push(perArea.flat());
      }

      let ids: string[] = [];
      if (idSets.length === 0) ids = [];
      else if (idSets.length === 1) ids = Array.from(new Set(idSets[0]));
      else {
        // Intersect all sets
        const [first, ...rest] = idSets.map((arr) => new Set(arr));
        ids = Array.from(first).filter((id) => rest.every((s) => s.has(id)));
      }

      // Stable order for deterministic pagination
      ids.sort();

      const pageIds = ids.slice(offset, offset + limit);
      const meals = await lookupMany(pageIds);
      const recipes: Recipe[] = meals.map(normalizeMeal);
      const nextOffset = offset + pageIds.length;
      const cursor =
        nextOffset < ids.length
          ? encodeCursor({ kind: 'filter', cuisines, mealTypes, offset: nextOffset })
          : undefined;
      return { recipes, cursor };
    }

    // 3) no query or filters -> random selection; just return new random batch each time
    const pageN = cur && cur.kind === 'random' ? cur.page + 1 : 1;
    const meals = await randomSelection();
    const recipes: Recipe[] = meals.slice(0, limit).map(normalizeMeal);
    const cursor = encodeCursor({ kind: 'random', page: pageN });
    return { recipes, cursor };
  },
};

export default mealdbProvider;
