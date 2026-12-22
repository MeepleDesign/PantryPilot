"use client";

import { formatShortDate } from "@/lib/format-date";
import { Star, Archive, Refrigerator, Snowflake, Package } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addPantryItem, updatePantryItem, deletePantryItem } from "@/lib/actions/pantry";
import { toggleKeyIngredient } from "@/lib/actions/key-ingredients";
import { Spinner } from "@/components/spinner";
import { UnitSelect } from "@/components/unit-select";
import { IngredientAutocomplete } from "@/components/ingredient-autocomplete";
import { useToast } from "@/components/toast";
import { expiryStatus } from "@/lib/expiry";
import type { UnitSystem } from "@/lib/units";
import type { PantryItem, StorageLocation } from "@/lib/types";

const LOCATIONS: StorageLocation[] = ["cupboard", "fridge", "freezer", "other"];

const LOCATION_ICONS: Record<StorageLocation, typeof Archive> = {
  cupboard: Archive,
  fridge: Refrigerator,
  freezer: Snowflake,
  other: Package,
};

export function PantryItemForm({
  onDone,
  unitSystem,
  ingredientOptions = [],
}: {
  onDone?: () => void;
  unitSystem: UnitSystem;
  ingredientOptions?: string[];
}) {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [keyIngredient, setKeyIngredient] = useState(false);
  const showToast = useToast();
  const router = useRouter();

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          const quantity = Number(formData.get("quantity")) || 0;
          await addPantryItem({
            ingredient_name: name,
            storage_location: String(formData.get("storage_location")) as StorageLocation,
            quantity,
            unit: unit || null,
            expiry_date: (formData.get("expiry_date") as string) || null,
            notes: null,
          });
          if (keyIngredient) {
            await toggleKeyIngredient({
              ingredient_name: name,
              tracked: true,
              default_target_quantity: quantity,
              default_unit: unit || null,
            });
          }
          setName("");
          setUnit("");
          setKeyIngredient(false);
          showToast(`${name} added to pantry`);
          router.refresh();
          onDone?.();
        });
      }}
      className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-3 shadow-sm sm:grid-cols-6"
    >
      <label className="col-span-2 block sm:col-span-2">
        <span className="mb-1 block text-xs font-medium text-muted">Ingredient</span>
        <IngredientAutocomplete
          name="ingredient_name"
          value={name}
          onChange={setName}
          options={ingredientOptions}
          placeholder="e.g. Chickpeas"
          required
          className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Qty</span>
        <input
          name="quantity"
          type="number"
          step="any"
          placeholder="Qty"
          required
          className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Unit</span>
        <UnitSelect
          value={unit}
          onChange={setUnit}
          unitSystem={unitSystem}
          className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Storage</span>
        <select
          name="storage_location"
          defaultValue="cupboard"
          className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        >
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>
              {l[0].toUpperCase() + l.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Use by (optional)</span>
        <input
          name="expiry_date"
          type="date"
          className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
        />
      </label>
      <label className="col-span-2 flex items-center gap-1.5 text-xs text-muted sm:col-span-6">
        <input
          type="checkbox"
          checked={keyIngredient}
          onChange={(e) => setKeyIngredient(e.target.checked)}
          className="h-3.5 w-3.5 accent-brand"
        />
        Also track as a key ingredient (always keep stocked)
      </label>
      <button
        type="submit"
        disabled={pending}
        className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-brand-foreground hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60 sm:col-span-6"
      >
        {pending && <Spinner className="h-4 w-4" />}
        {pending ? "Adding…" : "+ Add to pantry"}
      </button>
    </form>
  );
}

export function PantryItemRow({
  item,
  unitSystem,
  isKeyIngredient = false,
  ingredientOptions = [],
}: {
  item: PantryItem;
  unitSystem: UnitSystem;
  isKeyIngredient?: boolean;
  ingredientOptions?: string[];
}) {
  const [editing, setEditing] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [removingAs, setRemovingAs] = useState<"used" | "wasted" | null>(null);
  const [adjustingQty, setAdjustingQty] = useState(false);
  const [qtyDraft, setQtyDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(item.ingredient_name);
  const [unit, setUnit] = useState(item.unit ?? "");
  const [keyIngredient, setKeyIngredient] = useState(isKeyIngredient);
  const router = useRouter();

  const status = expiryStatus(item.expiry_date);
  const expiringSoon = status === "soon";
  const expired = status === "expired";

  if (editing) {
    return (
      <form
        action={(formData) => {
          startTransition(async () => {
            const quantity = Number(formData.get("quantity")) || 0;
            await updatePantryItem(item.id, {
              ingredient_name: name,
              storage_location: String(
                formData.get("storage_location"),
              ) as StorageLocation,
              quantity,
              unit: unit || null,
              expiry_date: (formData.get("expiry_date") as string) || null,
              notes: item.notes,
            });
            await toggleKeyIngredient({
              ingredient_name: name,
              tracked: keyIngredient,
              default_target_quantity: quantity,
              default_unit: unit || null,
            });
            router.refresh();
            setEditing(false);
          });
        }}
        className="grid grid-cols-2 gap-2 px-4 py-3 sm:grid-cols-6"
      >
        <label className="col-span-2 block sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted">Ingredient</span>
          <IngredientAutocomplete
            name="ingredient_name"
            value={name}
            onChange={setName}
            options={ingredientOptions}
            className="w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Qty</span>
          <input
            name="quantity"
            type="number"
            step="any"
            defaultValue={item.quantity}
            className="w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Unit</span>
          <UnitSelect
            value={unit}
            onChange={setUnit}
            unitSystem={unitSystem}
            className="w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Storage</span>
          <select
            name="storage_location"
            defaultValue={item.storage_location}
            className="w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
          >
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {l[0].toUpperCase() + l.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Use by</span>
          <input
            name="expiry_date"
            type="date"
            defaultValue={item.expiry_date ?? ""}
            className="w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
          />
        </label>
        <label className="col-span-2 flex items-center gap-1.5 text-xs text-muted sm:col-span-6">
          <input
            type="checkbox"
            checked={keyIngredient}
            onChange={(e) => setKeyIngredient(e.target.checked)}
            className="h-3.5 w-3.5 accent-brand"
          />
          Key ingredient (always keep stocked)
        </label>
        <div className="col-span-2 flex gap-2 sm:col-span-6">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-brand px-3 py-1 text-sm text-brand-foreground"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-lg border border-border px-3 py-1 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-3 px-4 py-3 text-sm transition-colors hover:bg-background/60">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden
          title={item.storage_location}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            expired
              ? "bg-danger/10 text-danger"
              : expiringSoon
                ? "bg-warn/10 text-warn"
                : "bg-brand/10 text-brand-dark"
          }`}
        >
          {(() => {
            const LocationIcon = LOCATION_ICONS[item.storage_location];
            return <LocationIcon className="h-4 w-4" strokeWidth={2} />;
          })()}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate font-medium">
            {isKeyIngredient && (
              <Star className="h-3 w-3 shrink-0 fill-brand text-brand" aria-label="Key ingredient" />
            )}
            <span className="truncate">{item.ingredient_name}</span>
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted">
            <span>
              {item.quantity} {item.unit ?? ""}
            </span>
            {item.expiry_date && (
              <span
                className={`rounded-full px-1.5 py-px text-[11px] font-medium ${
                  expired
                    ? "bg-danger/10 text-danger"
                    : expiringSoon
                      ? "bg-warn/10 text-warn"
                      : "bg-background text-muted"
                }`}
              >
                {expired ? "expired" : "use by"} {formatShortDate(item.expiry_date)}
              </span>
            )}
          </p>
        </div>
      </div>
      {adjustingQty ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const used = Number(qtyDraft) || 0;
            if (used <= 0) {
              setAdjustingQty(false);
              return;
            }
            startTransition(async () => {
              const newQty = Math.max(0, item.quantity - used);
              if (newQty <= 0) {
                await deletePantryItem(item.id, "used");
              } else {
                await updatePantryItem(item.id, {
                  ingredient_name: item.ingredient_name,
                  storage_location: item.storage_location,
                  quantity: newQty,
                  unit: item.unit,
                  expiry_date: item.expiry_date,
                  notes: item.notes,
                });
              }
              router.refresh();
              setAdjustingQty(false);
            });
          }}
          className="flex shrink-0 items-center gap-1.5"
        >
          <span className="text-xs text-muted">Used</span>
          <input
            autoFocus
            type="number"
            step="any"
            min="0"
            placeholder={`of ${item.quantity}`}
            value={qtyDraft}
            onChange={(e) => setQtyDraft(e.target.value)}
            className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-sm"
          />
          {item.unit && <span className="text-xs text-muted">{item.unit}</span>}
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-1 rounded-lg bg-brand px-2 py-1 text-xs font-medium text-brand-foreground disabled:cursor-wait disabled:opacity-60"
          >
            {pending && <Spinner className="h-3 w-3" />}
            Save
          </button>
          <button
            type="button"
            onClick={() => setAdjustingQty(false)}
            className="text-xs text-muted hover:text-foreground"
          >
            Cancel
          </button>
        </form>
      ) : confirmingRemove ? (
        <div className="flex shrink-0 items-center gap-2 text-xs">
          <span className="text-muted">Used it or wasted?</span>
          <button
            disabled={pending}
            onClick={() => {
              setRemovingAs("used");
              startTransition(async () => {
                await deletePantryItem(item.id, "used");
                router.refresh();
                setConfirmingRemove(false);
              });
            }}
            className="flex items-center gap-1 rounded-lg border border-border px-2 py-1 font-medium hover:bg-background disabled:cursor-wait disabled:opacity-60"
          >
            {pending && removingAs === "used" && <Spinner className="h-3 w-3" />}
            Used it
          </button>
          <button
            disabled={pending}
            onClick={() => {
              setRemovingAs("wasted");
              startTransition(async () => {
                await deletePantryItem(item.id, "wasted");
                router.refresh();
                setConfirmingRemove(false);
              });
            }}
            className="flex items-center gap-1 rounded-lg bg-danger/10 px-2 py-1 font-medium text-danger hover:bg-danger/20 disabled:cursor-wait disabled:opacity-60"
          >
            {pending && removingAs === "wasted" && <Spinner className="h-3 w-3" />}
            Wasted it
          </button>
          <button
            disabled={pending}
            onClick={() => setConfirmingRemove(false)}
            className="text-muted hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="-ml-2 flex w-full shrink-0 gap-1 pl-12 sm:ml-0 sm:w-auto sm:pl-0">
          <button
            onClick={() => {
              setQtyDraft("");
              setAdjustingQty(true);
            }}
            className="rounded-md px-2 py-1 text-xs font-medium text-brand-dark transition-colors hover:bg-brand/10"
          >
            Use some
          </button>
          <button
            onClick={() => setEditing(true)}
            className="rounded-md px-2 py-1 text-xs font-medium text-brand-dark transition-colors hover:bg-brand/10"
          >
            Edit
          </button>
          <button
            onClick={() => setConfirmingRemove(true)}
            className="rounded-md px-2 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
