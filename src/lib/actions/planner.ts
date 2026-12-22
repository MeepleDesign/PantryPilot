"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { revalidatePath } from "next/cache";
import { normaliseIngredient as normalise } from "@/lib/ingredient-match";
import { todayIsoForRegion } from "@/lib/local-date";
import type { MealSlot } from "@/lib/types";

function currentMealSlot(): MealSlot {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 17) return "lunch";
  return "dinner";
}

/**
 * Cook a recipe right now, without adding it to the planner first — creates
 * a same-day meal plan entry (today's date, a sensible slot guessed from
 * the time of day) so the existing cook view, ingredient scaling, pantry
 * deduction, and batch logging all just work, and returns its id to
 * navigate straight there.
 */
export async function startImpromptuCook(recipeId: string): Promise<string> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { household } = await getCurrentHousehold();

  const { data: entry, error } = await supabase
    .from("meal_plan_entries")
    .insert({
      household_id: household.id,
      plan_date: todayIsoForRegion(household.region),
      meal_slot: currentMealSlot(),
      recipe_id: recipeId,
      batch_multiplier: 1,
      created_by: auth.user?.id,
    })
    .select("id")
    .single();
  if (error || !entry) throw new Error(error?.message ?? "Could not start cooking.");

  revalidatePath("/planner");
  revalidatePath("/dashboard");
  return entry.id;
}

export async function addMealPlanEntry(input: {
  plan_date: string;
  meal_slot: MealSlot;
  recipe_id: string;
  batch_multiplier: number;
  side_of?: string | null;
}) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { household } = await getCurrentHousehold();

  const { error } = await supabase.from("meal_plan_entries").insert({
    household_id: household.id,
    plan_date: input.plan_date,
    meal_slot: input.meal_slot,
    recipe_id: input.recipe_id,
    batch_multiplier: input.batch_multiplier,
    side_of: input.side_of ?? null,
    created_by: auth.user?.id,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/planner");
  revalidatePath("/dashboard");
  revalidatePath("/shopping-list");
}

export async function addBatchMealPlanEntry(input: {
  plan_date: string;
  meal_slot: MealSlot;
  batch_id: string;
  batch_qty: number;
}) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { household } = await getCurrentHousehold();

  const { error } = await supabase.from("meal_plan_entries").insert({
    household_id: household.id,
    plan_date: input.plan_date,
    meal_slot: input.meal_slot,
    recipe_id: null,
    batch_multiplier: 1,
    batch_id: input.batch_id,
    batch_qty: Math.max(1, input.batch_qty),
    created_by: auth.user?.id,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/planner");
  revalidatePath("/dashboard");
}

/**
 * Mark a planner entry that references a stored batch (rather than a
 * recipe) as eaten, deducting the planned quantity from that batch.
 */
export async function confirmBatchEntryCooked(entryId: string) {
  const supabase = await createClient();

  const { data: entry, error: entryError } = await supabase
    .from("meal_plan_entries")
    .select("batch_id, batch_qty")
    .eq("id", entryId)
    .single();
  if (entryError || !entry || !entry.batch_id) {
    throw new Error(entryError?.message ?? "Entry not found");
  }

  const { data: batch, error: batchError } = await supabase
    .from("meal_batches")
    .select("portions_remaining")
    .eq("id", entry.batch_id)
    .single();
  if (batchError || !batch) throw new Error(batchError?.message ?? "Batch not found");

  const deduct = Math.min(batch.portions_remaining, entry.batch_qty ?? 1);
  const { error: updateBatchError } = await supabase
    .from("meal_batches")
    .update({ portions_remaining: batch.portions_remaining - deduct })
    .eq("id", entry.batch_id);
  if (updateBatchError) throw new Error(updateBatchError.message);

  const { error: updateEntryError } = await supabase
    .from("meal_plan_entries")
    .update({ cooked: true, cooked_at: new Date().toISOString() })
    .eq("id", entryId);
  if (updateEntryError) throw new Error(updateEntryError.message);

  revalidatePath("/planner");
  revalidatePath("/batches");
  revalidatePath("/dashboard");
}

export async function updateMealPlanBatch(id: string, batch_multiplier: number) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("meal_plan_entries")
    .update({ batch_multiplier })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/planner");
  revalidatePath("/shopping-list");
}

type RemovedEntryRow = {
  id: string;
  plan_date: string;
  meal_slot: MealSlot;
  recipe_id: string | null;
  batch_multiplier: number;
  cooked: boolean;
  cooked_at: string | null;
  created_by: string | null;
  side_of: string | null;
  batch_id: string | null;
  batch_qty: number | null;
};

/** Everything needed to put a removed planner entry back. */
export type RemovedMealPlanEntry = {
  entries: RemovedEntryRow[];
  batchLinks: { batchId: string; entryId: string }[];
};

/**
 * Remove an entry from the plan. The database also deletes its sides and
 * unlinks any batch logged from it, so both are returned for
 * restoreMealPlanEntry to undo.
 */
export async function removeMealPlanEntry(id: string): Promise<RemovedMealPlanEntry> {
  const supabase = await createClient();
  const { household } = await getCurrentHousehold();
  const columns =
    "id, plan_date, meal_slot, recipe_id, batch_multiplier, cooked, cooked_at, created_by, side_of, batch_id, batch_qty";

  const [main, sides] = await Promise.all([
    supabase.from("meal_plan_entries").select(columns).eq("household_id", household.id).eq("id", id),
    supabase
      .from("meal_plan_entries")
      .select(columns)
      .eq("household_id", household.id)
      .eq("side_of", id),
  ]);
  const readError = main.error ?? sides.error;
  if (readError) throw new Error(readError.message);
  const entries = [...(main.data ?? []), ...(sides.data ?? [])] as RemovedEntryRow[];

  const { data: batches, error: batchError } = await supabase
    .from("meal_batches")
    .select("id, meal_plan_entry_id")
    .eq("household_id", household.id)
    .in("meal_plan_entry_id", [id, ...entries.map((e) => e.id)]);
  if (batchError) throw new Error(batchError.message);

  const { error } = await supabase
    .from("meal_plan_entries")
    .delete()
    .eq("household_id", household.id)
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/planner");
  revalidatePath("/dashboard");
  revalidatePath("/shopping-list");
  return {
    entries,
    batchLinks: (batches ?? []).map((b) => ({ batchId: b.id, entryId: b.meal_plan_entry_id })),
  };
}

/** Undo removeMealPlanEntry. */
export async function restoreMealPlanEntry(removed: RemovedMealPlanEntry) {
  const supabase = await createClient();
  const { household } = await getCurrentHousehold();

  // Columns are listed one by one because `removed` comes from the browser;
  // the household is always the signed-in one.
  const { error } = await supabase.from("meal_plan_entries").insert(
    removed.entries.map((e) => ({
      id: e.id,
      household_id: household.id,
      plan_date: e.plan_date,
      meal_slot: e.meal_slot,
      recipe_id: e.recipe_id,
      batch_multiplier: e.batch_multiplier,
      cooked: e.cooked,
      cooked_at: e.cooked_at,
      created_by: e.created_by,
      side_of: e.side_of,
      batch_id: e.batch_id,
      batch_qty: e.batch_qty,
    })),
  );
  if (error) throw new Error(error.message);

  for (const link of removed.batchLinks) {
    const { error: linkError } = await supabase
      .from("meal_batches")
      .update({ meal_plan_entry_id: link.entryId })
      .eq("household_id", household.id)
      .eq("id", link.batchId);
    if (linkError) throw new Error(linkError.message);
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");
  revalidatePath("/shopping-list");
}

/**
 * Mark a planned meal as cooked and deduct its scaled ingredients from
 * pantry stock, only where ingredient name + unit match reliably.
 */
export async function confirmCooked(entryId: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { household } = await getCurrentHousehold();

  const { data: entry, error: entryError } = await supabase
    .from("meal_plan_entries")
    .select("*, recipes(servings, name)")
    .eq("id", entryId)
    .single();
  if (entryError || !entry) throw new Error(entryError?.message ?? "Entry not found");

  const { data: recipeIngredients, error: riError } = await supabase
    .from("recipe_ingredients")
    .select("*")
    .eq("recipe_id", entry.recipe_id);
  if (riError) throw new Error(riError.message);

  const { data: pantryItems, error: pantryError } = await supabase
    .from("pantry_items")
    .select("*")
    .eq("household_id", household.id);
  if (pantryError) throw new Error(pantryError.message);

  for (const ri of recipeIngredients ?? []) {
    if (ri.quantity == null || !ri.unit) continue;
    const neededQty = ri.quantity * Number(entry.batch_multiplier);
    const matches = (pantryItems ?? []).filter(
      (p) =>
        normalise(p.ingredient_name) === normalise(ri.ingredient_name) &&
        p.unit &&
        normalise(p.unit) === normalise(ri.unit),
    );
    let remaining = neededQty;
    for (const match of matches) {
      if (remaining <= 0) break;
      const deduct = Math.min(match.quantity, remaining);
      remaining -= deduct;
      const newQty = match.quantity - deduct;

      await supabase
        .from("pantry_items")
        .update({ quantity: newQty, updated_at: new Date().toISOString() })
        .eq("id", match.id);

      await supabase.from("pantry_stock_history").insert({
        household_id: household.id,
        pantry_item_id: match.id,
        ingredient_name: match.ingredient_name,
        change_type: "consume",
        quantity_delta: -deduct,
        unit: match.unit,
        reason: `Cooked: ${entry.recipes?.name ?? "recipe"}`,
        created_by: auth.user?.id,
      });
    }
  }

  const { error: updateError } = await supabase
    .from("meal_plan_entries")
    .update({ cooked: true, cooked_at: new Date().toISOString() })
    .eq("id", entryId);
  if (updateError) throw new Error(updateError.message);

  revalidatePath("/planner");
  revalidatePath("/pantry");
  revalidatePath("/dashboard");
}

/**
 * Mark a planned meal as cooked by eating from an existing batch, instead
 * of cooking fresh — deducts portions from that batch rather than pantry
 * ingredients.
 */
export async function confirmCookedFromBatch(entryId: string, batchId: string, qty: number) {
  const supabase = await createClient();

  const { data: batch, error: fetchError } = await supabase
    .from("meal_batches")
    .select("portions_remaining")
    .eq("id", batchId)
    .single();
  if (fetchError || !batch) throw new Error(fetchError?.message ?? "Batch not found");

  const deduct = Math.min(batch.portions_remaining, Math.max(1, qty));
  const { error: batchError } = await supabase
    .from("meal_batches")
    .update({ portions_remaining: batch.portions_remaining - deduct })
    .eq("id", batchId);
  if (batchError) throw new Error(batchError.message);

  const { error: updateError } = await supabase
    .from("meal_plan_entries")
    .update({ cooked: true, cooked_at: new Date().toISOString() })
    .eq("id", entryId);
  if (updateError) throw new Error(updateError.message);

  revalidatePath("/planner");
  revalidatePath("/batches");
  revalidatePath("/dashboard");
}
