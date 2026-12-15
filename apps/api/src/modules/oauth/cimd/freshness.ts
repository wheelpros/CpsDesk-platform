import type { IncomingHttpHeaders } from "node:http";

// Shared cache. Never extend an explicit lifetime or reuse a variant.
export function freshness(headers: IncomingHttpHeaders, now = Date.now()) {
  const control = headers["cache-control"] ?? "";
  if (headers.vary || /no-store|no-cache|private/i.test(control)) return 0;
  const directives = control
    .toLowerCase()
    .split(",")
    .map((item) => item.trim());
  const date = headers.date === undefined ? now : Date.parse(headers.date);
  const age = Math.max(0, Number(headers.age ?? 0), Math.ceil((now - date) / 1000));
  let ttl =
    headers.expires === undefined ? 30 : Math.floor((Date.parse(headers.expires) - date) / 1000);
  for (const name of ["max-age", "s-maxage"]) {
    const entries = directives.filter((d) => d.startsWith(name));
    if (!entries.length) continue;
    const value = entries[0]!.match(/^(?:s-)?max-age\s*=\s*(\d+)$/)?.[1];
    if (entries.length !== 1 || !value) return 0;
    ttl = Number(value);
  }
  return Number.isSafeInteger(ttl) && Number.isSafeInteger(age)
    ? Math.max(0, Math.min(3600, ttl - age))
    : 0;
}
