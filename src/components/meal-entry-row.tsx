"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChefHat, Trash2 } from "lucide-react";
import {
  confirmCooked,
  confirmBatchEntryCooked,
  removeMealPlanEntry,
  restoreMealPlanEntry,
} from "@/lib/actions/planner";
import { Spinner } from "@/components/spinner";
import { RecipeImage } from "@/components/recipe-image";
import { useToast } from "@/components/toast";
import { AddSideForm } from "@/components/add-side-form";
import type { MealPlanEntry, Recipe } from "@/lib/types";

export function MealEntryRow({
  entry,
  photoUrl,
  sides = [],
  sideRecipes = [],
  cookingMachine,
}: {
  entry: MealPlanEntry;
  photoUrl: string | null;
  sides?: MealPlanEntry[];
  sideRecipes?: Recipe[];
  cookingMachine?: string;
}) {
  const [addingSide, setAddingSide] = useState(false);
  // Removed, but the refreshed plan hasn't arrived yet: hide them right away.
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  function setRemoved(id: string, removed: boolean) {
    setRemovedIds((prev) => (removed ? [...prev, id] : prev.filter((r) => r !== id)));
  }

  if (removedIds.includes(entry.id)) return null;

  return (
    <div className="px-4 py-2">
      <EntryLine
        entry={entry}
        photoUrl={photoUrl}
        cookHref={`/planner/cook/${entry.id}`}
        onRemovedChange={(removed) => setRemoved(entry.id, removed)}
      />
      {sides
        .filter((side) => !removedIds.includes(side.id))
        .map((side) => (
          <div key={side.id} className="ml-[4.75rem] mt-1 border-l-2 border-border pl-3">
            <EntryLine
              entry={side}
              isSide
              onRemovedChange={(removed) => setRemoved(side.id, removed)}
            />
          </div>
        ))}
      {addingSide ? (
        <AddSideForm
          date={entry.plan_date}
          mealSlot={entry.meal_slot}
          parentEntryId={entry.id}
          sideRecipes={sideRecipes}
          onDone={() => setAddingSide(false)}
          cookingMachine={cookingMachine}
        />
      ) : (
        sideRecipes.length > 0 && (
          <button
            onClick={() => setAddingSide(true)}
            className="ml-[4.25rem] rounded-full px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-background hover:text-foreground"
          >
            + Add side
          </button>
        )
      )}
    </div>
  );
}

function EntryLine({
  entry,
  photoUrl,
  isSide,
  cookHref,
  onRemovedChange,
}: {
  entry: MealPlanEntry;
  photoUrl?: string | null;
  isSide?: boolean;
  cookHref?: string;
  onRemovedChange: (removed: boolean) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [action, setAction] = useState<"cook" | "remove" | null>(null);
  const showToast = useToast();
  const isBatch = !!entry.batch_id;
  const name = (isBatch ? entry.batch?.recipe_name : entry.recipes?.name) ?? "meal";

  async function remove() {
    try {
      const removed = await removeMealPlanEntry(entry.id);
      onRemovedChange(true);
      // Already gone, e.g. removed on someone else's phone: nothing to undo.
      if (removed.entries.length === 0) return;
      // The toast outlives this row, so the undo has to live in the toast.
      showToast(`Removed ${name}`, "success", {
        label: "Undo",
        run: async () => {
          try {
            await restoreMealPlanEntry(removed);
            onRemovedChange(false);
            showToast(`${name} is back in your plan`);
          } catch {
            showToast(`Couldn't put ${name} back. Please add it again.`, "error");
          }
        },
      });
    } catch {
      showToast(`Couldn't remove ${name}. Please try again.`, "error");
    }
  }

  return (
    <div className="flex gap-3 py-1 text-sm">
      {!isSide && (
        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full">
          <RecipeImage
            src={photoUrl}
            name={name}
            fill
            sizes="64px"
            placeholderSize="xs"
            className="object-cover"
          />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {isBatch ? (
          <span className="text-base font-semibold leading-snug">
            {entry.batch?.recipe_name ?? "Batch"}
          </span>
        ) : (
          <Link href={`/recipes/${entry.recipe_id}`} className="text-base font-semibold leading-snug hover:text-brand-dark">
            {entry.recipes?.name}
          </Link>
        )}
        <p className="text-xs text-muted">
          {isSide ? "Side · " : <span className="capitalize">{entry.meal_slot} · </span>}
          {isBatch
            ? `${entry.batch_qty ?? 1} portion${(entry.batch_qty ?? 1) === 1 ? "" : "s"} from batch`
            : `${Math.round(entry.batch_multiplier * (entry.recipes?.servings ?? 1))} servings`}
          {entry.cooked && (
            <span className="text-success"> · {isBatch ? "eaten ✓" : "cooked ✓"}</span>
          )}
        </p>
        <div className="mt-1.5 flex items-center gap-1">
        {!isBatch && cookHref && (
          <Link
            href={cookHref}
            className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              entry.cooked
                ? "-ml-3 text-muted hover:bg-background hover:text-foreground"
                : "bg-brand text-brand-foreground hover:bg-brand-dark"
            }`}
          >
            <ChefHat className="h-3.5 w-3.5" />
            {entry.cooked ? "Cook again" : "Cook"}
          </Link>
        )}
        {!entry.cooked && (
          <button
            disabled={pending}
            onClick={() => {
              setAction("cook");
              startTransition(() =>
                isBatch ? confirmBatchEntryCooked(entry.id) : confirmCooked(entry.id),
              );
            }}
            className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium text-brand-dark transition-colors hover:bg-brand/10 disabled:cursor-wait disabled:opacity-60 ${
              isBatch || !cookHref ? "-ml-2.5" : ""
            }`}
          >
            {pending && action === "cook" ? (
              <Spinner className="h-3.5 w-3.5" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            {pending && action === "cook"
              ? isBatch
                ? "Marking…"
                : "Cooking…"
              : isBatch
                ? "Mark eaten"
                : "Mark cooked"}
          </button>
        )}
        <button
          disabled={pending}
          onClick={() => {
            setAction("remove");
            startTransition(remove);
          }}
          aria-label={`Remove ${name} from plan`}
          title="Remove from plan"
          className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-wait disabled:opacity-60"
        >
          {pending && action === "remove" ? (
            <Spinner className="h-3.5 w-3.5" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </button>
        </div>
      </div>
    </div>
  );
}
