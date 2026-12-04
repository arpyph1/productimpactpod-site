// Combine a CMS-authored JSON-LD override with the generated schema.
// The CMS object can add fields, but computed fields (dates, image, URLs)
// always come from current data so a stale override can't clobber them.
// Arrays or @graph documents are emitted as a separate block instead.
export function mergeSchema(generated: Record<string, unknown>, cms: unknown): object[] {
  if (!cms || typeof cms !== "object") return [generated];
  if (Array.isArray(cms) || "@graph" in (cms as object)) return [generated, cms as object];
  const defined = Object.fromEntries(Object.entries(generated).filter(([, v]) => v !== undefined));
  return [{ ...(cms as Record<string, unknown>), ...defined }];
}
