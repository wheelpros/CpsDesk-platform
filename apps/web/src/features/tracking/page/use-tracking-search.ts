import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo } from "react";
import { dateToDay } from "@/shared/ui/date-picker";
import { auditQueryOf, type TrackingSearch } from "../filters/tracking-search";

const viewerTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The filters in the address, what the API is asked for them, and how to change them. */
export function useTrackingSearch() {
  const search = useSearch({ from: "/app/tracking" });
  const navigate = useNavigate({ from: "/tracking" });
  const query = useMemo(
    () => auditQueryOf(search, dateToDay(new Date()), viewerTimeZone()),
    [search],
  );
  /** Any change but paging goes back to page one. */
  const set = (change: Partial<TrackingSearch>) =>
    void navigate({
      search: (current) => ({ ...current, ...change, page: undefined }),
      replace: true,
    });
  return {
    search,
    query,
    set,
    setPage: (page: number) => void navigate({ search: (current) => ({ ...current, page }) }),
    clear: () => void navigate({ search: {}, replace: true }),
  };
}
