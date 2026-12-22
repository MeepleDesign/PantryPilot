/** Supermarket sections, in the order most UK stores are walked. */
export const AISLES = [
  "Fruit, veg & herbs",
  "Bakery",
  "Meat & fish",
  "Dairy, eggs & chilled",
  "Pasta, rice & pulses",
  "Tins & jars",
  "Spices, oils & sauces",
  "Baking, nuts & snacks",
  "Drinks",
  "Frozen",
  "Household",
  "Everything else",
] as const;

export type Aisle = (typeof AISLES)[number];

/**
 * Checked top to bottom, first match wins, so exceptions ("coconut milk",
 * "black pepper", "peanut butter") sit above the general words they contain.
 */
const RULES: [RegExp, Aisle][] = [
  [/\bfrozen\b|ice cream|ice lolly|fish fingers|oven chips/, "Frozen"],
  [
    /toilet|kitchen roll|bin bag|washing|detergent|bleach|\bsoap|shampoo|toothpaste|nappies|foil|cling ?film|sponge|batter(y|ies)|cat food|dog food/,
    "Household",
  ],
  // Exceptions that would otherwise match a fresh or chilled word
  [/coconut (milk|cream)|creamed coconut|hearts of palm|jackfruit/, "Tins & jars"],
  [/\b(tin|tins|tinned|can|canned)\b|passata|chopped tomato|tomato pur[ée]e|sweetcorn|olives|gherkin|\bjam\b|honey|marmite|baked beans/, "Tins & jars"],
  [/(peanut|almond|cashew|nut) butter/, "Tins & jars"],
  [/butter ?beans?/, "Pasta, rice & pulses"],
  [/\bstock\b|bouillon|gravy/, "Spices, oils & sauces"],
  [/\b(oil|vinegar|sauce|ketchup|mayonnaise|mayo|mustard|pesto|relish|chutney|sriracha|gochujang|doubanjiang|kecap|miso|tahini|harissa|cooking spray)\b|\bpaste\b/, "Spices, oils & sauces"],
  [/\b(oat|soy|soya|almond) milk\b/, "Dairy, eggs & chilled"],
  [/\bgnocchi\b/, "Dairy, eggs & chilled"],
  [/dried (apricot|fruit|cranberr|date|fig)|raisin|sultana/, "Baking, nuts & snacks"],
  [/\b(dried|ground)\b.*\b(basil|oregano|thyme|coriander|cumin|parsley|rosemary|sage|mint|dill|chilli|ginger|paprika|cinnamon|turmeric|mushrooms?)\b/, "Spices, oils & sauces"],
  [
    /\bsalt\b|(black|white|cayenne|sichuan) pepper|^pepper$|peppercorn|spice|paprika|cumin|turmeric|cinnamon|nutmeg|allspice|cardamom|masala|marsala|\bsumac|bay lea|(chilli|curry|garlic|onion) (powder|flakes|granules)|pul biber|ras el hanout|(coriander|fennel|mustard) seed|star anise|^(whole |ground )?cloves$/,
    "Spices, oils & sauces",
  ],
  [
    /\b(ale|beer|lager|wine|cider|juice drink|cola|lemonade|squash drink|water|coffee|tea|orange juice|apple juice)\b/,
    "Drinks",
  ],
  // Chilled and dairy
  [
    /tofu|tempeh|houmous|hummus|\b(eggs?|milk|butter|cheese|cream|yogh?urt|cheddar|mozzarella|feta|parmesan|paneer|ricotta|halloumi|quark|mascarpone|brie|pastry|margarine|cr[èe]me fra[iî]che)\b/,
    "Dairy, eggs & chilled",
  ],
  [
    /\b(chicken|beef|pork|lamb|turkey|duck|bacon|ham|sausages?|mince|steak|chorizo|salami|fish|salmon|tuna|cod|haddock|prawns?|mackerel|anchov(y|ies))\b/,
    "Meat & fish",
  ],
  [/breadcrumb|\bflour\b|cornflour|\bsugar\b|yeast|baking|bicarbonate|vanilla|chocolate|cocoa|syrup|\bnuts?\b|almond|cashew|walnut|pecan|pistachio|\bseeds?\b|crisps|biscuit|cracker/, "Baking, nuts & snacks"],
  [/\b(bread|rolls?|baps?|bagels?|wraps?|tortillas?|naans?|pitt?as?|chapatis?|baguettes?|ciabatta|sourdough|crumpets?|croissants?|buns?|flatbreads?|loaf)\b/, "Bakery"],
  [
    /\b(pasta|spaghetti|macaroni|penne|fusilli|rigatoni|orzo|lasagne|tagliatelle|noodles?|rice|quinoa|couscous|bulgur|barley|oats|cereal|granola|lentils?|chickpeas?|polenta)\b|(black|kidney|cannellini|haricot|pinto|borlotti|mixed) beans?/,
    "Pasta, rice & pulses",
  ],
  [
    /garlic|onion|shallot|leek|carrot|potato|tomato|pepper|chill(i|ies)|courgette|aubergine|broccoli|cauliflower|cabbage|kale|spinach|lettuce|salad|rocket|cucumber|celery|mushroom|squash|pumpkin|beetroot|parsnip|swede|turnip|radish|fennel|asparagus|mangetout|sugar snap|\bpeas?\b|edamame|beans?\b|bean ?sprouts?|pak choi|ginger|lemongrass|lime|lemon|orange|apple|banana|berr(y|ies)|grape|mango|pineapple|melon|pear|peach|plum|avocado|basil|coriander|parsley|mint|thyme|rosemary|chives|dill|\bsage\b|herbs?\b|\bveg\b|vegetable|fruit|galangal/,
    "Fruit, veg & herbs",
  ],
];

export function aisleFor(ingredientName: string): Aisle {
  // Notes in brackets ("cheddar cheese (milk)") describe the item, not its aisle.
  const name = ingredientName.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  return RULES.find(([pattern]) => pattern.test(name))?.[1] ?? "Everything else";
}

/** Groups items by aisle in walking order, dropping empty aisles. */
export function groupByAisle<T extends { ingredient_name: string }>(
  items: T[],
): { aisle: Aisle; items: T[] }[] {
  const groups = new Map<Aisle, T[]>();
  for (const item of items) {
    const aisle = aisleFor(item.ingredient_name);
    groups.set(aisle, [...(groups.get(aisle) ?? []), item]);
  }
  return AISLES.flatMap((aisle) => {
    const found = groups.get(aisle);
    return found ? [{ aisle, items: found }] : [];
  });
}
