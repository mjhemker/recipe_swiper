import { FetchParams, ProviderResult, Recipe, RecipeProvider } from "@/lib/models";

export type { FetchParams, ProviderResult, Recipe, RecipeProvider };

export function parseCsvParam(value?: string | string[]): string[] | undefined {
  if (!value) return undefined;
  const arr = Array.isArray(value) ? value : [value];
  return arr
    .flatMap((v) => v.split(","))
    .map((s) => s.trim())
    .filter(Boolean);
}
