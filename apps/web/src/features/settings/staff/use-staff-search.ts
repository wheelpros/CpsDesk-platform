import { useNavigate, useSearch } from "@tanstack/react-router";
import type { StaffSearch } from "./staff-search";

/** The Staff list's filters and page, kept in the address. */
export function useStaffSearch() {
  const search: StaffSearch = useSearch({ from: "/app/settings/$section" });
  const navigate = useNavigate({ from: "/settings/$section" });
  return {
    search,
    /** Any change but paging goes back to page one. */
    set: (change: Partial<StaffSearch>) =>
      void navigate({
        search: (current) => ({ ...current, ...change, page: undefined }),
        replace: true,
      }),
    setPage: (page: number, replace = false) =>
      void navigate({ search: (current) => ({ ...current, page }), replace }),
    clear: () => void navigate({ search: {}, replace: true }),
  };
}
