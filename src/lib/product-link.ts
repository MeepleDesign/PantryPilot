import { asText, collectJsonLdNodes } from "@/lib/json-ld";

const SMALL_WORDS = new Set(["a", "and", "in", "of", "on", "or", "the", "with", "for", "to"]);

/** "ocado-british-milk-4-pints-78914011" -> "Ocado British Milk 4 Pints" */
function nameFromSlug(slug: string): string {
  const words = slug
    .replace(/\.html?$/i, "")
    .replace(/(-\d{5,})+$/, "") // product number
    .replace(/^m-s-/i, "M&S-")
    .split(/[-_+\s]+/)
    .filter(Boolean);
  return words
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w.toLowerCase()) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

/** Most supermarkets put the product's name in its address (Tesco doesn't). */
export function nameFromUrl(url: URL): string | null {
  const slugs = url.pathname
    .split("/")
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    // At least two real words, which rules out "en-GB", "gol-ui" and ids.
    .filter((part) => (part.match(/[a-z]{3,}/gi) ?? []).length >= 2 && /[-_+\s]/.test(part));
  const slug = slugs.at(-1);
  return slug ? nameFromSlug(slug).slice(0, 200) : null;
}

/**
 * Splits pasted text into a link and a name. Handles a bare link, and the
 * "Product name https://…" text that shops' share buttons produce.
 */
export function parsePastedLink(text: string): { url: string; name: string | null } | null {
  const found = text.match(/https?:\/\/\S+|\bwww\.\S+/i)?.[0];
  if (!found) return null;
  const address = found.replace(/^http:/i, "https:").replace(/^www\./i, "https://www.");
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  if (!url.hostname.includes(".")) return null;
  const sharedName = text
    .replace(found, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s"'“”:–-]+|[\s"'“”:–-]+$/g, "")
    .slice(0, 200);
  return { url: url.href, name: sharedName || nameFromUrl(url) };
}

function decodeEntities(text: string): string {
  const named: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", pound: "£" };
  return text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (whole, dec, hex, name) => {
    const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : null;
    if (code !== null) return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    return named[name.toLowerCase()] ?? whole;
  });
}

/** The product's name from its page: structured data first, then the page title. */
export function nameFromHtml(html: string): string | null {
  const product = collectJsonLdNodes(html).find((node) =>
    [node["@type"]].flat().some((t) => typeof t === "string" && /^product/i.test(t)),
  );
  const ogTag = html.match(/<meta\b[^>]*\bproperty=["']og:title["'][^>]*>/i)?.[0];
  const title =
    asText(product?.name) ??
    ogTag?.match(/\bcontent=(["'])(.*?)\1/i)?.[2] ??
    html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  // Drop the shop's own name after a bar: "Chopped Tomatoes 400g | Shop".
  const name = decodeEntities(title ?? "").split(/\s+[|–—]\s+/)[0].replace(/\s+/g, " ").trim();
  return name.slice(0, 200) || null;
}
