import { useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

/** The search box, the filters and the page they show. Any change goes back to page one. */
export function useFormFilters<S extends string>() {
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<S | null>(null);
  const [client, setClient] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(typed.trim());

  const fromFirstPage =
    <V>(set: (value: V) => void) =>
    (value: V) => {
      set(value);
      setPage(1);
    };

  return {
    typed,
    status,
    client,
    setPage,
    search: fromFirstPage(setTyped),
    setStatus: fromFirstPage(setStatus),
    setClient: fromFirstPage(setClient),
    clear: () => {
      setTyped("");
      setStatus(null);
      setClient(null);
      setPage(1);
    },
    /** What the API is asked, without what isn't set. */
    query: {
      page,
      q: q || undefined,
      status: status ?? undefined,
    },
    isFiltered: Boolean(q || status || client),
  };
}
