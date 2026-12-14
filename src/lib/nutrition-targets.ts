import type { Region } from "@/lib/types";

export type NutrientKey = "calories" | "protein_g" | "carbs_g" | "fat_g" | "fibre_g";

export const NUTRIENT_LABELS: Record<NutrientKey, string> = {
  calories: "Calories",
  protein_g: "Protein",
  carbs_g: "Carbs",
  fat_g: "Fat",
  fibre_g: "Fibre",
};

export const NUTRIENT_UNITS: Record<NutrientKey, string> = {
  calories: "kcal",
  protein_g: "g",
  carbs_g: "g",
  fat_g: "g",
  fibre_g: "g",
};

/**
 * Recommended DAILY intake per adult, for a single person. "us" uses FDA
 * Daily Values (2,000 kcal diet); "uk" and "unspecified" use UK Reference
 * Intakes — both are adult population-average guidelines, not tailored to
 * any individual's age, sex or activity level.
 */
const DAILY_INTAKE: Record<"uk" | "us", Record<NutrientKey, number>> = {
  uk: { calories: 2000, protein_g: 50, carbs_g: 260, fat_g: 70, fibre_g: 30 },
  us: { calories: 2000, protein_g: 50, carbs_g: 275, fat_g: 78, fibre_g: 28 },
};

export function dailyIntakeFor(region: Region): Record<NutrientKey, number> {
  return DAILY_INTAKE[region === "us" ? "us" : "uk"];
}

export function weeklyIntakeFor(region: Region): Record<NutrientKey, number> {
  const daily = dailyIntakeFor(region);
  return {
    calories: daily.calories * 7,
    protein_g: daily.protein_g * 7,
    carbs_g: daily.carbs_g * 7,
    fat_g: daily.fat_g * 7,
    fibre_g: daily.fibre_g * 7,
  };
}
