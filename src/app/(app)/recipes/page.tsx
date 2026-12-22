import { Plus, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { RecipeViewTabs } from "@/components/recipe-view-tabs";
import { PageHeader } from "@/components/page-header";
import { LinkButton } from "@/components/link-button";
import { RecipeDiscovery } from "@/components/recipe-discovery";
import { computeRecipeMatches } from "@/lib/pantry-match";
import { withStockPhoto } from "@/lib/stock-recipe-photos";

export default async function RecipesPage() {
  const supabase = await createClient();
  const { household } = await getCurrentHousehold();

  const { data: rawRecipes, error } = await supabase
    .from("recipes")
    .select("*")
    .or(`household_id.is.null,household_id.eq.${household.id}`)
    .order("name");
  if (error) throw new Error(error.message);

  const { data: photoOverrides } = await supabase
    .from("household_recipe_photos")
    .select("recipe_id, image_url")
    .eq("household_id", household.id);
  const overrideByRecipe = Object.fromEntries(
    (photoOverrides ?? []).map((p) => [p.recipe_id, p.image_url]),
  );
  const recipes = (rawRecipes ?? []).map((r) =>
    overrideByRecipe[r.id]
      ? { ...r, image_url: overrideByRecipe[r.id], image_is_stock: false }
      : withStockPhoto(r),
  );

  const recipeIds = (recipes ?? []).map((r) => r.id);
  const [{ data: recipeIngredients }, { data: pantryItems }] = await Promise.all([
    recipeIds.length
      ? supabase
          .from("recipe_ingredients")
          .select("recipe_id, ingredient_name, unit, quantity")
          .in("recipe_id", recipeIds)
      : Promise.resolve({ data: [] }),
    supabase
      .from("pantry_items")
      .select("ingredient_name, unit, quantity")
      .eq("household_id", household.id),
  ]);
  const pantryMatch = computeRecipeMatches(recipeIngredients ?? [], pantryItems ?? []);

  const cuisines = [...new Set(recipes.map((r) => r.cuisine).filter((c): c is string => !!c))].sort();
  const tags = [...new Set(recipes.flatMap((r) => r.tags ?? []))].sort();

  const { data: ratingRows } = await supabase
    .from("recipe_ratings")
    .select("recipe_id, rating")
    .eq("household_id", household.id);

  const ratingsByRecipe: Record<string, number[]> = {};
  for (const r of ratingRows ?? []) {
    const list = ratingsByRecipe[r.recipe_id] ?? [];
    list.push(Number(r.rating));
    ratingsByRecipe[r.recipe_id] = list;
  }

  return (
    <div>
      <PageHeader
        icon={BookOpen}
        title="Recipes"
        action={
          <LinkButton
            href="/recipes/new"
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground shadow-sm transition-colors hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Add recipe
          </LinkButton>
        }
      />

      <RecipeViewTabs active="mine" />

      <RecipeDiscovery
        recipes={recipes}
        ratingsByRecipe={ratingsByRecipe}
        pantryMatch={pantryMatch}
        cuisines={cuisines}
        tags={tags}
      />
    </div>
  );
}
