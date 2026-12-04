// Fetch active article_ads from Supabase and inject their HTML into
// article body strings. Uses the public anon key — ads are public reads.

import { createClient } from "@supabase/supabase-js";
import { normalizeImageUrl } from "./assets";

export interface ArticleAdBullet {
  label: string;
  url: string;
}

export interface ArticleAd {
  id: string;
  title: string;
  active: boolean;
  logo_url: string | null;
  logo_link: string | null;
  logo_alt: string | null;
  headline: string;
  eyebrow: string | null;
  bullets: ArticleAdBullet[];
  position_heading: number;
  display_order: number;
}

let _adsCache: ArticleAd[] | null = null;

export async function getActiveArticleAds(): Promise<ArticleAd[]> {
  if (_adsCache) return _adsCache;
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const sb = createClient(url, key);
  const { data } = await sb
    .from("article_ads")
    .select("*")
    .eq("active", true)
    .order("position_heading", { ascending: true })
    .order("display_order", { ascending: true });
  _adsCache = (data ?? []) as ArticleAd[];
  return _adsCache;
}

// Escape HTML entities in attribute values.
function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Append UTM tracking so the target site can attribute traffic back to
// productimpactpod.com. utm_content carries the bullet label so each
// CTA is distinguishable in the destination's analytics.
function withUtm(url: string, campaign: string, content?: string): string {
  if (!url || url === "#") return url;
  try {
    const u = new URL(url);
    if (!u.searchParams.has("utm_source"))   u.searchParams.set("utm_source", "productimpactpod");
    if (!u.searchParams.has("utm_medium"))   u.searchParams.set("utm_medium", "article-ad");
    if (!u.searchParams.has("utm_campaign")) u.searchParams.set("utm_campaign", campaign);
    if (content && !u.searchParams.has("utm_content")) u.searchParams.set("utm_content", content);
    return u.toString();
  } catch {
    return url;
  }
}

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

export function buildAdHtml(ad: ArticleAd): string {
  const campaign = slugify(ad.title) || "article-ad";
  const adId = esc(ad.id);

  const logoHtml = ad.logo_url
    ? `<a href="${esc(withUtm(ad.logo_link ?? "#", campaign, "logo"))}" target="_blank" rel="noopener sponsored" data-ad-id="${adId}" aria-label="${esc(ad.logo_alt ?? "Partner")}" class="ph1-ad-logo-link">
        <img src="${esc(normalizeImageUrl(ad.logo_url))}" alt="${esc(ad.logo_alt ?? "")}" loading="lazy" class="ph1-ad-logo" />
      </a>`
    : "";

  const bulletsHtml = (ad.bullets ?? [])
    .map(b => `<li>
      <a href="${esc(withUtm(b.url, campaign, slugify(b.label)))}" target="_blank" rel="noopener sponsored" data-ad-id="${adId}" class="ph1-ad-bullet-link">
        <span>${esc(b.label)}</span><span class="ph1-ad-arrow" aria-hidden="true">&#8599;</span>
      </a>
    </li>`)
    .join("");

  const eyebrowHtml = ad.eyebrow ? `<span class="ph1-ad-eyebrow">${esc(ad.eyebrow)}</span>` : "";

  // A quiet bordered card: logo, "Partner" label and serif headline on the
  // left; link list on the right (stacked on mobile). Selectors are prefixed
  // with .ph1-ad so they outrank the surrounding .article-prose rules.
  return `
<aside class="not-prose ph1-ad" aria-label="Sponsored">
  <style>
    .ph1-ad { margin:44px 0; }
    .ph1-ad .ph1-ad-card { border:1px solid #24211e; border-radius:14px; background:#121110; padding:20px 20px 8px; }
    .ph1-ad .ph1-ad-grid { display:grid; grid-template-columns:1fr; gap:14px; }
    .ph1-ad .ph1-ad-head { display:flex; align-items:center; gap:14px; }
    .ph1-ad .ph1-ad-logo-link { display:block; flex-shrink:0; text-decoration:none; opacity:.95; }
    .ph1-ad .ph1-ad-logo-link:hover { opacity:1; }
    .ph1-ad .ph1-ad-logo { display:block; width:56px; height:56px; object-fit:contain; margin:0; border-radius:8px; background:#1b1917; padding:4px; }
    .ph1-ad .ph1-ad-kicker { display:block; font-size:10.5px; font-weight:600; letter-spacing:.14em; text-transform:uppercase; color:#7f7871; }
    .ph1-ad .ph1-ad-headline { margin:4px 0 0; font-family:"Instrument Serif", ui-serif, Georgia, serif; font-weight:400; font-size:23px; line-height:1.15; letter-spacing:-.01em; color:#ede8e2; }
    .ph1-ad .ph1-ad-eyebrow { display:block; margin-top:6px; font-size:12px; color:#7f7871; }
    .ph1-ad ul { list-style:none; margin:0; padding:0; }
    .ph1-ad li { margin:0; padding:0; }
    .ph1-ad li::marker { content:none; }
    .ph1-ad .ph1-ad-bullet-link { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 0; border-top:1px solid #1b1917; font-size:15px; font-weight:500; line-height:1.35; color:#ede8e2; text-decoration:none; }
    .ph1-ad li:first-child .ph1-ad-bullet-link { border-top:none; }
    .ph1-ad .ph1-ad-arrow { color:#7f7871; transition:transform .15s, color .15s; }
    .ph1-ad .ph1-ad-bullet-link:hover { color:#fff; }
    .ph1-ad .ph1-ad-bullet-link:hover .ph1-ad-arrow { color:#fff; transform:translate(2px,-2px); }
    @media (min-width:768px) {
      .ph1-ad .ph1-ad-card { padding:22px 28px; }
      .ph1-ad .ph1-ad-grid { grid-template-columns:220px 1fr; gap:32px; align-items:center; }
      .ph1-ad .ph1-ad-head { flex-direction:column; align-items:flex-start; gap:12px; }
    }
  </style>
  <div class="ph1-ad-card">
    <div class="ph1-ad-grid">
      <div class="ph1-ad-head">
        ${logoHtml}
        <div>
          <span class="ph1-ad-kicker">Partner</span>
          <p class="ph1-ad-headline">${esc(ad.headline)}</p>
          ${eyebrowHtml}
        </div>
      </div>
      <ul>${bulletsHtml}</ul>
    </div>
  </div>
</aside>`;
}

// Inject ad HTML before the nth h2/h3 in article HTML. Mutiple ads are
// processed in ascending position_heading order; heading counts are
// accumulated across prior injections.
export function injectArticleAds(html: string, ads: ArticleAd[]): string {
  if (!ads.length) return html;

  const re = /<h[23](\s[^>]*)?>/gi;
  let result = "";
  let remaining = html;
  let headingsSeen = 0;
  let adIdx = 0;
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  // Work on a clone of the regex against the full string so we can track positions.
  const fullRe = /<h[23](\s[^>]*)?>/gi;

  // Collect injection points: for each ad, which heading (cumulative) it's before.
  const targets = [...ads].sort((a, b) => a.position_heading - b.position_heading);

  let out = "";
  let pos = 0;
  let headingCount = 0;
  let targetIdx = 0;

  while (targetIdx < targets.length) {
    const target = targets[targetIdx];
    fullRe.lastIndex = pos;
    let found = false;

    while ((m = fullRe.exec(html)) !== null) {
      headingCount++;
      if (headingCount === target.position_heading) {
        out += html.slice(pos, m.index);
        out += buildAdHtml(target);
        pos = m.index;
        found = true;
        targetIdx++;
        break;
      }
    }

    if (!found) {
      // Not enough headings — append this ad at the end.
      out += html.slice(pos);
      out += buildAdHtml(target);
      pos = html.length;
      targetIdx++;
    }
  }

  out += html.slice(pos);
  return out;
}
