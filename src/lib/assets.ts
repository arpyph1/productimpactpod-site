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
