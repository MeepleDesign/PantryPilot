"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, Flag, Flame, Users, ChefHat } from "lucide-react";
import { RecipePlaceholder } from "@/components/recipe-placeholder";
import { StockPhotoBadge } from "@/components/stock-photo-badge";
import { StaticStars } from "@/components/star-rating";
import { Spinner } from "@/components/spinner";
import { EmptyState } from "@/components/empty-state";
import { importCommunityRecipe, reportCommunityRecipe, unshareRecipe } from "@/lib/actions/community-recipes";

export type CommunityRecipeCard = {
  id: string;
  name: string;
  cuisine: string | null;
  course: string;
  isOwn: boolean;
  sharedByName: string | null;
  rating: { avg: number; count: number } | null;
  importCount: number;
  imageUrl: string | null;
  imageIsStock: boolean;
};

function initialOf(name: string | null) {
  const n = (name ?? "A household").trim();
  return n.charAt(0).toUpperCase() || "?";
}

export function CommunityDiscovery({ recipes }: { recipes: CommunityRecipeCard[] }) {
  const trending = useMemo(() => {
    const rated = recipes.filter((r) => r.rating && r.rating.count > 0);
    const byScore = [...rated].sort((a, b) => {
      const scoreA = (a.rating?.avg ?? 0) * Math.log(2 + a.rating!.count) + a.importCount * 0.15;
      const scoreB = (b.rating?.avg ?? 0) * Math.log(2 + b.rating!.count) + b.importCount * 0.15;
      return scoreB - scoreA;
    });
    const pool = byScore.length >= 4 ? byScore : [...recipes].sort((a, b) => b.importCount - a.importCount);
    return pool.slice(0, 6);
  }, [recipes]);

  if (!recipes.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border">
        <EmptyState
          icon={Users}
          title="No community recipes match yet"
          body="Try a different cuisine or clear your filters to see more of what households are sharing."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {trending.length >= 4 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Flame className="h-4 w-4" />
            </span>
            <h2 className="text-base font-semibold tracking-tight">Popular with the community</h2>
          </div>
          <div className="scrollbar-none -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
            {trending.map((recipe) => (
              <FeaturedCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand/10 text-brand-dark">
            <ChefHat className="h-4 w-4" />
          </span>
          <h2 className="text-base font-semibold tracking-tight">Browse all</h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <DiscoveryCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      </section>
    </div>
  );
}

function FeaturedCard({ recipe }: { recipe: CommunityRecipeCard }) {
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="group relative h-48 w-72 shrink-0 snap-start overflow-hidden rounded-2xl shadow-sm transition hover:shadow-lg"
    >
      {recipe.imageUrl ? (
        <Image
          src={recipe.imageUrl}
          alt={recipe.name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="288px"
          unoptimized
        />
      ) : (
        <RecipePlaceholder name={recipe.name} size="md" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      {recipe.rating && recipe.rating.count > 0 && (
        <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          ★ {recipe.rating.avg.toFixed(1)}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-3.5">
        <p className="line-clamp-1 text-sm font-semibold text-white drop-shadow-sm">{recipe.name}</p>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-white/80">
          {[recipe.course[0].toUpperCase() + recipe.course.slice(1), recipe.cuisine].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  );
}

function DiscoveryCard({ recipe }: { recipe: CommunityRecipeCard }) {
  const [pending, startTransition] = useTransition();
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reported, setReported] = useState(false);

  return (
    <div className="group animate-fade-in-up flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
      <Link href={`/recipes/${recipe.id}`} className="relative block aspect-[4/3] w-full overflow-hidden bg-background">
        {recipe.imageUrl ? (
          <>
            <Image
              src={recipe.imageUrl}
              alt={recipe.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              unoptimized
            />
            {recipe.imageIsStock && <StockPhotoBadge />}
          </>
        ) : (
          <RecipePlaceholder name={recipe.name} size="md" />
        )}
        {recipe.cuisine && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            {recipe.cuisine}
          </span>
        )}
        {recipe.rating && recipe.rating.count > 0 && (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold text-foreground shadow-sm">
            ★ {recipe.rating.avg.toFixed(1)}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/recipes/${recipe.id}`} className="min-w-0">
          <h3 className="line-clamp-1 font-medium leading-snug hover:text-brand">{recipe.name}</h3>
        </Link>
        <p className="mt-0.5 text-xs text-muted">
          {recipe.course[0].toUpperCase() + recipe.course.slice(1)}
          {recipe.rating && recipe.rating.count > 0 ? (
            <span className="ml-1.5">
              <StaticStars value={recipe.rating.avg} count={recipe.rating.count} />
            </span>
          ) : (
            " · No ratings yet"
          )}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] font-semibold text-brand-dark">
              {initialOf(recipe.isOwn ? "You" : recipe.sharedByName)}
            </span>
            <span className="truncate">
              {recipe.isOwn ? "Your recipe" : recipe.sharedByName ? `By ${recipe.sharedByName}` : "Shared"}
            </span>
            {recipe.importCount > 0 && (
              <span className="flex shrink-0 items-center gap-0.5">
                <Download className="h-3 w-3" /> {recipe.importCount}
              </span>
            )}
          </div>

          {recipe.isOwn ? (
            <button
              disabled={pending}
              onClick={() => startTransition(() => unshareRecipe(recipe.id))}
              className="shrink-0 text-xs font-medium text-muted hover:text-foreground"
            >
              Unshare
            </button>
          ) : (
            <button
              disabled={pending}
              onClick={() => startTransition(() => importCommunityRecipe(recipe.id))}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-xs font-medium text-brand-foreground disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? <Spinner className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              Import
            </button>
          )}
        </div>

        {!recipe.isOwn && (
          <div className="mt-2 flex justify-end">
            {reported ? (
              <span className="text-[11px] text-muted">Reported</span>
            ) : reporting ? (
              <div className="flex items-center gap-1.5">
                <input
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Reason"
                  className="w-28 rounded-lg border border-border bg-background px-2 py-1 text-xs outline-none focus:border-brand"
                />
                <button
                  disabled={!reportReason.trim() || pending}
                  onClick={() =>
                    startTransition(async () => {
                      await reportCommunityRecipe(recipe.id, reportReason.trim());
                      setReported(true);
                      setReporting(false);
                    })
                  }
                  className="text-[11px] font-medium text-danger"
                >
                  Send
                </button>
              </div>
            ) : (
              <button
                onClick={() => setReporting(true)}
                className="flex items-center gap-1 text-[11px] text-muted hover:text-danger"
              >
                <Flag className="h-3 w-3" />
                Report
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
