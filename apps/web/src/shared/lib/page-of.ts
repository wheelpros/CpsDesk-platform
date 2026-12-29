import { PAGE_SIZE } from "@cpsdesk/contracts";

const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

/** One page of ten from a list that arrives whole; a page past the end shows the last one. */
export function pageOf<T>(items: readonly T[], page: number): { rows: T[]; page: number } {
  const shown = Math.min(Math.max(page, 1), pageCount(items.length));
  return { rows: items.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE), page: shown };
}
