// A blockquote paragraph that starts with a dash ("— Jane Doe, Acme") is
// the quote's attribution; tag it so the pull-quote style can set it apart.
// Kept free of sanitize-html so the admin preview can import it in-browser.
export function markQuoteAttributions(html: string): string {
  return html.replace(/<blockquote(?![^>]*twitter-tweet)([^>]*)>([\s\S]*?)<\/blockquote>/g, (_m, attrs, inner) =>
    `<blockquote${attrs}>${inner.replace(/<p>\s*(?:—|–|-{1,2})\s*/g, '<p class="pq-cite">')}</blockquote>`,
  );
}
