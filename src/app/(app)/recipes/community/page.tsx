import Form from "next/form";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHousehold } from "@/lib/current-household";
import { RecipeViewTabs } from "@/components/recipe-view-tabs";
import { CommunityDiscovery, type CommunityRecipeCard } from "@/components/community-discovery";
import {
  getCommunityRatings,
  getCommunityHouseholdNames,
  getCommunityImportCounts,
} from "@/lib/community-data";
import { withStockPhoto } from "@/lib/stock-recipe-photos";
import { SubmitButton } from "@/components/submit-button";

function buildHref(
  params: Record<string, string>,
  overrides: Record<string, string | null>,
) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null) next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? `/recipes/community?${qs}` : "/recipes/community";
}

export default async function CommunityRecipesPage({
  searchParams,
}: PageProps<"/recipes/community">) {
  const params = await searchParams;
  const cuisine = typeof params.cuisine === "string" ? params.cuisine : "";
  const minRating = typeof params.minRating === "string" ? Number(params.minRating) : 0;
  const mineOnly = params.mine === "1";
  const sort = typeof params.sort === "string" ? params.sort : "trending";

  const currentParams: Record<string, string> = {};
  if (cuisine) currentParams.cuisine = cuisine;
  if (minRating) currentParams.minRating = String(minRating);
  if (mineOnly) currentParams.mine = "1";
  if (sort) currentParams.sort = sort;

  const supabase = await createClient();
  const { household } = await getCurrentHousehold();

  let query = supabase
    .from("recipes")
    .select("id, name, cuisine, course, household_id, community_origin_id, image_url, image_is_stock")
    .eq("is_shared", true)
    .order("name");
  if (cuisine) query = query.eq("cuisine", cuisine);
  if (mineOnly) query = query.eq("household_id", household.id);

  const { data: shared, error } = await query;
  if (error) throw new Error(error.message);

  const originIds = Array.from(
    new Set((shared ?? []).map((r) => r.community_origin_id ?? r.id)),
  );
  const householdIds = Array.from(
    new Set((shared ?? []).map((r) => r.household_id).filter((id): id is string => !!id)),
  );

  const [ratingsMap, namesMap, importCountsMap] = await Promise.all([
    getCommunityRatings(originIds),
    getCommunityHouseholdNames(householdIds),
    getCommunityImportCounts(originIds),
  ]);

  let cards: CommunityRecipeCard[] = (shared ?? []).map(withStockPhoto).map((r) => {
    const originId = r.community_origin_id ?? r.id;
    return {
      id: r.id,
      name: r.name,
      cuisine: r.cuisine,
      course: r.course,
      isOwn: r.household_id === household.id,
      sharedByName: r.household_id ? (namesMap[r.household_id] ?? null) : null,
      rating: ratingsMap[originId] ?? null,
      importCount: importCountsMap[originId] ?? 0,
      imageUrl: r.image_url,
      imageIsStock: !!r.image_is_stock,
    };
  });

  if (minRating > 0) {
    cards = cards.filter((c) => c.rating && c.rating.avg >= minRating);
  }

  if (sort === "imports") {
    cards = [...cards].sort((a, b) => b.importCount - a.importCount);
  } else if (sort === "rating") {
    cards = [...cards].sort((a, b) => (b.rating?.avg ?? 0) - (a.rating?.avg ?? 0));
  } else if (sort === "trending") {
    cards = [...cards].sort((a, b) => {
      const scoreA = (a.rating?.avg ?? 0) * Math.log(2 + (a.rating?.count ?? 0)) + a.importCount * 0.15;
      const scoreB = (b.rating?.avg ?? 0) * Math.log(2 + (b.rating?.count ?? 0)) + b.importCount * 0.15;
      return scoreB - scoreA;
    });
  }

  const totalMyImports = mineOnly
    ? cards.filter((c) => c.isOwn).reduce((sum, c) => sum + c.importCount, 0)
    : 0;

  const cuisines = Array.from(
    new Set((shared ?? []).map((r) => r.cuisine).filter((c): c is string => !!c)),
  ).sort();

  const SORTS = [
    { value: "trending", label: "Trending" },
    { value: "name", label: "A–Z" },
    { value: "imports", label: "Most imported" },
    { value: "rating", label: "Top rated" },
  ];

  return (
    <div>
      <div className="mb-6 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-brand/10 via-surface to-accent/10 p-6 sm:p-8">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-2.5 py-1 text-[11px] font-medium text-brand-dark shadow-sm">
          <Sparkles className="h-3 w-3" /> Discover
        </span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Recipes from the community</h1>
        <p className="mt-1 max-w-lg text-sm text-muted">
          Browse and import {cards.length} recipe{cards.length === 1 ? "" : "s"} shared by households like yours.
        </p>
      </div>

      <RecipeViewTabs active="community" />

      <p className="mb-4 text-xs text-muted">
        Community recipes aren&apos;t verified for accuracy. Always check ingredients yourself,
        especially for allergies.
      </p>

      {mineOnly && (
        <p className="mb-4 rounded-lg border border-border bg-background px-3 py-2 text-sm">
          Your shared recipes have been imported{" "}
          <span className="font-medium">{totalMyImports}</span> time
          {totalMyImports === 1 ? "" : "s"} total.
        </p>
      )}

      <div className="mb-3 flex gap-1.5 overflow-x-auto rounded-lg border border-border bg-surface p-1 text-sm">
        {SORTS.map((s) => (
          <Link
            key={s.value}
            href={buildHref(currentParams, { sort: s.value === "trending" ? null : s.value })}
            className={`shrink-0 rounded-md px-3 py-1.5 text-center font-medium transition-colors ${
              sort === s.value ? "bg-brand/10 text-brand-dark" : "text-muted hover:text-foreground"
            }`}
          >
            {s.label}
          </Link>
        ))}
      </div>

      <div className="scrollbar-none mb-4 flex flex-wrap items-center gap-2 overflow-x-auto">
        <Link
          href={buildHref(currentParams, { cuisine: null })}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            !cuisine
              ? "border-brand/40 bg-brand/10 text-brand-dark"
              : "border-border bg-surface text-muted hover:text-foreground"
          }`}
        >
          All cuisines
        </Link>
        {cuisines.map((c) => (
          <Link
            key={c}
            href={buildHref(currentParams, { cuisine: cuisine === c ? null : c })}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              cuisine === c
                ? "border-brand/40 bg-brand/10 text-brand-dark"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            {c}
          </Link>
        ))}

        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />

        <Form action="/recipes/community" className="flex shrink-0 items-center gap-2">
          {sort !== "trending" && <input type="hidden" name="sort" value={sort} />}
          {cuisine && <input type="hidden" name="cuisine" value={cuisine} />}
          <select
            name="minRating"
            defaultValue={minRating || ""}
            className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-brand"
          >
            <option value="">Any rating</option>
            <option value="4">★★★★ & up</option>
            <option value="3">★★★ & up</option>
            <option value="2">★★ & up</option>
            <option value="1">★ & up</option>
          </select>
          <label className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs">
            <input
              type="checkbox"
              name="mine"
              value="1"
              defaultChecked={mineOnly}
              className="h-3.5 w-3.5 accent-brand"
            />
            Shared by me
          </label>
          <SubmitButton className="gap-1.5 rounded-full bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground hover:bg-brand-dark">Apply</SubmitButton>
        </Form>
      </div>

      <CommunityDiscovery recipes={cards} />
    </div>
  );
}
