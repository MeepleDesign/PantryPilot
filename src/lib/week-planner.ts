import { formatShortDate } from "@/lib/format-date";
import { isStaple, type NeededIngredient, PantryStock, type StockItem, type Usage } from "@/lib/pantry-stock";

export type PlannerRecipe = {
  id: string;
  name: string;
  cuisine: string | null;
  servings: number;
  ingredients: NeededIngredient[];
};

export type PlannedMeal = { date: string; recipeId: string; multiplier: number };

export type Pick = { date: string; recipe: PlannerRecipe; reason: string };

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY_MS);

/** Food this close to its date is worth choosing a dinner for. */
const USE_SOON_DAYS = 7;
/** Using less of an item than this (a splash of milk, a leftover scrap) doesn't count as using it up. */
const WORTHWHILE_SHARE = 0.1;

/**
 * Chooses dinners for the given dates, earliest first, so food that goes off
 * soonest is used first. Each choice uses up its share of the pantry before
 * the next is made.
 */
export function pickDinners({
  dates,
  specialDates,
  candidates,
  allRecipes,
  pantry,
  planned,
  recentRecipeIds,
  avoidRecipeIds = [],
  ratings,
  servings,
  today,
  random = Math.random,
}: {
  dates: string[];
  specialDates: string[];
  candidates: PlannerRecipe[];
  /** Includes recipes that aren't candidates, to work out what planned meals use. */
  allRecipes: PlannerRecipe[];
  pantry: StockItem[];
  /** Meals already in the plan, which have first call on the pantry. */
  planned: PlannedMeal[];
  recentRecipeIds: string[];
  /** Never pick these, e.g. ones just swapped away. */
  avoidRecipeIds?: string[];
  ratings: Map<string, number>;
  servings: number;
  today: string;
  random?: () => number;
}): Pick[] {
  const stock = new PantryStock(pantry);
  const byId = new Map(allRecipes.map((r) => [r.id, r]));
  const cuisineOn = new Map<string, string | null>();
  for (const meal of [...planned].sort((a, b) => a.date.localeCompare(b.date))) {
    const recipe = byId.get(meal.recipeId);
    if (!recipe) continue;
    cuisineOn.set(meal.date, recipe.cuisine);
    for (const need of recipe.ingredients) {
      stock.use(stock.check(need, meal.multiplier, meal.date).uses);
    }
  }

  const recent = new Set(recentRecipeIds);
  const avoid = new Set(avoidRecipeIds);
  const thisWeek = new Set(planned.map((m) => m.recipeId));
  const picks: Pick[] = [];

  for (const date of [...dates].sort()) {
    const allowed = candidates.filter((r) => !avoid.has(r.id));
    const unused = allowed.filter((r) => !thisWeek.has(r.id));
    const special = specialDates.includes(date);
    const neighbours = [-1, 1].map((n) =>
      cuisineOn.get(new Date(Date.parse(date) + n * DAY_MS).toISOString().slice(0, 10)),
    );

    let best: { score: number; recipe: PlannerRecipe; uses: Usage[]; reason: string } | null = null;
    // Repeat a dinner only when there's nothing else left.
    for (const recipe of unused.length > 0 ? unused : allowed) {
      const multiplier = servings / (recipe.servings || servings);
      const main = recipe.ingredients.filter((i) => !isStaple(i));
      const checks = main.map((need) => stock.check(need, multiplier, date));
      const uses = checks.flatMap((c) => c.uses);
      const have = checks.filter((c) => c.covered >= 0.9).length;
      const coverage = main.length ? checks.reduce((sum, c) => sum + c.covered, 0) / main.length : 0;

      const goingOff = uses.filter(
        (u) =>
          u.item.expiry_date &&
          daysBetween(today, u.item.expiry_date) <= USE_SOON_DAYS &&
          u.share >= WORTHWHILE_SHARE,
      );
      const urgency = goingOff.reduce(
        (sum, u) => sum + 1 - daysBetween(date, u.item.expiry_date!) / (USE_SOON_DAYS + 1),
        0,
      );
      // Few people enter dates, so undated fridge food gets a gentler push.
      const fridge = uses.filter((u) => !u.item.expiry_date && u.item.storage_location === "fridge");
      const rating = ratings.get(recipe.id);

      const score =
        (special ? 1 : 4) * urgency +
        (special ? 1 : 4) * coverage +
        (special ? 0 : 0.3) * Math.min(fridge.length, 3) +
        (special ? 2.5 : 0.5) * ((rating ?? 3) - 3) -
        (recent.has(recipe.id) ? 3 : 0) -
        (recipe.cuisine && neighbours.includes(recipe.cuisine) ? 1 : 0) +
        // Enough to vary the plan each time without beating a clearly better choice.
        random() * 0.75;

      if (!best || score > best.score) {
        best = {
          score,
          recipe,
          uses,
          reason: explain({ goingOff, have, total: main.length, rating, special }),
        };
      }
    }
    if (!best) continue;

    stock.use(best.uses);
    thisWeek.add(best.recipe.id);
    cuisineOn.set(date, best.recipe.cuisine);
    picks.push({ date, recipe: best.recipe, reason: best.reason });
  }
  return picks;
}

function explain({
  goingOff,
  have,
  total,
  rating,
  special,
}: {
  goingOff: Usage[];
  have: number;
  total: number;
  rating: number | undefined;
  special: boolean;
}): string {
  if (special && rating !== undefined && rating >= 4) return `You rated it ${rating.toFixed(1)}`;
  if (goingOff.length > 0) {
    const soonest = [...new Set(goingOff.map((u) => u.item))]
      .sort((a, b) => a.expiry_date!.localeCompare(b.expiry_date!))
      .slice(0, 2);
    const names = soonest.map((i) => i.ingredient_name.toLowerCase().trim()).join(" and ");
    return `Uses your ${names} by ${formatShortDate(soonest[0].expiry_date, true)}`;
  }
  if (total > 0 && have === total) return "You have all the main ingredients";
  if (have > 0) return `You have ${have} of ${total} main ingredients`;
  if (rating !== undefined && rating >= 4) return `You rated it ${rating.toFixed(1)}`;
  return "You'll need to shop for this one";
}
