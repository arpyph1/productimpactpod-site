// Page-level colour choice for hub pages (topics, tags) that aren't tied
// to a single theme: use the ring colour of the most common theme.
import { themeRingColor, type RingColor } from "./rings";

export function dominantThemeColor(articles: Array<{ themes?: string[] | null }>): RingColor {
  const counts = new Map<string, number>();
  for (const a of articles) {
    const t = a.themes?.[0];
    if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  let best: string | undefined;
  let max = 0;
  for (const [t, n] of counts) if (n > max) { best = t; max = n; }
  return themeRingColor(best);
}
