"use client";

import { useState, useTransition } from "react";
import { addMealPlanEntry } from "@/lib/actions/planner";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/spinner";
import {
  isMulticookerRecipe,
  machineHasCapacityLimit,
  maxServingsForMachine,
} from "@/lib/cooking-machine";
import type { MealSlot } from "@/lib/types";

const SERVING_OPTIONS = Array.from({ length: 15 }, (_, i) => i + 1);
const DEFAULT_SERVINGS = 2;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function AddToPlanForm({
  recipeId,
  baseServings,
  tags = [],
  cookingMachine,
}: {
  recipeId: string;
  baseServings: number;
  tags?: string[];
  cookingMachine?: string;
}) {
  const [pending, startTransition] = useTransition();
  const showToast = useToast();
  const [servings, setServings] = useState(DEFAULT_SERVINGS);
  const maxServings = maxServingsForMachine(cookingMachine);
  const overCapacity =
    isMulticookerRecipe(tags) && machineHasCapacityLimit(cookingMachine) && servings > maxServings;

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      action={(formData) => {
        startTransition(async () => {
          try {
            await addMealPlanEntry({
              recipe_id: recipeId,
              plan_date: String(formData.get("plan_date")),
              meal_slot: String(formData.get("meal_slot")) as MealSlot,
              batch_multiplier: servings / (baseServings || 1),
            });
            showToast("Added to your plan");
          } catch {
            showToast("Couldn't add to your plan. Try again.", "error");
          }
        });
      }}
    >
      <label className="min-w-0 basis-full text-xs sm:flex-1 sm:basis-0">
        <span className="mb-1 block text-muted">Date</span>
        <input
          type="date"
          name="plan_date"
          defaultValue={todayIso()}
          required
          className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        />
      </label>
      <label className="min-w-0 flex-1 text-xs">
        <span className="mb-1 block text-muted">Meal</span>
        <select
          name="meal_slot"
          defaultValue="dinner"
          className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        >
          <option value="breakfast">Breakfast</option>
          <option value="lunch">Lunch</option>
          <option value="dinner">Dinner</option>
          <option value="snack">Snack</option>
        </select>
      </label>
      <label className="min-w-0 flex-1 text-xs">
        <span className="mb-1 block text-muted">Servings</span>
        <select
          value={servings}
          onChange={(e) => setServings(Number(e.target.value))}
          className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        >
          {SERVING_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s} servings
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand/30 bg-brand/10 px-3 py-2 text-sm font-medium text-brand-dark transition-colors hover:bg-brand/20 disabled:cursor-wait disabled:opacity-60"
      >
        {pending && <Spinner className="h-4 w-4" />}
        {pending ? "Adding…" : "Add to plan"}
      </button>
      {overCapacity && (
        <p className="w-full text-xs text-warn">
          ⚠ {servings} servings may exceed the {cookingMachine}&apos;s bowl capacity (
          {maxServings} max recommended).
        </p>
      )}
    </form>
  );
}
