import Link from "next/link";
import { PackageCheck, ShoppingCart, Receipt, ArrowRight } from "lucide-react";
import { getCurrentHousehold } from "@/lib/current-household";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import {
  RegenerateButton,
  ResetButton,
  ShoppingListGroups,
  AddManualItemForm,
} from "@/components/shopping-list-client";
import { ShareListButton, ShopMode } from "@/components/shop-mode";
import { usualProductStore, type UsualProduct } from "@/lib/supermarket-links";
import { PrintButton } from "@/components/print-button";
import { EmptyState } from "@/components/empty-state";
import { normalizeIngredientName } from "@/lib/ingredient-name";
import { formatMoney } from "@/lib/currency";
import type { UnitSystem } from "@/lib/units";

export default async function ShoppingListPage() {
  const { household, profile } = await getCurrentHousehold();
  const supabase = await createClient();
  const unitSystem: UnitSystem = profile.units === "imperial" ? "imperial" : "metric";

  const [{ data: items, error }, { data: priceRows }, { data: usualRows }] = await Promise.all([
    supabase
      .from("shopping_list_items")
      .select("*")
      .eq("household_id", household.id)
      .order("ingredient_name"),
    supabase
      .from("ingredient_prices")
      .select("ingredient_name, price, updated_at")
      .eq("household_id", household.id),
    supabase
      .from("usual_products")
      .select("ingredient_key, product_name, product_url")
      .eq("household_id", household.id)
      .eq("supermarket", usualProductStore(household.default_supermarket)),
  ]);
  if (error) throw new Error(error.message);

  const priceByName = new Map(
    (priceRows ?? []).map((p) => [normalizeIngredientName(p.ingredient_name), p]),
  );

  const toBuy = items?.filter((i) => i.to_buy_qty > 0 || i.is_manual) ?? [];
  const covered = items?.filter((i) => i.to_buy_qty <= 0 && !i.is_manual) ?? [];

  const priceById = Object.fromEntries(
    toBuy.map((item) => [
      item.id,
      priceByName.get(normalizeIngredientName(item.ingredient_name)) ?? null,
    ]),
  );
  const usualByKey = new Map<string, UsualProduct>(
    (usualRows ?? []).map((u) => [
      u.ingredient_key,
      { name: u.product_name, url: u.product_url },
    ]),
  );
  const usualById = Object.fromEntries(
    toBuy.map((item) => [
      item.id,
      usualByKey.get(normalizeIngredientName(item.ingredient_name)) ?? null,
    ]),
  );

  const estimatedTotal = toBuy.reduce((sum, item) => {
    const known = priceByName.get(normalizeIngredientName(item.ingredient_name));
    return known ? sum + Number(known.price) : sum;
  }, 0);
  const estimatedCount = toBuy.filter((item) =>
    priceByName.has(normalizeIngredientName(item.ingredient_name)),
  ).length;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        icon={ShoppingCart}
        title="Shopping list"
        description={
          <>
            For {household.default_supermarket ?? "your supermarket"}, built from your meal plan
          </>
        }
        action={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <RegenerateButton />
            <PrintButton label="Print" outlined />
            <ResetButton />
          </div>
        }
      />

      <div className="mb-4 print:hidden">
        <AddManualItemForm unitSystem={unitSystem} />
      </div>

      {toBuy.length > 0 && (
        <div className="mb-4 flex gap-2 print:hidden">
          <ShopMode
            items={toBuy}
            supermarketName={household.default_supermarket}
            prices={priceById}
            usuals={usualById}
            // Null when the table isn't there yet: shop without the usual-product editor.
            canSaveUsual={usualRows !== null}
            region={household.region}
          />
          <ShareListButton items={toBuy} usuals={usualById} />
        </div>
      )}

      {estimatedCount > 0 && (
        <p className="mb-3 text-sm text-muted">
          Estimated cost: <span className="font-medium text-foreground">{formatMoney(estimatedTotal, household.region)}</span>{" "}
          ({estimatedCount} of {toBuy.length} items priced from past receipts)
        </p>
      )}

      {toBuy.length > 0 ? (
        <ShoppingListGroups
          key={toBuy.map((i) => `${i.id}:${i.ticked ? 1 : 0}`).join(",")}
          items={toBuy}
          supermarketName={household.default_supermarket}
          prices={priceById}
          usuals={usualById}
          region={household.region}
        />
      ) : (
        <div className="mb-6 rounded-xl border border-dashed border-border">
          <EmptyState
            icon={ShoppingCart}
            title="Nothing to buy yet"
            body="Plan some meals, then update the list."
          />
        </div>
      )}

      {covered.length > 0 && (
        <div className="print:hidden">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-muted">
            <PackageCheck className="h-4 w-4" />
            Already in your pantry
          </h2>
          <div className="divide-y divide-border rounded-xl border border-border bg-surface opacity-70">
            {covered.map((item) => (
              <div key={item.id} className="flex justify-between px-4 py-2.5 text-sm">
                <span>{item.ingredient_name}</span>
                <span className="text-muted">
                  have {item.pantry_qty} {item.unit ?? ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Link
        href="/shopping-list/spending"
        className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-dashed border-brand/40 bg-brand/5 p-4 transition-colors hover:bg-brand/10 print:hidden"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand/20 bg-surface text-brand shadow-sm">
            <Receipt className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-sm font-medium">Spending &amp; receipts</p>
            <p className="text-xs text-muted">
              Done shopping? Scan the receipt to track what you spent.
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
      </Link>
    </div>
  );
}
