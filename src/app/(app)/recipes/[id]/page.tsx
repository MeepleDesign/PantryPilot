import Link from "next/link";
import { ArrowLeft, Clock, UtensilsCrossed, Flame, Dumbbell, AlarmClock, Wallet } from "lucide-react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ScaledIngredients } from "@/components/scaled-ingredients";
import { AddToPlanForm } from "@/components/add-to-plan-form";
import { CookNowButton } from "@/components/cook-now-button";
import { DeleteRecipeButton } from "@/components/delete-recipe-button";
import { StaticStars, InteractiveStars } from "@/components/star-rating";
import { PrintButton } from "@/components/print-button";
import { ShareRecipeControl } from "@/components/share-recipe-control";
import { StockPhotoBadge } from "@/components/stock-photo-badge";
import { RecipeImage } from "@/components/recipe-image";
import { RecipePlaceholder } from "@/components/recipe-placeholder";
import { getCurrentHousehold } from "@/lib/current-household";
import { getCommunityRatings, getCommunityHouseholdNames } from "@/lib/community-data";
import { getKnownPrices } from "@/lib/actions/ingredient-prices";
import { estimateRecipeCost } from "@/lib/recipe-cost";
import { formatMoney } from "@/lib/currency";
import { withStockPhoto } from "@/lib/stock-recipe-photos";

export default async function RecipeDetailPage({ params }: PageProps<"/recipes/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: rawRecipe, error } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(*)")
    .eq("id", id)
    .single();

  if (error || !rawRecipe) notFound();

  const { household } = await getCurrentHousehold();

  const { data: photoOverride } = await supabase
    .from("household_recipe_photos")
    .select("image_url")
    .eq("household_id", household.id)
    .eq("recipe_id", id)
    .maybeSingle();
  const recipe = photoOverride
    ? { ...rawRecipe, image_url: photoOverride.image_url, image_is_stock: false }
    : withStockPhoto(rawRecipe);

  const ingredients = [...recipe.recipe_ingredients].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  const { data: pantryItems } = await supabase
    .from("pantry_items")
    .select("ingredient_name, unit, quantity")
    .eq("household_id", household.id);

  const knownPrices = await getKnownPrices();
  const costEstimate = estimateRecipeCost(ingredients, knownPrices, recipe.servings);
  const { data: auth } = await supabase.auth.getUser();
  const { data: ratings } = await supabase
    .from("recipe_ratings")
    .select("user_id, rating")
    .eq("recipe_id", id)
    .eq("household_id", household.id);

  const ratingCount = ratings?.length ?? 0;
  const avgRating = ratingCount
    ? ratings!.reduce((sum, r) => sum + Number(r.rating), 0) / ratingCount
    : 0;
  const myRating = Number(ratings?.find((r) => r.user_id === auth.user?.id)?.rating ?? 0);

  const isOwner = recipe.household_id === household.id;

  let communityRating: { avg: number; count: number } | null = null;
  let sharedByName: string | null = null;
  if (recipe.community_origin_id) {
    const ratingsMap = await getCommunityRatings([recipe.community_origin_id]);
    communityRating = ratingsMap[recipe.community_origin_id] ?? null;
    if (!isOwner && recipe.household_id) {
      const names = await getCommunityHouseholdNames([recipe.household_id]);
      sharedByName = names[recipe.household_id] ?? null;
    }
  }

  return (
    <div className="mx-auto max-w-3xl lg:max-w-none">
      <div className="mb-1 flex items-center justify-between">
        <Link
          href="/recipes"
          className="flex items-center gap-1 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Recipes
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <PrintButton />
          {isOwner && (
            <>
              <Link href={`/recipes/${id}/edit`} className="font-medium text-brand hover:text-brand-dark print:hidden">
                Edit
              </Link>
              <span className="print:hidden">
                <DeleteRecipeButton recipeId={id} />
              </span>
            </>
          )}
        </div>
      </div>

      <div className="mb-6 mt-3 grid gap-5 lg:grid-cols-2 lg:gap-8">
        <div>
          {recipe.image_url && (
            <div className="relative h-64 w-full overflow-hidden rounded-xl border border-border sm:h-96 lg:h-full lg:min-h-96">
              <RecipeImage
                src={recipe.image_url}
                name={recipe.name}
                fill
                className="object-cover"
                unoptimized
                placeholderSize="md"
              />
              {recipe.image_is_stock && <StockPhotoBadge withLabel />}
        </div>
      )}
      {!recipe.image_url && (
        <div className="h-36 w-full overflow-hidden rounded-xl border border-border sm:h-44 lg:h-full lg:min-h-80 print:hidden">
          <RecipePlaceholder name={recipe.name} size="md" />
        </div>
      )}
        </div>

        <div className="flex min-w-0 flex-col">
          <h1 className="mb-1 text-2xl font-semibold tracking-tight text-balance lg:text-3xl">{recipe.name}</h1>
          <p className="mb-2 text-sm text-muted">
            {[recipe.cuisine, ...(recipe.diet ?? []), recipe.protein_tag]
              .filter((v, i, arr): v is string =>
                Boolean(v) &&
                arr.findIndex((x) => x?.toLowerCase() === v?.toLowerCase()) === i,
              )
              .join(" · ")}
          </p>

          <div className="mb-1">
            {ratingCount > 0 ? (
              <StaticStars value={avgRating} count={ratingCount} size="md" />
            ) : (
              <span className="text-xs text-muted">No ratings yet</span>
            )}
          </div>

          {communityRating && communityRating.count > 0 && (
            <p className="mb-2 text-xs text-muted">
              Community rating: {communityRating.avg.toFixed(1)}★ ({communityRating.count})
            </p>
          )}

          {sharedByName && (
            <p className="mb-2 text-xs text-muted">Shared by {sharedByName}</p>
          )}

          <div className="mb-3 print:hidden">
            <ShareRecipeControl
              recipeId={id}
              isOwner={isOwner}
              isShared={recipe.is_shared}
              hasImage={!!recipe.image_url && !recipe.image_is_stock}
            />
          </div>

          {recipe.tags?.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {recipe.tags.map((tag: string) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand-dark"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {recipe.prep_note && (
            <div className="mb-4 flex gap-2 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm">
              <AlarmClock className="h-4 w-4 shrink-0 text-warn" />
              <div>
                <p className="font-medium text-warn">Prep ahead</p>
                <p className="text-foreground">{recipe.prep_note}</p>
              </div>
            </div>
          )}

          {recipe.description && <p className="mb-4 text-sm">{recipe.description}</p>}

          <div className="mt-auto space-y-4 rounded-xl border border-border bg-surface p-4 shadow-sm print:hidden">
            <CookNowButton recipeId={id} />
            <AddToPlanForm
              recipeId={id}
              baseServings={recipe.servings}
              tags={recipe.tags}
              cookingMachine={household.cooking_machine}
            />
            <div className="border-t border-border pt-3">
              <InteractiveStars recipeId={id} initialRating={myRating} />
            </div>
          </div>
        </div>
      </div>

      {(() => {
        const stats = [
          recipe.total_time_minutes
            ? { icon: Clock, label: "Time", value: `${recipe.total_time_minutes} min` }
            : null,
          { icon: UtensilsCrossed, label: "Servings", value: String(recipe.servings) },
          recipe.calories
            ? { icon: Flame, label: "Calories", value: `${recipe.calories} kcal` }
            : null,
          recipe.protein_g
            ? { icon: Dumbbell, label: "Protein", value: `${recipe.protein_g} g` }
            : null,
          costEstimate
            ? {
                icon: Wallet,
                label: "Cost/serving",
                value: formatMoney(costEstimate.costPerServing, household.region),
              }
            : null,
        ].filter((x) => x !== null);
        return (
          <dl className="mb-6 flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border shadow-sm">
            {stats.map((st) => (
              <Stat
                key={st.label}
                icon={st.icon}
                label={st.label}
                value={st.value}
                // Four wrap as 2 + 2 on phones; other counts fit three to a row.
                className={stats.length === 4 ? "min-w-[40%]" : "min-w-[30%]"}
              />
            ))}
          </dl>
        );
      })()}

      {costEstimate && costEstimate.pricedCount < costEstimate.totalCount && (
        <p className="mb-6 -mt-3 text-xs text-muted">
          Cost estimated from {costEstimate.pricedCount} of {costEstimate.totalCount}{" "}
          ingredients with a known price from past receipts.
        </p>
      )}

      <div className="grid lg:grid-cols-[2fr_3fr] lg:items-start lg:gap-8">
        <div className="mb-8">
          <ScaledIngredients
            ingredients={ingredients}
            baseServings={recipe.servings}
            tags={recipe.tags}
            cookingMachine={household.cooking_machine}
            pantryItems={pantryItems ?? []}
          />
        </div>

        {recipe.method && (
          <div className="mb-8">
            <h2 className="mb-3 font-medium">Method</h2>
            <ol className="space-y-4 rounded-xl border border-border bg-surface p-4 text-[15px] leading-relaxed shadow-sm">
              {recipe.method
                .split("\n")
                .map((line: string) => line.replace(/^\d+\.\s*/, "").trim())
                .filter(Boolean)
                .map((step: string, i: number) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex mt-px h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand-dark">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
            </ol>
          </div>
        )}
      </div>

      {recipe.equipment && (
        <div className="mb-8 rounded-xl border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-2 font-medium">Equipment / settings</h2>
          <p className="text-sm text-muted">{recipe.equipment}</p>
        </div>
      )}

      {(recipe.calories || recipe.protein_g) && (
        <div className="mb-4 rounded-xl border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-2 font-medium">Nutrition (estimated per serving)</h2>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
            <NutriStat label="Calories" value={recipe.calories} unit="kcal" />
            <NutriStat label="Protein" value={recipe.protein_g} unit="g" />
            <NutriStat label="Carbs" value={recipe.carbs_g} unit="g" />
            <NutriStat label="Fat" value={recipe.fat_g} unit="g" />
            <NutriStat label="Fibre" value={recipe.fibre_g} unit="g" />
          </div>
          <p className="mt-3 text-xs text-muted">
            {recipe.nutrition_note ?? "Estimates only, not laboratory-tested."}
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  className: string;
}) {
  return (
    <div className={`flex-1 bg-surface px-3 py-3 text-center sm:min-w-0 ${className}`}>
      <dt className="flex items-center justify-center gap-1.5 text-xs text-muted">
        <Icon className="h-3.5 w-3.5 shrink-0 text-brand" />
        {label}
      </dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function NutriStat({
  label,
  value,
  unit,
}: {
  label: string;
  value: number | null;
  unit: string;
}) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="font-medium">{value != null ? `${value}${unit}` : "-"}</p>
    </div>
  );
}
