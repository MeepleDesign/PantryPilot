"use server";

import { revalidatePath } from "next/cache";
import { getCurrentHousehold } from "@/lib/current-household";
import { suitsDiet } from "@/lib/diet";
import { isoDateInZone, regionTimeZone, todayIsoForRegion } from "@/lib/local-date";
import type { NeededIngredient, StockItem } from "@/lib/pantry-stock";
import { createClient } from "@/lib/supabase/server";
import type { Household, Recipe } from "@/lib/types";
import { pickDinners, type Pick, type PlannedMeal, type PlannerRecipe } from "@/lib/week-planner";

export type PlanPreferences = {
  /** What to plan for this time; starts as the person's own preference. */
  diet: string;
  servings: number;
  specialDates: string[];
  cuisines: string[];
  wellnessTags: string[];
};

export type GenerateWeekInput = PlanPreferences & {
  /** All dates in the visible week, in order (YYYY-MM-DD). */
  dates: string[];
  skipDates: string[];
};

export type PlanProposal = { date: string; recipeId: string; recipeName: string; reason: string };

export type PreviewWeekResult = {
  proposals: PlanProposal[];
  /** Days that needed a dinner but couldn't be given one. */
  unfilledDates: string[];
  usedFallbackPool: boolean;
};

export type ConfirmWeekResult = {
  confirmed: { date: string; recipeName: string }[];
  conflicted: { date: string; reason: string }[];
};

/** The API returns at most 1,000 rows, so ingredients are fetched in batches of recipes. */
const RECIPES_PER_QUERY = 40;
/** Don't suggest what was eaten in the last fortnight if there's a choice. */
const RECENT_DAYS = 14;

function cleanServings(servings: number): number {
  return Math.min(15, Math.max(1, Math.round(servings) || 1));
}

/** Everything a plan depends on: recipes, pantry, ratings and what's already planned. */
async function loadPlanningData(household: Household, preferences: PlanPreferences) {
  const supabase = await createClient();
  const today = todayIsoForRegion(household.region);
  const since = isoDateInZone(
    new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000),
    regionTimeZone(household.region),
  );

  const [recipesResult, pantryResult, entriesResult, ratingsResult] = await Promise.all([
    supabase
      .from("recipes")
      .select("id, name, cuisine, servings, course, diet, tags, protein_tag")
      .or(`household_id.is.null,household_id.eq.${household.id}`),
    supabase
      .from("pantry_items")
      .select("ingredient_name, quantity, unit, expiry_date, storage_location")
      .eq("household_id", household.id),
    supabase
      .from("meal_plan_entries")
      .select("plan_date, meal_slot, recipe_id, batch_multiplier, cooked, side_of")
      .eq("household_id", household.id)
      .gte("plan_date", since),
    supabase.from("recipe_ratings").select("recipe_id, rating").eq("household_id", household.id),
  ]);
  const failed = [recipesResult, pantryResult, entriesResult, ratingsResult].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  const recipes = (recipesResult.data ?? []) as Recipe[];
  const chunks = Array.from({ length: Math.ceil(recipes.length / RECIPES_PER_QUERY) }, (_, i) =>
    recipes.slice(i * RECIPES_PER_QUERY, (i + 1) * RECIPES_PER_QUERY).map((r) => r.id),
  );
  const ingredientResults = await Promise.all(
    chunks.map((ids) =>
      supabase
        .from("recipe_ingredients")
        .select("recipe_id, ingredient_name, quantity, unit")
        .in("recipe_id", ids),
    ),
  );
  const ingredientsByRecipe = new Map<string, NeededIngredient[]>();
  for (const { data, error } of ingredientResults) {
    if (error) throw new Error(error.message);
    for (const row of data) {
      ingredientsByRecipe.set(row.recipe_id, [
        ...(ingredientsByRecipe.get(row.recipe_id) ?? []),
        row,
      ]);
    }
  }
  const allRecipes: PlannerRecipe[] = recipes.map((r) => ({
    id: r.id,
    name: r.name,
    cuisine: r.cuisine,
    servings: r.servings,
    ingredients: ingredientsByRecipe.get(r.id) ?? [],
  }));
  const plannerRecipe = new Map(allRecipes.map((r) => [r.id, r]));

  const suitable = recipes.filter(
    (r) =>
      r.course === "main" &&
      suitsDiet(
        r,
        [r.name, ...plannerRecipe.get(r.id)!.ingredients.map((i) => i.ingredient_name)],
        preferences.diet,
      ),
  );
  const { cuisines, wellnessTags } = preferences;
  const filtered = suitable.filter(
    (r) =>
      (cuisines.length === 0 || (r.cuisine && cuisines.includes(r.cuisine))) &&
      (wellnessTags.length === 0 ||
        (r.protein_tag && wellnessTags.includes(r.protein_tag)) ||
        r.tags?.some((t) => wellnessTags.includes(t))),
  );
  // Cuisine and tags can give way when nothing matches. Diet never does.
  const usedFallbackPool = filtered.length === 0 && suitable.length > 0;
  const candidates = (usedFallbackPool ? suitable : filtered).map((r) => plannerRecipe.get(r.id)!);

  const sums = new Map<string, { sum: number; count: number }>();
  for (const { recipe_id, rating } of ratingsResult.data ?? []) {
    const entry = sums.get(recipe_id) ?? { sum: 0, count: 0 };
    sums.set(recipe_id, { sum: entry.sum + Number(rating), count: entry.count + 1 });
  }

  const entries = entriesResult.data ?? [];
  const planned: PlannedMeal[] = entries
    .filter((e) => e.recipe_id && !e.cooked && e.plan_date >= today)
    .map((e) => ({
      date: e.plan_date,
      recipeId: e.recipe_id,
      multiplier: Number(e.batch_multiplier) || 1,
    }));

  return {
    usedFallbackPool,
    recipeById: plannerRecipe,
    filledDates: new Set(
      entries.filter((e) => e.meal_slot === "dinner" && !e.side_of).map((e) => e.plan_date),
    ),
    planning: {
      candidates,
      allRecipes,
      pantry: (pantryResult.data ?? []) as StockItem[],
      planned,
      recentRecipeIds: entries.flatMap((e) => e.recipe_id ?? []),
      ratings: new Map([...sums].map(([id, { sum, count }]) => [id, sum / count])),
      specialDates: preferences.specialDates,
      servings: cleanServings(preferences.servings),
      today,
    },
  };
}

const toProposal = ({ date, recipe, reason }: Pick): PlanProposal => ({
  date,
  recipeId: recipe.id,
  recipeName: recipe.name,
  reason,
});

/**
 * Proposes dinners for the empty days, without saving anything: built-in and
 * saved recipes that suit the diet, favouring food that's already in the
 * pantry and closest to its use-by date.
 */
export async function previewWeekPlan(input: GenerateWeekInput): Promise<PreviewWeekResult> {
  const { household } = await getCurrentHousehold();
  const { planning, filledDates, usedFallbackPool } = await loadPlanningData(household, input);
  const dates = input.dates.filter((d) => !filledDates.has(d) && !input.skipDates.includes(d));

  const proposals = pickDinners({ ...planning, dates }).map(toProposal);
  const proposed = new Set(proposals.map((p) => p.date));
  return {
    proposals,
    unfilledDates: dates.filter((d) => !proposed.has(d)),
    usedFallbackPool,
  };
}

/** Re-picks one day, leaving the week's other proposals and their ingredients alone. */
export async function regenerateDayPick(
  input: PlanPreferences & {
    date: string;
    otherProposals: { date: string; recipeId: string }[];
    /** Recipes already turned down for this day. */
    rejectedRecipeIds: string[];
  },
): Promise<PlanProposal | null> {
  const { household } = await getCurrentHousehold();
  const { planning, recipeById } = await loadPlanningData(household, input);

  const others = input.otherProposals.flatMap(({ date, recipeId }) => {
    const recipe = recipeById.get(recipeId);
    return recipe
      ? [{ date, recipeId, multiplier: planning.servings / (recipe.servings || planning.servings) }]
      : [];
  });
  const [pick] = pickDinners({
    ...planning,
    dates: [input.date],
    planned: [...planning.planned, ...others],
    avoidRecipeIds: [...input.rejectedRecipeIds, ...others.map((o) => o.recipeId)],
  });
  return pick ? toProposal(pick) : null;
}

/**
 * Saves the approved proposals as dinner entries. Re-checks each date is
 * still empty first, in case something changed since the preview.
 */
export async function confirmWeekPlan(
  proposals: { date: string; recipeId: string }[],
  servings: number,
): Promise<ConfirmWeekResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { household } = await getCurrentHousehold();

  if (proposals.length === 0) {
    return { confirmed: [], conflicted: [] };
  }

  const [{ data: existingEntries, error: entriesError }, { data: recipes, error: recipesError }] =
    await Promise.all([
      supabase
        .from("meal_plan_entries")
        .select("plan_date")
        .eq("household_id", household.id)
        .is("side_of", null)
        .eq("meal_slot", "dinner")
        .in(
          "plan_date",
          proposals.map((p) => p.date),
        ),
      supabase
        .from("recipes")
        .select("id, name, servings")
        .in(
          "id",
          proposals.map((p) => p.recipeId),
        ),
    ]);
  if (entriesError) throw new Error(entriesError.message);
  if (recipesError) throw new Error(recipesError.message);
  const filledDates = new Set((existingEntries ?? []).map((e) => e.plan_date));
  const recipeById = new Map((recipes ?? []).map((r) => [r.id, r]));

  const confirmed: ConfirmWeekResult["confirmed"] = [];
  const conflicted: ConfirmWeekResult["conflicted"] = [];
  const inserts = [];
  for (const { date, recipeId } of proposals) {
    const recipe = recipeById.get(recipeId);
    if (filledDates.has(date) || !recipe) {
      conflicted.push({
        date,
        reason: recipe ? "That day already has a dinner planned" : "That recipe has been removed",
      });
      continue;
    }
    const wanted = cleanServings(servings);
    inserts.push({
      household_id: household.id,
      plan_date: date,
      meal_slot: "dinner",
      recipe_id: recipe.id,
      batch_multiplier: wanted / (recipe.servings || wanted),
      created_by: auth.user?.id,
    });
    confirmed.push({ date, recipeName: recipe.name });
  }

  if (inserts.length) {
    const { error: insertError } = await supabase.from("meal_plan_entries").insert(inserts);
    if (insertError) throw new Error(insertError.message);
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");
  revalidatePath("/shopping-list");

  return { confirmed, conflicted };
}
