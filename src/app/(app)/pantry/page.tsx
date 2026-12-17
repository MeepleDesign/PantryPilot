import { AlertTriangle } from "lucide-react";
import { getCurrentHousehold } from "@/lib/current-household";
import { createClient } from "@/lib/supabase/server";
import { isPro } from "@/lib/plan";
import { PantryAddToggle } from "@/components/pantry-add-toggle";
import { PantryItemList } from "@/components/pantry-item-list";
import { PantryPhotoSection } from "@/components/pantry-photo-section";
import { KeyIngredientsSection } from "@/components/key-ingredients-section";
import { getKeyIngredientStatuses } from "@/lib/actions/key-ingredients";
import { getLearnedRecipeOptions } from "@/lib/actions/recipe-options";
import { normalizeIngredientName } from "@/lib/ingredient-name";
import { expiryStatus } from "@/lib/expiry";
import { formatShortDate } from "@/lib/format-date";
import type { PantryItem } from "@/lib/types";
import type { UnitSystem } from "@/lib/units";

export default async function PantryPage() {
  const { household, profile } = await getCurrentHousehold();
  const supabase = await createClient();
  const unitSystem: UnitSystem = profile.units === "imperial" ? "imperial" : "metric";

  const { data: items, error } = await supabase
    .from("pantry_items")
    .select("*")
    .eq("household_id", household.id)
    .order("ingredient_name");
  if (error) throw new Error(error.message);

  const pantryItems = (items as PantryItem[] | null) ?? [];

  const keyIngredients = await getKeyIngredientStatuses();
  const keyIngredientNames = [...new Set(keyIngredients.map((k) => normalizeIngredientName(k.ingredient_name)))];

  const { ingredientOptions } = await getLearnedRecipeOptions(household.id);

  const pantryOptions = Array.from(new Map(pantryItems.map((i) => [i.ingredient_name, i.unit])).entries())
    .map(([name, unit]) => ({ name, unit }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const byExpiry = (a: PantryItem, b: PantryItem) =>
    (a.expiry_date ?? "").localeCompare(b.expiry_date ?? "");
  const expiredItems = pantryItems.filter((i) => expiryStatus(i.expiry_date) === "expired").sort(byExpiry);
  const soonItems = pantryItems.filter((i) => expiryStatus(i.expiry_date) === "soon").sort(byExpiry);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Pantry</h1>
          <p className="text-sm text-muted">{pantryItems.length} items tracked</p>
        </div>
      </div>

      {(expiredItems.length > 0 || soonItems.length > 0) && (
        <div className="mb-6 rounded-xl border border-warn/40 bg-warn/5 p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-warn">
            <AlertTriangle className="h-4 w-4" />
            {expiredItems.length + soonItems.length} item
            {expiredItems.length + soonItems.length === 1 ? "" : "s"} need attention
          </h2>
          <ul className="space-y-1 text-sm">
            {expiredItems.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">{p.ingredient_name}</span>
                <span className="shrink-0 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
                  Expired {formatShortDate(p.expiry_date)}
                </span>
              </li>
            ))}
            {soonItems.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">{p.ingredient_name}</span>
                <span className="shrink-0 rounded-full bg-warn/10 px-2 py-0.5 text-xs font-medium text-warn">
                  Use by {formatShortDate(p.expiry_date)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <PantryPhotoSection unitSystem={unitSystem} isPro={isPro(household)} />

      <div className="mt-2">
        <PantryAddToggle unitSystem={unitSystem} ingredientOptions={ingredientOptions} />
      </div>

      <KeyIngredientsSection
        items={keyIngredients}
        unitSystem={unitSystem}
        pantryOptions={pantryOptions}
      />

      <PantryItemList
        items={pantryItems}
        unitSystem={unitSystem}
        keyIngredientNames={keyIngredientNames}
        ingredientOptions={ingredientOptions}
      />
    </div>
  );
}
