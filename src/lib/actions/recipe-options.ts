import { createClient } from "@/lib/supabase/server";

export async function getLearnedRecipeOptions(householdId: string) {
  const supabase = await createClient();
  const { data: recipeRows, error } = await supabase
    .from("recipes")
    .select("cuisine, diet")
    .eq("household_id", householdId);

  if (error || !recipeRows) return { cuisineOptions: [], dietOptions: [], ingredientOptions: [] };

  const cuisineOptions = Array.from(
    new Set(recipeRows.map((r) => r.cuisine).filter((v): v is string => !!v)),
  );
  const dietOptions = Array.from(
    new Set(recipeRows.flatMap((r) => r.diet ?? []).filter((v): v is string => !!v)),
  );

  const [{ data: pantryRows }, { data: visibleRecipes }] = await Promise.all([
    supabase.from("pantry_items").select("ingredient_name").eq("household_id", householdId),
    supabase.from("recipes").select("id").or(`household_id.is.null,household_id.eq.${householdId}`),
  ]);

  const recipeIds = (visibleRecipes ?? []).map((r) => r.id);
  const { data: recipeIngredientRows } = recipeIds.length
    ? await supabase.from("recipe_ingredients").select("ingredient_name").in("recipe_id", recipeIds)
    : { data: [] as { ingredient_name: string }[] };

  const ingredientOptions = Array.from(
    new Set([
      ...(pantryRows ?? []).map((p) => p.ingredient_name),
      ...(recipeIngredientRows ?? []).map((r) => r.ingredient_name),
    ]),
  ).sort((a, b) => a.localeCompare(b));

  return { cuisineOptions, dietOptions, ingredientOptions };
}
