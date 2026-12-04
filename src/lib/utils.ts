export function timeAgo(d: string): string {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "1d ago";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

// "45:30", "1:02:03" or "2730" (seconds) → ISO 8601 ("PT45M30S").
export function isoDuration(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const parts = raw.trim().split(":").map((p) => Number(p));
  if (!parts.length || parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined;
  let total = parts.length === 1 ? parts[0] : parts.reduce((acc, n) => acc * 60 + n, 0);
  total = Math.round(total);
  if (total <= 0) return undefined;
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s ? `${s}S` : ""}`;
}
