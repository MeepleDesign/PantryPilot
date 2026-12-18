"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X, BookOpen } from "lucide-react";
import { RecipeBrowser } from "@/components/recipe-views";
import { EmptyState } from "@/components/empty-state";
import type { RecipeMatch } from "@/lib/pantry-match";
import type { Recipe } from "@/lib/types";

const COURSES = [
  { value: "main", label: "Main" },
  { value: "side", label: "Side" },
  { value: "snack", label: "Snack" },
  { value: "dessert", label: "Dessert" },
];

/**
 * Recipe search/filters + results list, all client-side: every control
 * updates the visible set instantly instead of requiring a form submit and
 * server round-trip.
 */
export function RecipeDiscovery({
  recipes,
  ratingsByRecipe,
  pantryMatch,
  cuisines,
  tags,
}: {
  recipes: Recipe[];
  ratingsByRecipe: Record<string, number[]>;
  pantryMatch: Record<string, RecipeMatch>;
  cuisines: string[];
  tags: string[];
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [tag, setTag] = useState("");
  const [course, setCourse] = useState("");
  const [minRating, setMinRating] = useState("");
  const [readyOnly, setReadyOnly] = useState(false);

  const activeCount =
    [cuisine, tag, course, minRating].filter(Boolean).length + (readyOnly ? 1 : 0);

  const visibleRecipes = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return recipes.filter((r) => {
      if (needle && !r.name.toLowerCase().includes(needle)) return false;
      if (cuisine && r.cuisine !== cuisine) return false;
      if (tag && !(r.tags ?? []).includes(tag)) return false;
      if (course && r.course !== course) return false;
      if (minRating) {
        const list = ratingsByRecipe[r.id] ?? [];
        if (!list.length) return false;
        const avg = list.reduce((sum, v) => sum + v, 0) / list.length;
        if (avg < Number(minRating)) return false;
      }
      if (readyOnly) {
        const m = pantryMatch[r.id];
        if (!m || m.total === 0 || m.covered !== m.total) return false;
      }
      return true;
    });
  }, [recipes, q, cuisine, tag, course, minRating, readyOnly, ratingsByRecipe, pantryMatch]);

  function clearFilters() {
    setCuisine("");
    setTag("");
    setCourse("");
    setMinRating("");
    setReadyOnly(false);
  }

  function clearAll() {
    setQ("");
    clearFilters();
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-3">
        <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search recipes…"
            aria-label="Search recipes"
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
          />
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors sm:hidden ${
            open || activeCount > 0
              ? "border-brand/40 bg-brand/10 text-brand-dark"
              : "border-border bg-surface"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-semibold text-brand-foreground">
              {activeCount}
            </span>
          )}
        </button>
        <div className={`${open ? "grid" : "hidden"} w-full grid-cols-2 gap-2 sm:contents`}>
          <select
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            aria-label="Cuisine"
            className="min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="">All cuisines</option>
            {cuisines.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            aria-label="Tag"
            className="min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            aria-label="Course"
            className="min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="">All courses</option>
            {COURSES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            aria-label="Minimum rating"
            className="min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="">Any rating</option>
            <option value="4">★★★★ & up</option>
            <option value="3">★★★ & up</option>
            <option value="2">★★ & up</option>
            <option value="1">★ & up</option>
          </select>
          <label className="col-span-2 flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={readyOnly}
              onChange={(e) => setReadyOnly(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            I can make this now
          </label>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted hover:bg-surface"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <p className="mb-4 text-xs text-muted">
        {visibleRecipes.length === recipes.length
          ? `${recipes.length} recipe${recipes.length === 1 ? "" : "s"}`
          : `${visibleRecipes.length} of ${recipes.length} recipes`}
      </p>

      {!visibleRecipes.length ? (
        <div className="rounded-xl border border-dashed border-border">
          <EmptyState
            icon={BookOpen}
            title="No recipes match yet"
            action={
              activeCount > 0 || q ? (
                <button type="button" onClick={clearAll} className="mt-1 text-sm font-medium text-brand">
                  Clear filters
                </button>
              ) : (
                <Link href="/recipes/new" className="mt-1 text-sm font-medium text-brand">
                  Add your first recipe →
                </Link>
              )
            }
          />
        </div>
      ) : (
        <RecipeBrowser recipes={visibleRecipes} ratings={ratingsByRecipe} pantryMatch={pantryMatch} />
      )}
    </div>
  );
}
