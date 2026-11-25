export type PageSlot = number | "gap";

/**
 * The page buttons to show: the first, the last and the ones around the
 * current page. A gap of a single page shows that page instead of dots.
 */
export function pageList(current: number, pages: number, near: number): PageSlot[] {
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (page) => page === 1 || page === pages || Math.abs(page - current) <= near,
  );
  return shown.flatMap((page, i): PageSlot[] => {
    const skipped = page - (shown[i - 1] ?? 0) - 1;
    if (skipped === 1) return [page - 1, page];
    return skipped > 1 ? ["gap", page] : [page];
  });
}
