import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { weeklyIntakeFor, type NutrientKey } from "@/lib/nutrition-targets";

const NUTRIENT_KEYS: NutrientKey[] = ["calories", "protein_g", "carbs_g", "fat_g", "fibre_g"];

export type WeeklyNutritionSummary = {
  weekStart: string;
  weekEnd: string;
  householdSize: number;
  totals: Record<NutrientKey, number>;
  /** Per-person weekly totals (totals / householdSize), what's compared against the target. */
  perPerson: Record<NutrientKey, number>;
  target: Record<NutrientKey, number>;
  cookedMealCount: number;
  /** Cooked meals this week whose recipe has no nutrition info, so they're missing from totals. */
  untrackedMealCount: number;
};

function mondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getWeeklyNutritionSummary(): Promise<WeeklyNutritionSummary> {
  const { household } = await getCurrentHousehold();
  const supabase = await createClient();

  const weekStartDate = mondayOf(new Date());
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekEndDate.getDate() + 6);
  const weekStart = isoDate(weekStartDate);
  const weekEnd = isoDate(weekEndDate);

  const { data: entries, error } = await supabase
    .from("meal_plan_entries")
    .select(
      "batch_multiplier, recipes(name, servings, calories, protein_g, carbs_g, fat_g, fibre_g)",
    )
    .eq("household_id", household.id)
    .eq("cooked", true)
    .gte("plan_date", weekStart)
    .lte("plan_date", weekEnd);
  if (error) throw new Error(error.message);

  const totals: Record<NutrientKey, number> = {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fibre_g: 0,
  };
  let cookedMealCount = 0;
  let untrackedMealCount = 0;

  type EntryRecipe = {
    name: string;
    servings: number;
    calories: number | null;
    protein_g: number | null;
    carbs_g: number | null;
    fat_g: number | null;
    fibre_g: number | null;
  };
  type EntryRow = {
    batch_multiplier: number;
    recipes: EntryRecipe | EntryRecipe[] | null;
  };

  for (const entry of (entries as unknown as EntryRow[] | null) ?? []) {
    const recipe = Array.isArray(entry.recipes) ? entry.recipes[0] : entry.recipes;
    if (!recipe) continue;
    cookedMealCount += 1;

    const hasNutrition = NUTRIENT_KEYS.some((k) => recipe[k] != null);
    if (!hasNutrition) {
      untrackedMealCount += 1;
      continue;
    }

    const servingsMade = Number(entry.batch_multiplier) * recipe.servings;
    for (const key of NUTRIENT_KEYS) {
      const perServing = recipe[key];
      if (perServing != null) {
        totals[key] += perServing * servingsMade;
      }
    }
  }

  const householdSize = Math.max(1, household.household_size);
  const perPerson: Record<NutrientKey, number> = {
    calories: totals.calories / householdSize,
    protein_g: totals.protein_g / householdSize,
    carbs_g: totals.carbs_g / householdSize,
    fat_g: totals.fat_g / householdSize,
    fibre_g: totals.fibre_g / householdSize,
  };

  return {
    weekStart,
    weekEnd,
    householdSize,
    totals,
    perPerson,
    target: weeklyIntakeFor(household.region),
    cookedMealCount,
    untrackedMealCount,
  };
}
