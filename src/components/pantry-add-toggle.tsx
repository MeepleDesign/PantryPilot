"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { PantryItemForm } from "@/components/pantry-item-form";
import type { UnitSystem } from "@/lib/units";

/** Keeps the add-item form out of the way until you actually need it, so the pantry list is the first thing you see. */
export function PantryAddToggle({
  unitSystem,
  ingredientOptions = [],
}: {
  unitSystem: UnitSystem;
  ingredientOptions?: string[];
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-6 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface px-4 py-3 text-sm font-medium text-brand-dark hover:bg-background"
      >
        <Plus className="h-4 w-4" />
        Add a pantry item
      </button>
    );
  }

  return (
    <div className="relative mb-6">
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close"
        className="absolute -right-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-sm hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      <PantryItemForm
        unitSystem={unitSystem}
        ingredientOptions={ingredientOptions}
        onDone={() => setOpen(false)}
      />
    </div>
  );
}
