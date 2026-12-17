import { PAGE_SIZE } from "@cpsdesk/contracts";

export interface PageRequest {
  page: number;
  search?: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const offsetOf = (page: number) => (page - 1) * PAGE_SIZE;

export const pageFrom = <T>(items: T[], total: number, page: number): Page<T> => ({
  items,
  total,
  page,
  pageSize: PAGE_SIZE,
});

/** An ILIKE pattern that matches the search as typed: % and _ are only themselves. */
export const containsPattern = (search: string) => `%${search.replace(/[\\%_]/g, "\\$&")}%`;

/** A ten-row window over a record's existing ordered collection. */
export function pageOfItems<T>(items: readonly T[], page: number) {
  const start = offsetOf(page);
  return pageFrom(items.slice(start, start + PAGE_SIZE), items.length, page);
}
