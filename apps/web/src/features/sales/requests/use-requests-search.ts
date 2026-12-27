import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import type { RequestsSearch } from "./requests-search";

export function useRequestsSearch() {
  const search: RequestsSearch = useSearch({ from: "/app/demo-requests" });
  const navigate = useNavigate({ from: "/demo-requests" });
  /** Any change but paging goes back to page one. */
  const set = useCallback(
    (change: Partial<RequestsSearch>) =>
      void navigate({
        search: (current) => ({ ...current, ...change, page: undefined }),
        replace: true,
      }),
    [navigate],
  );
  const setPage = (page: number, replace = false) =>
    void navigate({ search: (current) => ({ ...current, page }), replace });
  return { search, set, setPage };
}
