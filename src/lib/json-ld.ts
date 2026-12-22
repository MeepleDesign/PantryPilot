export type JsonLdNode = Record<string, unknown>;

/** Every schema.org node published in a page. */
export function collectJsonLdNodes(html: string): JsonLdNode[] {
  const nodes: JsonLdNode[] = [];
  const scriptRegex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html))) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && typeof item === "object") {
          if (Array.isArray((item as JsonLdNode)["@graph"])) {
            nodes.push(...((item as JsonLdNode)["@graph"] as JsonLdNode[]));
          } else {
            nodes.push(item as JsonLdNode);
          }
        }
      }
    } catch {
      // Malformed JSON-LD block, skip it.
    }
  }
  return nodes;
}

export function asText(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (Array.isArray(value)) return asText(value[0]);
  if (value && typeof value === "object" && "name" in (value as JsonLdNode)) {
    return asText((value as JsonLdNode).name);
  }
  return null;
}
