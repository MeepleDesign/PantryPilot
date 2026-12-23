import { CalendarDays } from "lucide-react";
import { getCurrentHousehold } from "@/lib/current-household";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { MealEntryRow } from "@/components/meal-entry-row";
import { QuickAddMealForm } from "@/components/quick-add-meal-form";
import { GenerateWeekForm } from "@/components/generate-week-form";
import { PROTEIN_TAGS } from "@/lib/taxonomies";
import { loadRecipePhotos } from "@/lib/recipe-photos";
import { todayIsoForRegion } from "@/lib/local-date";
import { MEAL_SLOT_ORDER, type MealPlanEntry, type Recipe, type Region } from "@/lib/types";

function dateRange(days: number, region: Region | null | undefined) {
  const todayStr = todayIsoForRegion(region);
  const [y, m, d] = todayStr.split("-").map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d, 12));
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(anchor);
    day.setUTCDate(day.getUTCDate() + i);
    dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
}

export default async function PlannerPage() {
  const { household, profile } = await getCurrentHousehold();
  const supabase = await createClient();

  const dates = dateRange(7, household.region);

  const { data: entries, error } = await supabase
    .from("meal_plan_entries")
    .select(
      "*, recipes(name, servings, course), batch:meal_batches!meal_plan_entries_batch_id_fkey(recipe_name, recipe_id, portions_remaining)",
    )
    .eq("household_id", household.id)
    .gte("plan_date", dates[0])
    .lte("plan_date", dates[dates.length - 1])
    .order("plan_date");
  if (error) throw new Error(error.message);

  const { data: recipes, error: recipesError } = await supabase
    .from("recipes")
    .select("*")
    .or(`household_id.is.null,household_id.eq.${household.id}`)
    .order("name");
  if (recipesError) throw new Error(recipesError.message);

  const { data: availableBatches, error: batchesError } = await supabase
    .from("meal_batches")
    .select("id, recipe_name, portions_remaining, storage_location")
    .eq("household_id", household.id)
    .gt("portions_remaining", 0)
    .order("recipe_name");
  if (batchesError) throw new Error(batchesError.message);

  // Photos by recipe, including the recipe a batch was cooked from.
  const withPhoto = await loadRecipePhotos(household.id);
  const photoById = new Map(
    ((recipes as Recipe[] | null) ?? []).map((r) => [r.id, withPhoto(r, r.id).image_url]),
  );
  const sideRecipes = (recipes ?? []).filter((r) => r.course === "side");

  const cuisineOptions = Array.from(
    new Set((recipes ?? []).map((r) => r.cuisine).filter((c): c is string => !!c)),
  ).sort();
  const wellnessTagOptions = Array.from(
    new Set([
      ...PROTEIN_TAGS,
      ...(recipes ?? []).flatMap((r) => r.tags ?? []),
    ]),
  ).sort();

  const dateOptions = dates.map((date) => ({
    date,
    label: new Date(date).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "short",
    }),
  }));

  return (
    <div>
      <PageHeader icon={CalendarDays} title="Meal planner" description="Next 7 days" />

      <GenerateWeekForm
        dates={dateOptions}
        cuisineOptions={cuisineOptions}
        wellnessTagOptions={wellnessTagOptions}
        defaultDiet={profile.dietary_preference ?? ""}
        // A household of 1 is usually just the starting value, never changed.
        defaultServings={household.household_size > 1 ? household.household_size : 2}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {dates.map((date, dayIndex) => {
          const dayEntries = (entries as MealPlanEntry[] | null)?.filter(
            (e) => e.plan_date === date,
          );
          const mains = (dayEntries ?? [])
            .filter((e) => !e.side_of)
            .sort(
              (a, b) =>
                MEAL_SLOT_ORDER.indexOf(a.meal_slot) - MEAL_SLOT_ORDER.indexOf(b.meal_slot),
            );
          const sidesByParent = new Map<string, MealPlanEntry[]>();
          for (const e of dayEntries ?? []) {
            if (!e.side_of) continue;
            const list = sidesByParent.get(e.side_of) ?? [];
            list.push(e);
            sidesByParent.set(e.side_of, list);
          }
          const d = new Date(date);
          const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
          const dayNum = d.toLocaleDateString("en-GB", { day: "numeric" });
          const month = d.toLocaleDateString("en-GB", { month: "short" });
          const isToday = dayIndex === 0;
          const relative = isToday ? "Today" : dayIndex === 1 ? "Tomorrow" : null;
          return (
            <div
              key={date}
              className={`animate-fade-in-up overflow-hidden rounded-3xl ${
                isToday ? "on-deep" : "bg-brand/10"
              }`}
            >
              <div className="flex items-baseline gap-2 px-4 pb-1 pt-4">
                <h2 className="text-xl font-bold tracking-tight">{relative ?? weekday}</h2>
                <span className="text-sm text-muted">
                  {relative ? `${weekday} ` : ""}
                  {dayNum} {month}
                </span>
                {mains.length === 0 && (
                  <span className="ml-auto text-sm text-muted">Nothing planned</span>
                )}
              </div>
              {mains.length > 0 && (
                <div>
                  {mains.map((entry) => (
                    <MealEntryRow
                      key={entry.id}
                      entry={entry}
                      photoUrl={
                        photoById.get(entry.recipe_id ?? entry.batch?.recipe_id ?? "") ?? null
                      }
                      sides={sidesByParent.get(entry.id) ?? []}
                      sideRecipes={sideRecipes}
                      cookingMachine={household.cooking_machine}
                    />
                  ))}
                </div>
              )}
              <div>
                <QuickAddMealForm
                  date={date}
                  recipes={recipes ?? []}
                  batches={availableBatches ?? []}
                  cookingMachine={household.cooking_machine}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
