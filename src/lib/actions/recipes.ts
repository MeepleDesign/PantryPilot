"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { RecipeCourse } from "@/lib/types";
import { getStockRecipePhoto } from "@/lib/stock-recipe-photos";

export type RecipeIngredientInput = {
  ingredient_name: string;
  quantity: number | null;
  unit: string | null;
  category: string | null;
  notes: string | null;
};

export type RecipeFormInput = {
  name: string;
  description: string | null;
  cuisine: string | null;
  diet: string[];
  protein_tag: string | null;
  main_protein_source: string | null;
  total_time_minutes: number | null;
  servings: number;
  course: RecipeCourse;
  equipment: string | null;
  method: string | null;
  prep_note: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fibre_g: number | null;
  tags: string[];
  image_url: string | null;
  ingredients: RecipeIngredientInput[];
  source?: "manual" | "photo" | "url" | "ai";
};

export async function createRecipe(input: RecipeFormInput) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { household } = await getCurrentHousehold();

  const imageIsStock = !input.image_url;
  const imageUrl = input.image_url ?? getStockRecipePhoto(input);

  const { data: recipe, error } = await supabase
    .from("recipes")
    .insert({
      household_id: household.id,
      name: input.name,
      description: input.description,
      cuisine: input.cuisine,
      diet: input.diet,
      protein_tag: input.protein_tag,
      main_protein_source: input.main_protein_source,
      total_time_minutes: input.total_time_minutes,
      servings: input.servings,
      course: input.course,
      equipment: input.equipment,
      method: input.method,
      prep_note: input.prep_note,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      fibre_g: input.fibre_g,
      tags: input.tags,
      image_url: imageUrl,
      image_is_stock: imageIsStock,
      source: input.source ?? "manual",
      created_by: auth.user?.id,
    })
    .select()
    .single();

  if (error || !recipe) {
    throw new Error(error?.message ?? "Failed to create recipe");
  }

  if (input.ingredients.length) {
    const rows = input.ingredients.map((ing, i) => ({
      recipe_id: recipe.id,
      ingredient_name: ing.ingredient_name,
      quantity: ing.quantity,
      unit: ing.unit,
      category: ing.category,
      notes: ing.notes,
      sort_order: i,
    }));
    const { error: ingError } = await supabase.from("recipe_ingredients").insert(rows);
    if (ingError) throw new Error(ingError.message);
  }

  revalidatePath("/recipes");
  redirect(`/recipes/${recipe.id}`);
}

export async function updateRecipe(recipeId: string, input: RecipeFormInput) {
  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("recipes")
    .select("image_url, image_is_stock")
    .eq("id", recipeId)
    .single();
  if (fetchError || !existing) throw new Error(fetchError?.message ?? "Recipe not found");

  // A photo the user picked (new or unchanged) stays real; clearing it back to
  // nothing falls back to a stock photo, same as a brand new recipe.
  const imageIsStock = input.image_url
    ? input.image_url === existing.image_url && existing.image_is_stock
    : true;
  const imageUrl = input.image_url ?? getStockRecipePhoto(input);

  const { error } = await supabase
    .from("recipes")
    .update({
      name: input.name,
      description: input.description,
      cuisine: input.cuisine,
      diet: input.diet,
      protein_tag: input.protein_tag,
      main_protein_source: input.main_protein_source,
      total_time_minutes: input.total_time_minutes,
      servings: input.servings,
      course: input.course,
      equipment: input.equipment,
      method: input.method,
      prep_note: input.prep_note,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      fibre_g: input.fibre_g,
      tags: input.tags,
      image_url: imageUrl,
      image_is_stock: imageIsStock,
      updated_at: new Date().toISOString(),
    })
    .eq("id", recipeId);

  if (error) throw new Error(error.message);

  const { error: delError } = await supabase
    .from("recipe_ingredients")
    .delete()
    .eq("recipe_id", recipeId);
  if (delError) throw new Error(delError.message);

  if (input.ingredients.length) {
    const rows = input.ingredients.map((ing, i) => ({
      recipe_id: recipeId,
      ingredient_name: ing.ingredient_name,
      quantity: ing.quantity,
      unit: ing.unit,
      category: ing.category,
      notes: ing.notes,
      sort_order: i,
    }));
    const { error: ingError } = await supabase.from("recipe_ingredients").insert(rows);
    if (ingError) throw new Error(ingError.message);
  }

  revalidatePath("/recipes");
  revalidatePath(`/recipes/${recipeId}`);
  redirect(`/recipes/${recipeId}`);
}

export async function deleteRecipe(recipeId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
  if (error) throw new Error(error.message);
  revalidatePath("/recipes");
  redirect("/recipes");
}

export async function updateRecipePhoto(recipeId: string, imageUrl: string) {
  const supabase = await createClient();
  const { household } = await getCurrentHousehold();

  const { data: recipe, error: fetchError } = await supabase
    .from("recipes")
    .select("household_id")
    .eq("id", recipeId)
    .single();
  if (fetchError || !recipe) throw new Error(fetchError?.message ?? "Recipe not found");

  if (recipe.household_id === household.id) {
    const { error } = await supabase
      .from("recipes")
      .update({ image_url: imageUrl, image_is_stock: false })
      .eq("id", recipeId);
    if (error) throw new Error(error.message);
  } else {
    // Global/shared recipe: store the photo as a per-household override
    // instead of overwriting the shared row for every household.
    const { error } = await supabase
      .from("household_recipe_photos")
      .upsert({ household_id: household.id, recipe_id: recipeId, image_url: imageUrl });
    if (error) throw new Error(error.message);
  }

  revalidatePath("/recipes");
  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath("/planner");
}
