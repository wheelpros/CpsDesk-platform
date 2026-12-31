import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import type { ContractsSearch } from "./contracts-search";

/** The Contracts tab's page and filters in the address, and how to change them. */
export function useContractsSearch() {
  const search = useSearch({ from: "/app/documents" });
  const navigate = useNavigate({ from: "/documents" });
  /** Any change but paging goes back to page one. */
  const set = useCallback(
    (change: Partial<ContractsSearch>) =>
      void navigate({
        search: (current) => ({ ...current, ...change, page: undefined }),
        replace: true,
      }),
    [navigate],
  );
  return {
    search,
    set,
    setPage: (page: number) => void navigate({ search: (current) => ({ ...current, page }) }),
    clear: () => void navigate({ search: ({ tab }) => ({ tab }), replace: true }),
  };
}

export type ContractsSearchState = ReturnType<typeof useContractsSearch>;
