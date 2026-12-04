// Image URL normalisation for third-party hosted assets.
//
// github.com/<owner>/<repo>/blob/<ref>/<path>?raw=true is a redirecting
// page URL, not a CDN, and is the wrong thing to hotlink from <img>. The
// PH1 logo is self-hosted under /ph1-logo.png; any other GitHub blob URL
// is rewritten to its direct raw.githubusercontent.com form.

const PH1_LOGO_GITHUB = /^https:\/\/github\.com\/arpyph1\/my-assets\/blob\/main\/ph1_logo[^?]*\.png(\?raw=true)?$/i;
const GITHUB_BLOB_RAW = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+?)\?raw=true$/i;

export function normalizeImageUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (PH1_LOGO_GITHUB.test(url)) return "/ph1-logo.png";
  const m = url.match(GITHUB_BLOB_RAW);
  if (m) return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}/${m[4]}`;
  return url;
}

const SITE_URL = "https://productimpactpod.com";

// Social cards, JSON-LD and RSS readers need absolute URLs; hero images are
// rewritten to site-relative /hero-images/… paths at build time.
export function absoluteUrl(url: string, base: string = SITE_URL): string {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("//")) return `https:${url}`;
  return `${base.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

const IMAGE_MIME: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  webp: "image/webp", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml",
};

export function imageMimeType(url: string): string {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  return IMAGE_MIME[ext] ?? "image/jpeg";
}

// URLs taken from third-party feeds end up in href/src attributes and in
// client-side markup. Only allow plain http(s) URLs with no characters that
// could break out of an attribute; anything else becomes "".
export function safeHttpUrl(url: string | null | undefined): string {
  const u = (url ?? "").trim();
  if (!/^https?:\/\//i.test(u) || /["'<>\s`]/.test(u)) return "";
  try {
    return new URL(u).toString();
  } catch {
    return "";
  }
}

// Plain-text fields from feeds never need angle brackets; dropping them keeps
// the text inert wherever it is embedded (attributes, JSON in <script>).
export function plainText(s: string | null | undefined): string {
  return (s ?? "").replace(/[<>]/g, "");
}
