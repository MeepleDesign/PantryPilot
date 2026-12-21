import Link from "next/link";
import {
  ChevronRight,
  Utensils,
  ShoppingCart,
  AlertTriangle,
  CalendarClock,
  Snowflake,
  Trash2,
  Receipt,
  Archive,
  Check,
} from "lucide-react";
import { getCurrentHousehold } from "@/lib/current-household";
import { createClient } from "@/lib/supabase/server";
import { isPro } from "@/lib/plan";
import { expiryStatus } from "@/lib/expiry";
import { formatMoney } from "@/lib/currency";
import { format } from "date-fns";
import { formatShortDate } from "@/lib/format-date";
import { EmptyState } from "@/components/empty-state";
import { KitchenIllustration } from "@/components/illustrations";
import { WelcomeCard } from "@/components/welcome-card";
import { ProNudgeBanner } from "@/components/pro-nudge-banner";
import { getKeyIngredientStatuses } from "@/lib/actions/key-ingredients";
import { todayIsoForRegion } from "@/lib/local-date";
import { MEAL_SLOT_ORDER, type MealBatch, type MealPlanEntry, type PantryItem } from "@/lib/types";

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

  const weekStart = new Date();
  const dayOfWeek = (weekStart.getDay() + 6) % 7; // Monday = 0
  weekStart.setDate(weekStart.getDate() - dayOfWeek);
  weekStart.setHours(0, 0, 0, 0);

  const [
    todayMeals,
    upcomingMeals,
    pantryItems,
    shoppingItems,
    batches,
    wasteRows,
    spendRows,
    weekSpendRows,
    keyIngredients,
  ] = await Promise.all([
    supabase
      .from("meal_plan_entries")
      .select(
        "*, recipes(name), batch:meal_batches!meal_plan_entries_batch_id_fkey(recipe_name)",
      )
      .eq("household_id", household.id)
      .eq("plan_date", today),
    supabase
      .from("meal_plan_entries")
      .select(
        "*, recipes(name), batch:meal_batches!meal_plan_entries_batch_id_fkey(recipe_name)",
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
    supabase
      .from("receipt_scans")
      .select("receipt_items(price)")
      .eq("household_id", household.id)
      .gte("purchased_at", weekStart.toISOString().slice(0, 10)),
    getKeyIngredientStatuses(),
  ]);

  const allPantryItems = (pantryItems.data as PantryItem[] | null) ?? [];
  const expiredItems = allPantryItems.filter((p) => expiryStatus(p.expiry_date) === "expired");
  const soonItems = allPantryItems.filter((p) => expiryStatus(p.expiry_date) === "soon");
  const wastedThisMonth = wasteRows.data?.length ?? 0;
  const spentThisMonth = (
    (spendRows.data as { receipt_items: { price: number }[] }[] | null) ?? []
  ).reduce((sum, scan) => sum + scan.receipt_items.reduce((s, i) => s + Number(i.price), 0), 0);
  const spentThisWeek = (
    (weekSpendRows.data as { receipt_items: { price: number }[] }[] | null) ?? []
  ).reduce((sum, scan) => sum + scan.receipt_items.reduce((s, i) => s + Number(i.price), 0), 0);

  const keyIngredientAlerts = keyIngredients.filter((k) => k.status !== "ok");

  const hasPlannedMeals = Boolean(todayMeals.data?.length || upcomingMeals.data?.length);
  // Mains in the order they're eaten, each followed by its sides.
  const todayEntries = (todayMeals.data as MealPlanEntry[] | null) ?? [];
  const todayMains = todayEntries
    .filter((m) => !m.side_of)
    .sort(
      (a, b) => MEAL_SLOT_ORDER.indexOf(a.meal_slot) - MEAL_SLOT_ORDER.indexOf(b.meal_slot),
    );
  const todayOrdered = todayMains.flatMap((m) => [
    m,
    ...todayEntries.filter((side) => side.side_of === m.id),
  ]);
  const todayMeal = todayMains.find((m) => !m.cooked) ?? todayMains[0];
  const useSoonCount = expiredItems.length + soonItems.length;
  const toBuyCount = shoppingItems.data?.length ?? 0;
  const hasQuickFacts =
    Boolean(todayMeal) ||
    useSoonCount > 0 ||
    toBuyCount > 0 ||
    spentThisWeek > 0 ||
    keyIngredientAlerts.length > 0;
  const showWelcome =
    (allPantryItems.length === 0 || !hasPlannedMeals) &&
    !batches.data?.length &&
    spentThisMonth === 0 &&
    !shoppingItems.data?.length;

  return (
    <div>
      <section className="relative mb-6 overflow-hidden rounded-2xl border border-brand/15 bg-gradient-to-br from-brand/10 via-surface to-accent/10 px-5 py-5 shadow-sm sm:px-6 sm:py-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-dark">
          {format(new Date(), "EEEE d MMMM")}
        </p>
        <h1 className="relative mt-1 max-w-[65%] text-2xl font-semibold tracking-tight sm:max-w-none">
          Hi {profile.display_name ?? "there"} 👋
        </h1>
        <p className="relative mt-0.5 text-sm text-muted">{household.name}</p>
        {hasQuickFacts && (
          <div className="relative mt-3 flex max-w-[75%] flex-wrap gap-1.5 sm:max-w-[55%]">
            {todayMeal && (
              <Link
                href="/planner"
                className="flex items-center gap-1 rounded-full border border-brand/20 bg-surface/80 px-2.5 py-1 text-xs font-medium backdrop-blur-sm transition-colors hover:bg-surface"
              >
                <span className="capitalize text-muted">{todayMeal.meal_slot}:</span>
                <span className="min-w-0 truncate">
                  {todayMeal.recipes?.name ?? todayMeal.batch?.recipe_name}
                </span>
              </Link>
            )}
            {useSoonCount > 0 && (
              <Link
                href="/pantry"
                className="flex items-center gap-1 rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 text-xs font-medium text-warn backdrop-blur-sm transition-colors hover:bg-warn/20"
              >
                {useSoonCount} to use soon
              </Link>
            )}
            {toBuyCount > 0 && (
              <Link
                href="/shopping-list"
                className="flex items-center gap-1 rounded-full border border-brand/20 bg-surface/80 px-2.5 py-1 text-xs font-medium backdrop-blur-sm transition-colors hover:bg-surface"
              >
                {toBuyCount} to buy
              </Link>
            )}
            {spentThisWeek > 0 && (
              <Link
                href="/shopping-list/spending"
                className="flex items-center gap-1 rounded-full border border-brand/20 bg-surface/80 px-2.5 py-1 text-xs font-medium backdrop-blur-sm transition-colors hover:bg-surface"
              >
                {formatMoney(spentThisWeek, household.region)} this week
              </Link>
            )}
            {keyIngredientAlerts.length > 0 && (
              <Link
                href="/pantry"
                className="flex items-center gap-1 rounded-full border border-danger/30 bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger backdrop-blur-sm transition-colors hover:bg-danger/20"
              >
                {keyIngredientAlerts.length} key ingredient
                {keyIngredientAlerts.length === 1 ? " needs" : "s need"} attention
              </Link>
            )}
          </div>
        )}
        <KitchenIllustration className="pointer-events-none absolute -bottom-1 right-1 h-14 w-24 opacity-90 sm:-bottom-2 sm:right-6 sm:h-28 sm:w-48 sm:opacity-100" />
      </section>

      {showWelcome && (
        <WelcomeCard pantryDone={allPantryItems.length > 0} planDone={hasPlannedMeals} />
      )}

      {!isPro(household) && <ProNudgeBanner householdId={household.id} />}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile
          href="/shopping-list"
          icon={ShoppingCart}
          title="Shopping list"
          value={toBuyCount}
          label={toBuyCount === 0 ? "nothing to buy" : `item${toBuyCount === 1 ? "" : "s"} to buy`}
        />
        <StatTile
          href="/pantry"
          icon={Archive}
          title="Pantry"
          value={allPantryItems.length}
          label={`item${allPantryItems.length === 1 ? "" : "s"} tracked`}
        />
        <StatTile
          href="/shopping-list/spending"
          icon={Receipt}
          title="Spending"
          value={formatMoney(spentThisMonth, household.region)}
          label="this month"
        />
        <StatTile
          href="/pantry/waste"
          icon={Trash2}
          title="Food waste"
          value={wastedThisMonth}
          label={`item${wastedThisMonth === 1 ? "" : "s"} this month`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title="Today's meals" href="/planner" icon={Utensils}>
          {todayOrdered.length ? (
            <ul className="space-y-1 text-sm">
              {todayOrdered.map((m) => (
                <li key={m.id} className="flex items-center gap-2">
                  <span
                    className={`w-[4.5rem] shrink-0 rounded-full px-2 py-0.5 text-center text-[11px] font-medium capitalize ${
                      m.side_of ? "bg-background text-muted" : "bg-brand/10 text-brand-dark"
                    }`}
                  >
                    {m.side_of ? "Side" : m.meal_slot}
                  </span>
                  <span className={`min-w-0 truncate ${m.cooked ? "text-muted" : ""}`}>
                    {m.recipes?.name ?? m.batch?.recipe_name}
                  </span>
                  {m.cooked && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-label="Cooked" />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Utensils} title="Nothing planned for today" body="Add a meal from the planner." compact />
          )}
        </Card>

        <Card
          title="Use soon"
          href="/pantry"
          icon={AlertTriangle}
          tone={expiredItems.length || keyIngredientAlerts.some((k) => k.status === "out") ? "danger" : soonItems.length || keyIngredientAlerts.length ? "warn" : undefined}
        >
          {expiredItems.length || soonItems.length || keyIngredientAlerts.length ? (
            <ul className="space-y-1 text-sm">
              {keyIngredientAlerts.slice(0, 5).map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{k.ingredient_name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      k.status === "out" ? "bg-danger/10 text-danger" : "bg-warn/10 text-warn"
                    }`}
                  >
                    {k.status === "out" ? "Out" : k.status === "expiring" ? "Expiring" : "Running low"}
                  </span>
                </li>
              ))}
              {expiredItems.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{p.ingredient_name}</span>
                  <span className="shrink-0 rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
                    Expired {formatShortDate(p.expiry_date)}
                  </span>
                </li>
              ))}
              {soonItems.slice(0, 5 - Math.min(expiredItems.length, 5)).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{p.ingredient_name}</span>
                  <span className="shrink-0 rounded-full bg-warn/10 px-2 py-0.5 text-xs font-medium text-warn">
                    Use by {formatShortDate(p.expiry_date)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={AlertTriangle} title="Nothing expiring soon" compact />
          )}
        </Card>

        <Card title="Coming up" href="/planner" icon={CalendarClock}>
          {upcomingMeals.data?.length ? (
            <ul className="space-y-1 text-sm">
              {(upcomingMeals.data as MealPlanEntry[]).map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{m.recipes?.name ?? m.batch?.recipe_name}</span>
                  <span className="shrink-0 text-xs text-muted">{formatShortDate(m.plan_date, true)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CalendarClock} title="Plan your next few days" compact />
          )}
        </Card>

        <Card title="Batch-cooked meals" href="/batches" icon={Snowflake}>
          {batches.data?.length ? (
            <ul className="space-y-1 text-sm">
              {(batches.data as MealBatch[]).slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">{b.recipe_name}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {b.portions_remaining} portion{b.portions_remaining === 1 ? "" : "s"} left
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Snowflake} title="Nothing batch-cooked yet" compact />
          )}
        </Card>

      </div>
    </div>
  );
}

/** Single-number summary; the whole tile links to the page behind it. */
function StatTile({
  href,
  icon: Icon,
  title,
  value,
  label,
}: {
  href: string;
  icon: typeof Utensils;
  title: string;
  value: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-border bg-surface p-4 shadow-sm transition hover:border-brand/40 hover:shadow-md"
    >
      <span className="flex items-center gap-1.5 text-sm font-medium text-muted">
        <Icon className="h-4 w-4 shrink-0 text-brand" />
        <span className="min-w-0 truncate">{title}</span>
        <ChevronRight className="ml-auto h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
      </span>
      <span className="mt-2 block text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
        {value}
      </span>
      <span className="block text-xs text-muted">{label}</span>
    </Link>
  );
}

function Card({
  title,
  href,
  icon: Icon,
  tone,
  children,
}: {
  title: string;
  href: string;
  icon: typeof Utensils;
  tone?: "warn" | "danger";
  children: React.ReactNode;
}) {
  const toneClass =
    tone === "danger"
      ? "border-danger/30 bg-danger/5"
      : tone === "warn"
        ? "border-warn/30 bg-warn/5"
        : "border-border bg-surface";
  const badgeClass =
    tone === "danger"
      ? "bg-danger/15 text-danger"
      : tone === "warn"
        ? "bg-warn/15 text-warn"
        : "bg-brand/10 text-brand-dark";
  return (
    <div
      className={`flex flex-col rounded-xl border p-4 shadow-sm transition-shadow hover:shadow-md ${toneClass}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-medium">
          <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${badgeClass}`}>
            <Icon className="h-4 w-4" />
          </span>
          {title}
        </h2>
        <Link
          href={href}
          className="flex items-center gap-0.5 text-xs font-medium text-brand hover:text-brand-dark"
        >
          View all
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {children}
    </div>
  );
}
