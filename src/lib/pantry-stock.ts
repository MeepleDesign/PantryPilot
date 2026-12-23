/**
 * Matches recipe ingredients to pantry food the way a person would: "Baby
 * spinach" is spinach, 1 kg covers 400 g, and a can is about 400 g. Only used
 * to choose and explain meals. Shopping lists need exact units, so they use
 * ingredientKey instead.
 */

const DESCRIPTORS = new Set(
  (
    "baby young organic free range extra mature semi skimmed whole reduced low fat super firm natural light dark " +
    "dried dry tinned tin canned can toasted roasted salted unsalted smooth shelled giant plain british italian fresh frozen " +
    "chopped diced sliced slice minced crushed grated peeled cooked chilled raw large small medium ripe finely " +
    "thinly roughly boneless skinless leaf sieved easy cook new wild pitted and or of style"
  ).split(" "),
);

/** Different names for the same thing, applied after descriptors are removed. */
const SAME_FOOD: [RegExp, string][] = [
  [/^(red|brown|white|yellow) onion$/, "onion"],
  [/^(chestnut|shiitake|button|closed cup|portobello) mushroom$/, "mushroom"],
  [/^((basmati|jasmine|long|short|grain|white) )+rice$/, "rice"],
  [/^(penne|fusilli|rigatoni|farfalle|shell)( pasta)?$|^pasta (shell|rigatoni).*$/, "pasta"],
  [/^garden pea$/, "pea"],
  [/^tenderstem broccoli$/, "broccoli"],
  [/^edamame bean$/, "edamame"],
  [/^cheddar cheese$/, "cheddar"],
  [/^tamari soy sauce$/, "soy sauce"],
  [/^vegetable stock (cube|pot)$/, "vegetable stock"],
  [/^tomato passata$/, "passata"],
  [/^(greek )?yogurt$/, "yogurt"],
];

function singular(word: string): string {
  if (word.length <= 3 || /(ss|us|as)$/.test(word)) return word;
  if (word === "leaves") return "leaf";
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.endsWith("oes")) return word.slice(0, -2);
  return word.endsWith("s") ? word.slice(0, -1) : word;
}

export function foodName(name: string): string {
  const text = name.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/yoghurt/g, "yogurt");
  // Tinned tomatoes and fresh ones aren't interchangeable, so keep them apart.
  if (/\b(chopped|tinned|canned|plum|pomodorini)\b.*\btomato(es)?\b/.test(text)) return "tinned tomato";
  const food = text
    .split(/,| in | with /)[0]
    .replace(/[^a-z\s-]/g, " ")
    .split(/[\s-]+/)
    .filter(Boolean)
    .map(singular)
    .filter((word) => !DESCRIPTORS.has(word))
    .join(" ");
  return SAME_FOOD.find(([pattern]) => pattern.test(food))?.[1] ?? food;
}

/** Rough weight in grams of one of something, for "4 onions" against "150 g". */
const GRAMS_EACH: Record<string, number> = {
  onion: 150, carrot: 80, "red pepper": 160, "yellow pepper": 160, courgette: 200, aubergine: 300,
  potato: 200, "sweet potato": 250, lettuce: 400, broccoli: 350, cauliflower: 600, leek: 150, garlic: 50,
};

/** Grams or millilitres, treated alike, or null when the unit can't be compared. */
function toGrams(food: string, quantity: number, unit: string | null): number | null {
  switch ((unit ?? "each").toLowerCase().replace(/s$/, "")) {
    case "g":
    case "ml":
      return quantity;
    case "kg":
    case "l":
      return quantity * 1000;
    case "oz":
    case "fl oz":
      return quantity * 28;
    case "lb":
      return quantity * 454;
    case "pint":
      return quantity * 568;
    case "tbsp":
      return quantity * 15;
    case "tin":
    case "can":
      return quantity * 400;
    case "clove":
      return quantity * 5;
    case "each":
    case "":
      return food in GRAMS_EACH ? quantity * GRAMS_EACH[food] : null;
    default:
      return null;
  }
}

/** Things most kitchens have, or that are used by the pinch: not worth planning around. */
const STAPLE =
  /\b(salt|water|oil|sugar|vinegar|stock|spice|masala|paprika|cumin|turmeric|cinnamon|nutmeg|allspice|sumac|oregano|chilli flakes|cornflour|bay leaf|berbere|ras el hanout|pul biber)\b|\b(black|sichuan|white) pepper\b|\b(ground|dried) (coriander|thyme|basil|ginger)\b|\bpowder\b|\bseeds?\b/i;

export type NeededIngredient = {
  ingredient_name: string;
  quantity: number | null;
  unit: string | null;
};

export function isStaple(ingredient: NeededIngredient): boolean {
  return /^(tsp|pinch)$/i.test(ingredient.unit ?? "") || STAPLE.test(ingredient.ingredient_name);
}

export type StockItem = {
  ingredient_name: string;
  quantity: number;
  unit: string | null;
  expiry_date: string | null;
  storage_location: string;
};

/** What a meal would take from the pantry: `share` is the fraction of that item it uses. */
export type Usage = { item: StockItem; share: number };

/**
 * The pantry as it will be once planned meals have used their share, so one
 * bag of spinach isn't promised to three dinners.
 */
export class PantryStock {
  /** Fraction of each pantry item still unspoken for. */
  private left = new Map<StockItem, number>();
  private byFood = new Map<string, StockItem[]>();

  constructor(items: StockItem[]) {
    // Soonest use-by first; undated last.
    const sorted = [...items].sort((a, b) =>
      (a.expiry_date ?? "9999").localeCompare(b.expiry_date ?? "9999"),
    );
    for (const item of sorted) {
      if (Number(item.quantity) <= 0) continue;
      this.left.set(item, 1);
      const food = foodName(item.ingredient_name);
      this.byFood.set(food, [...(this.byFood.get(food) ?? []), item]);
    }
  }

  /** How much of one ingredient (0 to 1) the pantry covers on a date, and from what. */
  check(need: NeededIngredient, multiplier: number, date: string) {
    const food = foodName(need.ingredient_name);
    const wanted =
      need.quantity == null ? null : toGrams(food, Number(need.quantity) * multiplier, need.unit);
    const uses: Usage[] = [];
    let covered = 0;
    for (const item of this.byFood.get(food) ?? []) {
      if (covered >= 1) break;
      const left = this.left.get(item) ?? 0;
      // Never plan to use something after its date.
      if (left <= 0 || (item.expiry_date && item.expiry_date.slice(0, 10) < date)) continue;
      const sameUnit = (item.unit ?? "").toLowerCase() === (need.unit ?? "").toLowerCase();
      const inStock = toGrams(food, Number(item.quantity), item.unit);
      let stockForNeed: number;
      if (wanted !== null && inStock !== null && wanted > 0) stockForNeed = inStock / wanted;
      else if (sameUnit && need.quantity)
        stockForNeed = Number(item.quantity) / (Number(need.quantity) * multiplier);
      // Can't compare ("1 pack" against "200 g"): count it as enough, once.
      else stockForNeed = 1;
      const take = Math.min(1 - covered, stockForNeed * left);
      covered += take;
      uses.push({ item, share: take / stockForNeed });
    }
    return { covered, uses };
  }

  use(uses: Usage[]) {
    for (const { item, share } of uses) {
      this.left.set(item, Math.max(0, (this.left.get(item) ?? 0) - share));
    }
  }
}
