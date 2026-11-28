import { normalizeIngredientName } from "@/lib/ingredient-name";

/** @deprecated kept for existing call sites — delegates to the shared normalizer in ingredient-name.ts */
export function normaliseIngredient(s: string) {
  return normalizeIngredientName(s);
}

export function ingredientKey(name: string, unit: string | null) {
  return `${normaliseIngredient(name)}|${normaliseIngredient(unit ?? "")}`;
}
