"use client";

import { useEffect, useState } from "react";
import { Search, Archive, Snowflake, Refrigerator, Package, ChevronDown } from "lucide-react";
import { PantryItemRow } from "@/components/pantry-item-form";
import { EmptyState } from "@/components/empty-state";
import { normalizeIngredientName } from "@/lib/ingredient-name";
import type { PantryItem, StorageLocation } from "@/lib/types";
import type { UnitSystem } from "@/lib/units";

const LOCATIONS: StorageLocation[] = ["cupboard", "fridge", "freezer", "other"];

const LOCATION_ICONS: Record<StorageLocation, typeof Archive> = {
  cupboard: Archive,
  fridge: Refrigerator,
  freezer: Snowflake,
  other: Package,
};

const COLLAPSED_STORAGE_KEY = "pantrypilot:pantry-collapsed-sections";

function useCollapsedSections() {
  const [collapsed, setCollapsed] = useState<Partial<Record<StorageLocation, boolean>>>({});

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(COLLAPSED_STORAGE_KEY);
      if (stored) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCollapsed(JSON.parse(stored));
      }
    } catch {
      // ignore
    }
  }, []);

  function toggle(loc: StorageLocation) {
    setCollapsed((prev) => {
      const next = { ...prev, [loc]: !prev[loc] };
      try {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  return { collapsed, toggle };
}

export function PantryItemList({
  items,
  unitSystem,
  keyIngredientNames,
  ingredientOptions = [],
}: {
  items: PantryItem[];
  unitSystem: UnitSystem;
  /** Normalized ingredient names tracked as key ingredients. */
  keyIngredientNames: string[];
  ingredientOptions?: string[];
}) {
  const [query, setQuery] = useState("");
  const { collapsed, toggle } = useCollapsedSections();
  const keySet = new Set(keyIngredientNames);

  const q = query.trim().toLowerCase();
  const isSearching = q.length > 0;
  const filtered = isSearching ? items.filter((i) => i.ingredient_name.toLowerCase().includes(q)) : items;

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border">
        <EmptyState
          icon={Archive}
          title="Your pantry is empty"
          body="Scan a photo or add what you already have above."
        />
      </div>
    );
  }

  return (
    <div>
      <div className="relative mb-4">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your pantry…"
          aria-label="Search pantry"
          className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
        />
      </div>

      {LOCATIONS.map((loc) => {
        const locItems = filtered.filter((i) => i.storage_location === loc);
        if (!locItems.length) return null;
        const Icon = LOCATION_ICONS[loc];
        const isOpen = isSearching || !collapsed[loc];
        return (
          <div key={loc} className="mb-6">
            <button
              type="button"
              onClick={() => toggle(loc)}
              className="mb-2 flex w-full items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-muted hover:text-foreground"
              aria-expanded={isOpen}
            >
              <Icon className="h-4 w-4" />
              {loc}
              <span className="font-normal normal-case text-muted">({locItems.length})</span>
              <ChevronDown
                className={`ml-auto h-4 w-4 transition-transform ${isOpen ? "" : "-rotate-90"}`}
              />
            </button>
            {isOpen && (
              <div className="divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
                {locItems.map((item) => (
                  <PantryItemRow
                    key={item.id}
                    item={item}
                    unitSystem={unitSystem}
                    isKeyIngredient={keySet.has(normalizeIngredientName(item.ingredient_name))}
                    ingredientOptions={ingredientOptions}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}

      {filtered.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">
          No items match &ldquo;{query}&rdquo;.
        </p>
      )}
    </div>
  );
}
