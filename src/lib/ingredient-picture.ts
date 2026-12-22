import type { FoodArtId } from "@/components/food-art";
import { aisleFor, type Aisle } from "@/lib/aisles";

const FRESH: Aisle = "Fruit, veg & herbs";
const CHILLED: Aisle = "Dairy, eggs & chilled";

/**
 * Only names the drawing really matches: the food has to be the last word and
 * in the expected aisle, so "lemon juice" or a green pepper gets no picture.
 */
const PICTURES: [RegExp, Aisle, FoodArtId][] = [
  [/^(?!.*(sun.?dried|green)).*\btomato(es)?$/, FRESH, "tomato"],
  [/\blemons?$/, FRESH, "lemon"],
  [/\bavocados?$/, FRESH, "avocado"],
  [/\bmushrooms?$/, FRESH, "mushroom"],
  [/\bcarrots?$/, FRESH, "carrot"],
  [/\b(aubergine|eggplant)s?$/, FRESH, "eggplant"],
  [/^(?!.*green).*\bchill?i(es|s)?$/, FRESH, "chilli"],
  [/\bstrawberr(y|ies)$/, FRESH, "strawberry"],
  [/^(garden |fresh )?peas$/, FRESH, "pea"],
  [/^watermelons?$/, FRESH, "watermelon"],
  [/^cherr(y|ies)$/, FRESH, "cherries"],
  [/^((red|bell|sweet|romano) )*peppers?$/, FRESH, "pepper"],
  [/^((brown|yellow|large|small|medium) )*onions?$/, FRESH, "onion"],
  [/^(?!.*sweet).*\bpotato(es)?$/, FRESH, "potato"],
  [/\beggs?$/, CHILLED, "egg"],
  [/\bmilk$/, CHILLED, "milk"],
  [/\b(cheddar|gouda|gruy[eè]re|emmental)( cheese)?$|^cheese$/, CHILLED, "cheese"],
  [/^((white|brown|wholemeal|sliced) )*(bread|loaf|sourdough)$/, "Bakery", "toast"],
  [/\bcoffee$/, "Drinks", "coffee"],
];

export function ingredientPicture(ingredientName: string): FoodArtId | null {
  const name = ingredientName.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const aisle = aisleFor(ingredientName);
  return PICTURES.find(([pattern, where]) => where === aisle && pattern.test(name))?.[2] ?? null;
}
