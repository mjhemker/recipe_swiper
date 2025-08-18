/* eslint-disable @typescript-eslint/no-explicit-any */
import { FetchParams, ProviderResult, Recipe, RecipeProvider, inferDifficulty } from "@/lib/models";

const EDAMAM_BASE = "https://api.edamam.com/api/recipes/v2";

function buildEdamamUrl(params: FetchParams): string {
  const app_id = process.env.EDAMAM_APP_ID;
  const app_key = process.env.EDAMAM_APP_KEY;
  if (!app_id || !app_key) {
    throw new Error("Missing EDAMAM_APP_ID or EDAMAM_APP_KEY env vars");
  }
  const url = new URL(EDAMAM_BASE);
  url.searchParams.set("type", "public");
  url.searchParams.set("app_id", app_id);
  url.searchParams.set("app_key", app_key);
  url.searchParams.set("imageSize", "LARGE");

  if (params.q) url.searchParams.set("q", params.q);

  if (params.diets && params.diets.length) {
    for (const d of params.diets) url.searchParams.append("diet", mapDiet(d));
  }
  if (params.allergens && params.allergens.length) {
    for (const a of params.allergens) {
      const h = mapAllergenToHealth(a);
      if (h) url.searchParams.append("health", h);
    }
  }
  if (params.cuisines && params.cuisines.length) {
    for (const c of params.cuisines) url.searchParams.append("cuisineType", c);
  }
  if (params.mealTypes && params.mealTypes.length) {
    for (const m of params.mealTypes) url.searchParams.append("mealType", m);
  }
  if (params.maxTime && params.maxTime > 0) {
    url.searchParams.set("time", `1-${params.maxTime}`);
  }
  if (params.limit && params.limit > 0) {
    // Edamam paginates via _links.next.href; size controls page size
    url.searchParams.set("random", "false");
    url.searchParams.set("field", "uri,label,image,images,totalTime,yield,cuisineType,mealType,dietLabels,healthLabels,ingredientLines,ingredients,url,calories,totalNutrients");
    url.searchParams.set("size", String(params.limit));
  }
  return url.toString();
}

function mapDiet(diet: string): string {
  const d = diet.toLowerCase();
  switch (d) {
    case "vegan":
    case "vegetarian":
    case "low-carb":
    case "balanced":
    case "high-protein":
    case "low-fat":
    case "low-sodium":
    case "keto": // not directly supported; approximate via low-carb + high-protein
      return d as any;
    default:
      return d;
  }
}

function mapAllergenToHealth(allergen: string): string | undefined {
  const a = allergen.toLowerCase();
  switch (a) {
    case "gluten":
    case "gluten-free":
      return "gluten-free";
    case "dairy":
    case "dairy-free":
      return "dairy-free";
    case "nuts":
    case "tree-nuts":
      return "tree-nut-free";
    case "peanut":
    case "peanuts":
      return "peanut-free";
    case "shellfish":
      return "shellfish-free";
    case "eggs":
      return "egg-free";
    case "soy":
      return "soy-free";
    case "sesame":
      return "sesame-free";
    case "wheat":
      return "wheat-free";
    default:
      return undefined;
  }
}

function mapEdamamRecipe(hit: any): Recipe {
  const r = hit.recipe ?? hit; // response structure { hits?:[], _links }, v2 returns { hits?: } or { recipes? }
  const images: string[] = [];
  const imgSet = r.images || {};
  if (imgSet?.LARGE?.url) images.push(imgSet.LARGE.url);
  if (imgSet?.REGULAR?.url) images.push(imgSet.REGULAR.url);
  if (imgSet?.SMALL?.url) images.push(imgSet.SMALL.url);
  if (!images.length && r.image) images.push(r.image);

  const ingredientObjs = Array.isArray(r.ingredients) ? r.ingredients : [];
  const ingredients = ingredientObjs.map((i: any) => ({
    text: i.text,
    quantity: i.quantity,
    measure: i.measure,
    food: i.food,
  }));

  const stepCount = Array.isArray(r.ingredientLines) ? Math.ceil(r.ingredientLines.length / 2) : undefined; // heuristic when no steps
  const difficulty = inferDifficulty(r.totalTime, stepCount);

  // Extract stable id from URI like "http://www.edamam.com/ontologies/edamam.owl#recipe_XXXX"
  const id = typeof r.uri === 'string' && r.uri.includes('#recipe_') ? r.uri.split('#recipe_').pop()! : (r.label + '-' + (images[0] || '')).slice(0,64);

  // Nutrition macro extraction (optional)
  let nutrition;
  const tn = r.totalNutrients;
  if (tn) {
    nutrition = {
      calories: r.calories ? Math.round(r.calories) : undefined,
      protein: tn.PROCNT ? Math.round(tn.PROCNT.quantity) : undefined,
      fat: tn.FAT ? Math.round(tn.FAT.quantity) : undefined,
      carbs: tn.CHOCDF ? Math.round(tn.CHOCDF.quantity) : undefined,
    };
  }

  return {
    id,
    title: r.label,
    images,
    totalTime: r.totalTime || undefined,
    servings: r.yield || undefined,
    difficulty,
    cuisine: r.cuisineType || [],
    mealType: r.mealType || [],
    dietTags: r.dietLabels || [],
    allergenTags: r.healthLabels || [],
    sourceUrl: r.url,
    ingredients,
    steps: undefined,
    nutrition,
  };
}

export const edamamProvider: RecipeProvider = {
  async search(params: FetchParams): Promise<ProviderResult> {
    if (params.cursor) {
      // cursor is full next href encoded in base64
      const href = Buffer.from(params.cursor, 'base64').toString('utf-8');
      const res = await fetch(href);
      if (!res.ok) throw new Error(`Edamam fetch (cursor) failed: ${res.status}`);
      const data = await res.json();
      const recipes: Recipe[] = (data.hits || data.recipes || []).map(mapEdamamRecipe);
      const nextHref: string | undefined = data._links?.next?.href;
      const cursor = nextHref ? Buffer.from(nextHref, 'base64').toString('base64') : undefined;
      return { recipes, cursor };
    }

    const url = buildEdamamUrl({ ...params });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Edamam fetch failed: ${res.status}`);
    const data = await res.json();

    const recipes: Recipe[] = (data.hits || data.recipes || []).map(mapEdamamRecipe);
    const nextHref: string | undefined = data._links?.next?.href;
    const cursor = nextHref ? Buffer.from(nextHref, 'utf-8').toString('base64') : undefined;

    return { recipes, cursor };
  },
};

export default edamamProvider;
