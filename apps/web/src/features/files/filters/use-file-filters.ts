import type { LIBRARY_SORTS, LibraryKind } from "@cpsdesk/contracts";
import { useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

export type FileSort = (typeof LIBRARY_SORTS)[number];

export interface FileFilterValues<S extends string> {
  folder: string | null;
  kind: LibraryKind | null;
  status: S | null;
  client: string | null;
  sort: FileSort;
}

export const noFilters = {
  folder: null,
  kind: null,
  status: null,
  client: null,
  sort: "newest" as const,
};

/** How many filters are on, for the phone's badge. Sorting another way counts too. */
export function activeCount(values: FileFilterValues<string>): number {
  const { sort, ...filters } = values;
  return Object.values(filters).filter(Boolean).length + (sort === "newest" ? 0 : 1);
}

/** The search box, the filters and the page they show. Any change goes back to page one. */
export function useFileFilters<S extends string>() {
  const [typed, setTyped] = useState("");
  const [values, setValues] = useState<FileFilterValues<S>>(noFilters);
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(typed.trim());

  return {
    typed,
    values,
    page,
    setPage,
    /** What the API is asked, without what isn't set. */
    query: {
      page,
      q: q || undefined,
      kind: values.kind ?? undefined,
      status: values.status ?? undefined,
      sort: values.sort,
    },
    search: (value: string) => {
      setTyped(value);
      setPage(1);
    },
    set: (change: Partial<FileFilterValues<S>>) => {
      setValues((current) => ({ ...current, ...change }));
      setPage(1);
    },
    clear: () => {
      setTyped("");
      setValues(noFilters);
      setPage(1);
    },
    isFiltered: Boolean(q) || activeCount(values) > 0,
    /** A folder is open and nothing narrows it, so no files means it is empty. */
    isWholeFolder:
      Boolean(values.folder) &&
      !q &&
      activeCount({ ...values, folder: null, sort: noFilters.sort }) === 0,
  };
}
