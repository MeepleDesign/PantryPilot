import { withStockPhoto } from "@/lib/stock-recipe-photos";
import { createClient } from "@/lib/supabase/server";

type Photographed = Parameters<typeof withStockPhoto>[0];

/**
 * Loads the household's own photos of built-in recipes and returns a function
 * that gives a recipe the photo to show: theirs, then the recipe's, then a
 * stock one.
 */
export async function loadRecipePhotos(householdId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("household_recipe_photos")
    .select("recipe_id, image_url")
    .eq("household_id", householdId);
  const own = new Map<string, string>((data ?? []).map((p) => [p.recipe_id, p.image_url]));

  return function withPhoto<T extends Photographed>(recipe: T, recipeId: string): T {
    const image_url = own.get(recipeId);
    return image_url ? { ...recipe, image_url, image_is_stock: false } : withStockPhoto(recipe);
  };
}
