import type { CONTENT_SORTS, ContentStage, ContentType } from "@cpsdesk/contracts";
import { useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import type { ContentQuery } from "../../content-api";

export type ContentSort = (typeof CONTENT_SORTS)[number];

export interface ContentFilterValues {
  type: ContentType | null;
  stage: ContentStage | null;
  /** A client's id, or "public" for posts every client sees. */
  client: string | null;
  sort: ContentSort;
}

/** How many filters are on, for the phone's badge. Sorting another way than the page's own counts too. */
function activeCount(values: ContentFilterValues, defaultSort: ContentSort): number {
  const { sort, ...filters } = values;
  return Object.values(filters).filter(Boolean).length + (sort === defaultSort ? 0 : 1);
}

/**
 * The search box, the filters and the page they show. Any change goes back to
 * page one; `defaultSort` is where the page starts and what clearing goes back to.
 */
export function useContentFilters(defaultSort: ContentSort = "newest") {
  const noFilters: ContentFilterValues = {
    type: null,
    stage: null,
    client: null,
    sort: defaultSort,
  };
  const [typed, setTyped] = useState("");
  const [values, setValues] = useState<ContentFilterValues>(noFilters);
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(typed.trim());

  const query: ContentQuery = {
    page,
    sort: values.sort,
    search: search || undefined,
    type: values.type ?? undefined,
    stage: values.stage ?? undefined,
    client: values.client ?? undefined,
  };

  return {
    typed,
    values,
    setPage,
    query,
    search: (value: string) => {
      setTyped(value);
      setPage(1);
    },
    set: (change: Partial<ContentFilterValues>) => {
      setValues((current) => ({ ...current, ...change }));
      setPage(1);
    },
    clear: () => {
      setTyped("");
      setValues(noFilters);
      setPage(1);
    },
    active: activeCount(values, defaultSort),
    isFiltered: Boolean(search) || activeCount(values, defaultSort) > 0,
  };
}

export type ContentFilters = ReturnType<typeof useContentFilters>;
