import Link from "next/link";
import { Check } from "lucide-react";
import { getCurrentHousehold } from "@/lib/current-household";
import { createClient } from "@/lib/supabase/server";
import { isPro } from "@/lib/plan";
import { expiryStatus } from "@/lib/expiry";
import { formatMoney } from "@/lib/currency";
import { formatShortDate } from "@/lib/format-date";
import { KitchenIllustration } from "@/components/illustrations";
import { WelcomeCard } from "@/components/welcome-card";
import { RecipeImage } from "@/components/recipe-image";
import { ProNudgeBanner } from "@/components/pro-nudge-banner";
import { StockPhotoBadge } from "@/components/stock-photo-badge";
import { loadRecipePhotos } from "@/lib/recipe-photos";
import { getKeyIngredientStatuses } from "@/lib/actions/key-ingredients";
import { todayIsoForRegion } from "@/lib/local-date";
import {
  MEAL_SLOT_ORDER,
  type MealBatch,
  type MealPlanEntry,
  type PantryItem,
  type ShoppingListItem,
} from "@/lib/types";

export default async function DashboardPage() {
  const { profile, household } = await getCurrentHousehold();
  const supabase = await createClient();
  const today = todayIsoForRegion(household.region);
  const [todayY, todayM, todayD] = today.split("-").map(Number);
  const weekAhead = new Date(Date.UTC(todayY, todayM - 1, todayD, 12));
  weekAhead.setUTCDate(weekAhead.getUTCDate() + 6);

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    todayMeals,
    upcomingMeals,
    pantryItems,
    shoppingItems,
    batches,
    wasteRows,
    spendRows,
    keyIngredients,
    withPhoto,
  ] = await Promise.all([
    supabase
      .from("meal_plan_entries")
      .select(
        "*, recipes(name, servings, total_time_minutes, image_url, image_is_stock, cuisine, protein_tag, main_protein_source, diet), batch:meal_batches!meal_plan_entries_batch_id_fkey(recipe_name, recipe_id)",
      )
      .eq("household_id", household.id)
      .eq("plan_date", today),
    supabase
      .from("meal_plan_entries")
      .select(
        "*, recipes(name, servings, total_time_minutes, image_url, image_is_stock, cuisine, protein_tag, main_protein_source, diet), batch:meal_batches!meal_plan_entries_batch_id_fkey(recipe_name, recipe_id)",
      )
      .eq("household_id", household.id)
      .is("side_of", null)
      .gt("plan_date", today)
      .lte("plan_date", weekAhead.toISOString().slice(0, 10))
      .order("plan_date")
      .limit(6),
    supabase.from("pantry_items").select("*").eq("household_id", household.id),
    supabase
      .from("shopping_list_items")
      .select("*")
      .eq("household_id", household.id)
      .eq("ticked", false)
      .gt("to_buy_qty", 0),
    supabase
      .from("meal_batches")
      .select("*")
      .eq("household_id", household.id)
      .gt("portions_remaining", 0)
      .order("cooked_date", { ascending: false }),
    supabase
      .from("pantry_stock_history")
      .select("id")
      .eq("household_id", household.id)
      .eq("change_type", "waste")
      .gte("created_at", monthStart.toISOString()),
    supabase
      .from("receipt_scans")
      .select("receipt_items(price)")
      .eq("household_id", household.id)
      .gte("purchased_at", monthStart.toISOString().slice(0, 10)),
    getKeyIngredientStatuses(),
    loadRecipePhotos(household.id),
  ]);

  const allPantryItems = (pantryItems.data as PantryItem[] | null) ?? [];
  const expiredItems = allPantryItems.filter((p) => expiryStatus(p.expiry_date) === "expired");
  const soonItems = allPantryItems.filter((p) => expiryStatus(p.expiry_date) === "soon");
  const wastedThisMonth = wasteRows.data?.length ?? 0;
  const spentThisMonth = (
    (spendRows.data as { receipt_items: { price: number }[] }[] | null) ?? []
  ).reduce((sum, scan) => sum + scan.receipt_items.reduce((s, i) => s + Number(i.price), 0), 0);
  const keyIngredientAlerts = keyIngredients.filter((k) => k.status !== "ok");

  const hasPlannedMeals = Boolean(todayMeals.data?.length || upcomingMeals.data?.length);
  // Mains in the order they're eaten.
  const todayEntries = (todayMeals.data as MealPlanEntry[] | null) ?? [];
  const todayMains = todayEntries
    .filter((m) => !m.side_of)
    .sort(
      (a, b) => MEAL_SLOT_ORDER.indexOf(a.meal_slot) - MEAL_SLOT_ORDER.indexOf(b.meal_slot),
    );
  // The screen's one focus: tonight's dinner, or whatever is next once it's cooked.
  const mainMeal =
    todayMains.find((m) => m.meal_slot === "dinner" && !m.cooked) ??
    todayMains.find((m) => !m.cooked) ??
    todayMains.findLast((m) => m.meal_slot === "dinner") ??
    todayMains[0];
  const otherMealsToday = todayMains.filter((m) => m !== mainMeal);
  const upcoming = (upcomingMeals.data as MealPlanEntry[] | null) ?? [];
  const useSoon = [...expiredItems, ...soonItems];
  const toBuy = (shoppingItems.data as ShoppingListItem[] | null) ?? [];

  // Meals from a batch have no recipe of their own, so look its photo up.
  const batchRecipeIds = [...todayMains, ...upcoming].flatMap((m) => m.batch?.recipe_id ?? []);
  const { data: batchRecipes } = batchRecipeIds.length
    ? await supabase
        .from("recipes")
        .select("id, name, image_url, image_is_stock, cuisine, protein_tag, main_protein_source, diet")
        .in("id", batchRecipeIds)
    : { data: [] };
  const batchRecipeById = new Map((batchRecipes ?? []).map((r) => [r.id, r]));
  const photoOf = (m: MealPlanEntry) => {
    const recipeId = m.recipe_id ?? m.batch?.recipe_id ?? "";
    const recipe = m.recipes ?? batchRecipeById.get(recipeId);
    return recipe ? withPhoto(recipe, recipeId) : null;
  };
  const mainPhoto = mainMeal && photoOf(mainMeal);

  const showWelcome =
    (allPantryItems.length === 0 || !hasPlannedMeals) &&
    !batches.data?.length &&
    spentThisMonth === 0 &&
    !shoppingItems.data?.length;

  return (
    <div>
      <section className="on-deep -mx-4 -mt-6 mb-4 grid gap-5 rounded-b-[2rem] px-4 pb-6 pt-6 md:mx-0 md:mt-0 md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:gap-x-8 md:rounded-[2rem] md:p-8">
        <div>
          <p className="text-sm text-muted">
            {new Date(`${today}T12:00:00Z`).toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: "UTC",
            })}
          </p>
          <h1 className="mt-0.5 text-3xl font-bold tracking-tight md:text-4xl">
            {mainMeal
              ? mainMeal.meal_slot === "dinner"
                ? "Tonight's dinner"
                : `Today's ${mainMeal.meal_slot}`
              : `Hi ${profile.display_name ?? "there"}, what's for dinner?`}
          </h1>
        </div>

        {mainMeal ? (
          <Link
            href={mainMeal.recipe_id ? `/recipes/${mainMeal.recipe_id}` : "/planner"}
            className="group relative block aspect-[4/3] overflow-hidden rounded-3xl md:col-start-2 md:row-span-3 md:row-start-1"
          >
            <RecipeImage
              src={mainPhoto?.image_url}
              name={mealName(mainMeal)}
              fill
              priority
              sizes="(min-width: 768px) 460px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {mainPhoto?.image_is_stock && (
              <StockPhotoBadge withLabel className="bottom-auto! top-3 right-3!" />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-5 pb-5 pt-20 text-white">
              <span className="block font-display text-2xl font-bold leading-tight">
                {mealName(mainMeal)}
              </span>
              <span className="mt-1 block text-sm text-white/85">{mealFacts(mainMeal)}</span>
            </span>
          </Link>
        ) : (
          <KitchenIllustration className="mx-auto h-36 w-60 md:col-start-2 md:row-span-3 md:row-start-1 md:h-52 md:w-80" />
        )}

        <Link
          href={mainMeal?.recipe_id ? `/planner/cook/${mainMeal.id}` : "/planner"}
          className="flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 font-semibold text-brand-foreground transition-colors hover:bg-brand-dark md:justify-self-start md:px-10"
        >
          {mainMeal?.recipe_id
            ? mainMeal.cooked
              ? "Cook again"
              : "Start cooking"
            : mainMeal
              ? "Open planner"
              : "Plan a meal"}
        </Link>

        {otherMealsToday.length > 0 && (
          <ul className="space-y-1 text-sm">
            {otherMealsToday.map((m) => (
              <li key={m.id} className="flex items-center gap-2">
                <span className="shrink-0 capitalize text-muted">{m.meal_slot}</span>
                <span className="min-w-0 truncate font-medium">{mealName(m)}</span>
                {m.cooked && (
                  <Check className="h-4 w-4 shrink-0 text-success" aria-label="Cooked" />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {showWelcome && (
        <WelcomeCard pantryDone={allPantryItems.length > 0} planDone={hasPlannedMeals} />
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:gap-4">
        <CountTile
          href="/pantry"
          count={useSoon.length}
          label="to use soon"
          names={useSoon.map((p) => p.ingredient_name)}
          none="Nothing going off"
          className="bg-sun-soft"
        />
        <CountTile
          href="/shopping-list"
          count={toBuy.length}
          label="to buy"
          names={toBuy.map((i) => i.ingredient_name)}
          none="Your list is clear"
          className="bg-peach"
        />
      </div>

      {upcoming.length > 0 && (
        <section className="mb-6">
          <SectionTitle title="Coming up" href="/planner" />
          <ul className="scrollbar-none -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 md:mx-0 md:scroll-px-0 md:gap-4 md:px-0">
            {upcoming.map((m) => (
              <li key={m.id} className="w-40 shrink-0 snap-start md:w-48">
                <Link
                  href={m.recipe_id ? `/recipes/${m.recipe_id}` : "/planner"}
                  className="group block"
                >
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl">
                    <RecipeImage
                      src={photoOf(m)?.image_url}
                      name={mealName(m)}
                      fill
                      sizes="192px"
                      placeholderSize="sm"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </span>
                  <span className="mt-2 block text-xs text-muted">
                    {formatShortDate(m.plan_date, true)}
                  </span>
                  <span className="line-clamp-2 text-sm font-semibold leading-snug">
                    {mealName(m)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!isPro(household) && <ProNudgeBanner householdId={household.id} />}

      <div className="grid gap-6 md:grid-cols-2">
        {(useSoon.length > 0 || keyIngredientAlerts.length > 0) && (
          <section>
            <SectionTitle title="Check your pantry" href="/pantry" />
            <ul className="divide-y divide-border text-sm">
              {keyIngredientAlerts.slice(0, 5).map((k) => (
                <StatusRow
                  key={k.id}
                  name={k.ingredient_name}
                  status={
                    k.status === "out" ? "Out" : k.status === "expiring" ? "Expiring" : "Running low"
                  }
                  urgent={k.status === "out"}
                />
              ))}
              {useSoon.slice(0, 5).map((p) => {
                const expired = expiryStatus(p.expiry_date) === "expired";
                return (
                  <StatusRow
                    key={p.id}
                    name={p.ingredient_name}
                    status={`${expired ? "Expired" : "Use by"} ${formatShortDate(p.expiry_date)}`}
                    urgent={expired}
                  />
                );
              })}
            </ul>
          </section>
        )}

        {Boolean(batches.data?.length) && (
          <section>
            <SectionTitle title="Batch-cooked meals" href="/batches" />
            <ul className="divide-y divide-border text-sm">
              {(batches.data as MealBatch[]).slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 truncate">{b.recipe_name}</span>
                  <span className="shrink-0 text-muted">
                    {b.portions_remaining} portion{b.portions_remaining === 1 ? "" : "s"} left
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="mt-6 grid grid-cols-3 divide-x divide-border border-t border-border pt-4">
        <Stat href="/pantry" value={allPantryItems.length} label="in your pantry" />
        <Stat
          href="/shopping-list/spending"
          value={formatMoney(spentThisMonth, household.region)}
          label="spent this month"
        />
        <Stat href="/pantry/waste" value={wastedThisMonth} label="wasted this month" />
      </div>
    </div>
  );
}

const mealName = (m: MealPlanEntry) => m.recipes?.name ?? m.batch?.recipe_name ?? "Meal";

function mealFacts(m: MealPlanEntry): string {
  if (!m.recipes) {
    const portions = m.batch_qty ?? 1;
    return `${portions} portion${portions === 1 ? "" : "s"} from your batch`;
  }
  const { total_time_minutes: minutes, servings } = m.recipes;
  const serves = `serves ${Math.round(m.batch_multiplier * servings)}`;
  return [m.cooked && "Cooked", minutes && `${minutes} min`, serves].filter(Boolean).join(", ");
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <Link
        href={href}
        aria-label={`View all: ${title}`}
        className="-mr-2 rounded-full px-2 py-1 text-sm font-medium text-brand-dark hover:underline"
      >
        View all
      </Link>
    </div>
  );
}

/** Coloured summary; the whole tile links to the page behind it. */
function CountTile({
  href,
  count,
  label,
  names,
  none,
  className,
}: {
  href: string;
  count: number;
  label: string;
  names: string[];
  none: string;
  className: string;
}) {
  return (
    <Link
      href={href}
      className={`min-w-0 rounded-2xl p-4 transition-transform hover:-translate-y-0.5 ${className}`}
    >
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-4xl font-bold leading-none tabular-nums">{count}</span>
        <span className="font-semibold">{label}</span>
      </span>
      <span className="mt-1.5 block truncate text-sm">
        {count === 0 ? none : names.slice(0, 3).join(", ")}
      </span>
    </Link>
  );
}

function StatusRow({ name, status, urgent }: { name: string; status: string; urgent: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span className="min-w-0 truncate">{name}</span>
      <span className={`shrink-0 font-medium ${urgent ? "text-danger" : "text-warn"}`}>
        {status}
      </span>
    </li>
  );
}

function Stat({ href, value, label }: { href: string; value: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="group px-2 text-center">
      <span className="block font-display text-xl font-bold tabular-nums">{value}</span>
      <span className="block text-xs text-muted group-hover:text-foreground">{label}</span>
    </Link>
  );
}
