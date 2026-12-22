"use client";

import { useState, useTransition } from "react";
import { Globe, PartyPopper, RefreshCw, Search, ShoppingBasket, X } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import {
  regenerateShoppingList,
  toggleShoppingItem,
  removeShoppingItem,
  addManualShoppingItem,
  clearTickedItems,
  resetShoppingList,
} from "@/lib/actions/shopping-list";
import { Spinner } from "@/components/spinner";
import { UnitSelect } from "@/components/unit-select";
import { buildItemUrl, hasDirectSearch, type UsualProduct } from "@/lib/supermarket-links";
import { groupByAisle } from "@/lib/aisles";
import { formatMoney } from "@/lib/currency";
import type { UnitSystem } from "@/lib/units";
import type { ShoppingListItem, Region } from "@/lib/types";

export function RegenerateButton() {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => regenerateShoppingList())}
      className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-background disabled:cursor-wait disabled:opacity-60 sm:px-4"
    >
      {pending ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
      {pending ? (
        "Updating…"
      ) : (
        <>
          <span className="sm:hidden">Update</span>
          <span className="hidden sm:inline">Update from plan</span>
        </>
      )}
    </button>
  );
}

export function ResetButton() {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Delete everything on the list?</span>
        <button
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await resetShoppingList();
              setConfirming(false);
            });
          }}
          className="flex items-center gap-1.5 rounded-lg bg-danger px-3 py-1.5 font-medium text-danger-foreground disabled:cursor-wait disabled:opacity-60"
        >
          {pending && <Spinner className="h-4 w-4" />}
          {pending ? "Resetting…" : "Yes, delete all"}
        </button>
        <button
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="rounded-lg border border-border px-3 py-1.5 font-medium"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-danger shadow-sm transition-colors hover:bg-background sm:px-4"
    >
      <X className="h-4 w-4" />
      Reset
    </button>
  );
}

export function ClearTickedButton() {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => clearTickedItems())}
      className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground disabled:cursor-wait disabled:opacity-60"
    >
      {pending && <Spinner className="h-3.5 w-3.5" />}
      Clear ticked
    </button>
  );
}

export function ShoppingListRow({
  item,
  supermarketName,
  knownPrice,
  usual,
  region,
  onTickedChange,
}: {
  item: ShoppingListItem;
  supermarketName: string | null;
  knownPrice?: { price: number; updated_at: string } | null;
  usual?: UsualProduct | null;
  region: Region;
  onTickedChange?: (id: string, ticked: boolean) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [ticked, setTicked] = useState(item.ticked);
  const [removing, startRemoving] = useTransition();

  return (
    <label
      className={`animate-fade-in-up flex cursor-pointer items-center gap-3 px-4 py-3 text-sm transition-colors duration-200 hover:bg-background/60 ${
        ticked ? "bg-background/60" : ""
      }`}
    >
      <input
        type="checkbox"
        checked={ticked}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setTicked(next);
          onTickedChange?.(item.id, next);
          startTransition(() => toggleShoppingItem(item.id, next));
        }}
        className="h-5 w-5 shrink-0 accent-brand transition-transform duration-150 active:scale-90"
      />
      <span
        className={`flex-1 transition-all duration-300 ${
          ticked ? "text-muted line-through opacity-60" : "opacity-100"
        }`}
      >
        {item.ingredient_name}
        {usual && <span className="block text-xs text-muted">Usual: {usual.name}</span>}
      </span>
      <span className="tabular-nums text-muted">
        {item.to_buy_qty} {item.unit ?? ""}
      </span>
      {item.pantry_qty > 0 && (
        <span className="text-xs text-success">have {item.pantry_qty}</span>
      )}
      {knownPrice && (
        <span className="text-xs text-muted" title={`Last priced ${new Date(knownPrice.updated_at).toLocaleDateString()}`}>
          est. {formatMoney(knownPrice.price, region)}
        </span>
      )}
      <a
        href={buildItemUrl(supermarketName, item.ingredient_name, usual)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        title={
          usual?.url
            ? `Open ${usual.name}`
            : hasDirectSearch(supermarketName)
            ? `Search for this on ${supermarketName}`
            : supermarketName
              ? `No direct search for ${supermarketName} — opens a general web search instead`
              : "Search for this online"
        }
        aria-label={`Search for ${item.ingredient_name} online`}
        className="-m-1.5 rounded-md p-1.5 text-muted transition-colors hover:bg-brand/10 hover:text-brand print:hidden"
      >
        {hasDirectSearch(supermarketName) ? (
          <Search className="h-4 w-4" />
        ) : (
          <Globe className="h-4 w-4" />
        )}
      </a>
      <button
        disabled={pending || removing}
        onClick={() => startRemoving(() => removeShoppingItem(item.id))}
        aria-label={`Remove ${item.ingredient_name}`}
        className="-m-1.5 rounded-md p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger print:hidden"
      >
        {removing ? <Spinner className="h-4 w-4" /> : <X className="h-4 w-4" />}
      </button>
    </label>
  );
}

export function AddManualItemForm({ unitSystem }: { unitSystem: UnitSystem }) {
  const [pending, startTransition] = useTransition();
  const [unit, setUnit] = useState("");
  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          await addManualShoppingItem({
            ingredient_name: String(formData.get("ingredient_name")),
            unit: unit || null,
            quantity: Number(formData.get("quantity")) || 1,
          });
          setUnit("");
        });
      }}
      className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-3 shadow-sm"
    >
      <input
        name="ingredient_name"
        placeholder="Add an item…"
        aria-label="Item name"
        required
        className="min-w-[140px] flex-1 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
      />
      <input
        name="quantity"
        aria-label="Quantity"
        type="number"
        step="any"
        defaultValue={1}
        className="w-20 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
      />
      <UnitSelect
        value={unit}
        onChange={setUnit}
        unitSystem={unitSystem}
        className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
      />
      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-brand-foreground disabled:cursor-wait disabled:opacity-60"
      >
        {pending && <Spinner className="h-3.5 w-3.5" />}
        Add
      </button>
    </form>
  );
}

type KnownPrice = { price: number; updated_at: string };

/**
 * Splits the list into "still to get" and "in the trolley", with a progress
 * bar. Tick state is tracked here so items move between groups immediately.
 */
export function ShoppingListGroups({
  items,
  supermarketName,
  prices,
  usuals,
  region,
}: {
  items: ShoppingListItem[];
  supermarketName: string | null;
  prices: Record<string, KnownPrice | null>;
  usuals: Record<string, UsualProduct | null>;
  region: Region;
}) {
  const [tickedIds, setTickedIds] = useState(
    () => new Set(items.filter((i) => i.ticked).map((i) => i.id)),
  );
  const onTickedChange = (id: string, next: boolean) =>
    setTickedIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(id);
      else copy.delete(id);
      return copy;
    });

  const remaining = items.filter((i) => !tickedIds.has(i.id));
  const inTrolley = items.filter((i) => tickedIds.has(i.id));
  const row = (item: ShoppingListItem) => (
    <ShoppingListRow
      key={item.id}
      item={{ ...item, ticked: tickedIds.has(item.id) }}
      supermarketName={supermarketName}
      knownPrice={prices[item.id] ?? null}
      usual={usuals[item.id] ?? null}
      region={region}
      onTickedChange={onTickedChange}
    />
  );

  return (
    <>
      <div className="mb-3 flex items-center gap-3 print:hidden">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-border/70"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={inTrolley.length}
          aria-label="Shopping progress"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-500"
            style={{ width: `${(inTrolley.length / items.length) * 100}%` }}
          />
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-muted">
          {inTrolley.length} of {items.length} in the trolley
        </span>
      </div>

      {remaining.length > 0 ? (
        <div className="mb-6 overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          {groupByAisle(remaining).map(({ aisle, items: aisleItems }) => (
            <section key={aisle} aria-label={aisle} className="border-b border-border last:border-b-0">
              <h2 className="bg-background/70 px-4 py-1.5 text-xs font-semibold text-muted">
                {aisle}
              </h2>
              <div className="divide-y divide-border">{aisleItems.map(row)}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mb-6 rounded-xl border border-dashed border-brand/40 bg-brand/5">
          <EmptyState
            icon={PartyPopper}
            title="All done, everything's in the trolley"
            body="Clear the ticked items when you're home."
            compact
          />
        </div>
      )}

      {inTrolley.length > 0 && (
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-muted">
              <ShoppingBasket className="h-4 w-4" />
              In the trolley
            </h2>
            <span className="print:hidden">
              <ClearTickedButton />
            </span>
          </div>
          <div className="divide-y divide-border rounded-xl border border-border bg-surface/70">
            {inTrolley.map(row)}
          </div>
        </div>
      )}
    </>
  );
}
