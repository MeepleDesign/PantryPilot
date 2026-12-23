import type { Recipe } from "@/lib/types";

/** Recipe labels that are fine for each preference. Omnivore and flexitarian eat anything. */
const SUITABLE: Record<string, string[]> = {
  vegetarian: ["vegetarian", "vegan"],
  vegan: ["vegan"],
  pescatarian: ["pescatarian", "vegetarian", "vegan"],
  "dairy-free": ["dairy-free", "vegan"],
};

const MEAT =
  /\b(chicken|beef|pork|lamb|turkey|duck|bacon|ham|gammon|sausages?|mince|steak|chorizo|salami|pancetta|prosciutto|gelatine?|lardons?|meatballs?)\b/i;
const FISH = /\b(fish|salmon|tuna|cod|haddock|prawns?|shrimps?|mackerel|anchov(y|ies)|crab|mussels?|squid)\b/i;
const MEAT_FREE = /\b(vegetarian|vegan|veggie|meat.?free|plant.?based|quorn|tofu|soya?)\b/i;

export function eatsAnything(diet: string): boolean {
  return ["", "omnivore", "flexitarian"].includes(diet.trim().toLowerCase());
}

/**
 * Whether a recipe is labelled as suitable. New recipes are labelled
 * vegetarian unless someone changes it, so the ingredients are checked too.
 */
export function suitsDiet(
  recipe: Pick<Recipe, "diet">,
  ingredientNames: string[],
  preference: string,
): boolean {
  if (eatsAnything(preference)) return true;
  const diet = preference.trim().toLowerCase();
  const accepted = SUITABLE[diet] ?? [diet];
  if (!recipe.diet?.some((label) => accepted.includes(label.toLowerCase()))) return false;
  if (!["vegetarian", "vegan", "pescatarian"].includes(diet)) return true;
  return !ingredientNames.some(
    (name) =>
      !MEAT_FREE.test(name) && (MEAT.test(name) || (diet !== "pescatarian" && FISH.test(name))),
  );
}
