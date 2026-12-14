import { Info } from "lucide-react";
import { NUTRIENT_LABELS, NUTRIENT_UNITS, type NutrientKey } from "@/lib/nutrition-targets";
import type { WeeklyNutritionSummary } from "@/lib/actions/nutrition";

const ORDER: NutrientKey[] = ["calories", "protein_g", "carbs_g", "fat_g", "fibre_g"];

function round(n: number): number {
  return Math.round(n);
}

export function NutritionSummary({ summary }: { summary: WeeklyNutritionSummary }) {
  const { perPerson, target, cookedMealCount, untrackedMealCount, householdSize } = summary;

  if (cookedMealCount === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
        Nothing marked cooked yet this week — mark meals as cooked from the Planner and your
        weekly nutrition will show up here.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Based on {cookedMealCount} cooked meal{cookedMealCount === 1 ? "" : "s"} this week, split
        across {householdSize} {householdSize === 1 ? "person" : "people"} — compared against a
        standard adult weekly reference intake, not a personal target.
      </p>
      {untrackedMealCount > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-warn/40 bg-warn/5 px-3 py-2 text-xs text-warn">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {untrackedMealCount} cooked meal{untrackedMealCount === 1 ? "" : "s"} this week{" "}
            {untrackedMealCount === 1 ? "has" : "have"} no nutrition info on its recipe, so{" "}
            {untrackedMealCount === 1 ? "it's" : "they're"} missing from these totals. Add
            nutrition to those recipes (or estimate it with AI) for a more complete picture.
          </span>
        </div>
      )}
      <div className="space-y-3">
        {ORDER.map((key) => {
          const value = perPerson[key];
          const goal = target[key];
          const pct = goal > 0 ? Math.min(150, (value / goal) * 100) : 0;
          const over = value > goal;
          return (
            <div key={key}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span className="font-medium">{NUTRIENT_LABELS[key]}</span>
                <span className="text-muted">
                  {round(value)} / {round(goal)} {NUTRIENT_UNITS[key]} per person
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full rounded-full ${over ? "bg-warn" : "bg-brand"}`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
