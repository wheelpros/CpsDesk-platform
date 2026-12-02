import { Search } from "lucide-react";
import { Input } from "@/shared/ui/input";
import type { ContentFilters } from "./use-content-filters";

/** The big search box over the posts. */
export function SearchBox({ filters, label }: { filters: ContentFilters; label: string }) {
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={filters.typed}
      onChange={(event) => filters.search(event.target.value)}
      placeholder={label}
      aria-label={label}
      className="h-11 bg-surface tablet:h-13 tablet:rounded-panel tablet:text-[15px]"
    />
  );
}
