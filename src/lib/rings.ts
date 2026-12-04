// Ring art in the style of the Product Impact logo: concentric rings split
// into coloured arc segments. Generated at build time and seeded, so a given
// article or episode always gets the same artwork.

// Palette sampled from the logo rings.
export const RING = {
  red: "#ef584d",
  orange: "#f39e4f",
  yellow: "#ecc94e",
  sky: "#689dc4",
  blue: "#45719d",
  green: "#6d966d",
  lavender: "#9992be",
  purple: "#8877a7",
  rust: "#a04f3c",
  brown: "#534643",
} as const;

export type RingColor = keyof typeof RING;
const ALL = Object.values(RING);
const CALM = [RING.brown, "#3a302c", "#2a2421"];

// One logo colour per canonical theme — used for kickers, card edges and art tint.
export const THEME_RING: Record<string, RingColor> = {
  "ai-product-strategy": "red",
  "agents-agentic-systems": "purple",
  "ux-experience-design-for-ai": "sky",
  "adoption-organizational-change": "orange",
  "evaluation-benchmarking": "green",
  "go-to-market-distribution": "yellow",
  "data-semantics-knowledge-foundations": "blue",
  "governance-risk-trust": "rust",
};

// Short theme names for kickers and compact lists.
export const THEME_SHORT: Record<string, string> = {
  "ai-product-strategy": "AI Product Strategy",
  "agents-agentic-systems": "Agents & Agentic",
  "ux-experience-design-for-ai": "UX for AI",
  "adoption-organizational-change": "Adoption & Change",
  "evaluation-benchmarking": "Evaluation",
  "go-to-market-distribution": "Go-to-Market",
  "data-semantics-knowledge-foundations": "Data & Knowledge",
  "governance-risk-trust": "Governance & Trust",
};

// Lighter text-safe variants for small labels on the dark background.
const TEXT_TINT: Partial<Record<RingColor, string>> = {
  purple: "#a99bd0",
  blue: "#7fa6cc",
  rust: "#cf7a62",
  green: "#8db88d",
  brown: "#9a8a84",
};

export function themeRingColor(themeSlug?: string | null): RingColor {
  return (themeSlug && THEME_RING[themeSlug]) || "red";
}

export function ringHex(c: RingColor): string {
  return RING[c];
}

export function ringTextHex(c: RingColor): string {
  return TEXT_TINT[c] ?? RING[c];
}

export function seedFrom(input: string | number): number {
  const s = String(input);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % 233280;
}

function rng(seed: number): () => number {
  let s = (seed * 9301 + 49297) % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export interface RingOptions {
  cx: number;
  cy: number;
  rMin: number;
  rMax: number;
  width: number;
  gap: number;
  seed: number;
  tint?: RingColor;
  /** Share of segments drawn in the tint colour (0–1). */
  tintBias?: number;
  segMin?: number;
  segMax?: number;
  /** Two-tone: only the tint and dark browns (quieter than full palette). */
  calm?: boolean;
  /** Angular range in radians; defaults to a full circle. */
  from?: number;
  to?: number;
}

/** SVG <path> elements for one ring artwork. */
export function ringPaths(o: RingOptions): string {
  const r = rng(o.seed);
  const segMin = o.segMin ?? 2, segMax = o.segMax ?? 5;
  const from = o.from ?? 0, to = o.to ?? Math.PI * 2;
  const tintBias = o.tintBias ?? 0.45;
  let out = "";
  for (let rad = o.rMax; rad >= o.rMin; rad -= o.width + o.gap) {
    const n = segMin + Math.floor(r() * (segMax - segMin + 1));
    const cuts = [from];
    for (let i = 1; i < n; i++) cuts.push(from + (to - from) * (i / n + ((r() - 0.5) / n) * 0.8));
    cuts.push(to);
    for (let i = 0; i < n; i++) {
      const pool = o.calm ? CALM : ALL;
      const col = o.tint && r() < tintBias ? RING[o.tint] : pool[Math.floor(r() * pool.length)];
      out += `<path d="${arcPath(o.cx, o.cy, rad, cuts[i] + 0.012, cuts[i + 1] - 0.012)}" stroke="${col}" stroke-width="${o.width}" fill="none"/>`;
    }
  }
  return out;
}

/** Horizontal band of coloured segments — the rings laid flat. */
export function stripeRects(seed: number, width: number, height: number, rows = 1): string {
  const r = rng(seed);
  const rowH = height / rows;
  let out = "";
  for (let row = 0; row < rows; row++) {
    let x = row ? -40 : 0;
    while (x < width) {
      const w = 30 + r() * 170;
      out += `<rect x="${x.toFixed(1)}" y="${(row * rowH).toFixed(1)}" width="${(w - 3).toFixed(1)}" height="${(rowH - (rows > 1 ? 1.5 : 0)).toFixed(1)}" fill="${ALL[Math.floor(r() * ALL.length)]}"/>`;
      x += w;
    }
  }
  return out;
}
