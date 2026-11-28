/**
 * Prep/descriptor words that don't change what the ingredient actually is —
 * stripped before matching so "boneless skinless chicken breasts" lines up
 * with a pantry item just called "chicken breast".
 */
const PREP_WORDS = new Set([
  "fresh",
  "frozen",
  "dried",
  "chopped",
  "diced",
  "sliced",
  "minced",
  "crushed",
  "grated",
  "peeled",
  "cooked",
  "raw",
  "large",
  "small",
  "medium",
  "ripe",
  "finely",
  "thinly",
  "roughly",
  "boneless",
  "skinless",
  "whole",
  "extra",
]);

/** Simple English de-pluralizer — good enough for grocery nouns, not a full stemmer. */
function singularize(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.endsWith("ves")) return word.slice(0, -3) + "f";
  if (word.endsWith("oes")) return word.slice(0, -2);
  if (/(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("ss") || word.endsWith("us")) return word;
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

/**
 * Normalizes an ingredient (or unit) name for matching across pantry items,
 * recipe ingredients, key ingredients and the shopping list. Two names that
 * read the same to a person but were typed differently — "Red Onions",
 * "red onion (diced)", "Onions, red" — should normalize to the same key.
 * Only ever used as an internal comparison key, never shown to the user, so
 * imperfect stemming on rare words is fine as long as it's consistent.
 */
export function normalizeIngredientName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[,./]/g, " ")
    .replace(/[^a-z\s-]/g, " ")
    .trim();

  const words = cleaned
    .split(/[\s-]+/)
    .filter(Boolean)
    .filter((w) => !PREP_WORDS.has(w))
    .map(singularize);

  return words.join(" ");
}

/**
 * True when two ingredient names share enough words to plausibly be the same
 * thing (e.g. "Baby Spinach" vs "Spinach") but are NOT an exact normalized
 * match — callers should check equality separately and treat that as a
 * stronger signal than this.
 */
export function similarIngredientNames(a: string, b: string): boolean {
  const na = normalizeIngredientName(a);
  const nb = normalizeIngredientName(b);
  if (na === nb) return false;
  if (!na || !nb) return false;

  const wordsOf = (s: string) => new Set(s.split(/\s+/).filter(Boolean));
  const wa = wordsOf(na);
  const wb = wordsOf(nb);
  if (wa.size === 0 || wb.size === 0) return false;

  const shared = [...wa].filter((w) => wb.has(w));
  const overlapRatio = shared.length / Math.min(wa.size, wb.size);
  return overlapRatio >= 0.5 || na.includes(nb) || nb.includes(na);
}
