import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Input } from "@/shared/ui/input";
import type { TrackingSearch } from "./tracking-search";

interface SearchBoxProps {
  search: TrackingSearch;
  set: (change: Partial<TrackingSearch>) => void;
  label: string;
}

/** Types into the address once the person pauses, so each key press isn't a request. */
export function SearchBox({ search, set, label }: SearchBoxProps) {
  const [typed, setTyped] = useState(search.q ?? "");
  const settled = useDebouncedValue(typed.trim());
  useEffect(() => setTyped(search.q ?? ""), [search.q]);
  const sent = useRef(settled);
  useEffect(() => {
    if (settled === sent.current) return;
    sent.current = settled;
    set({ q: settled || undefined });
  }, [settled, set]);
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={typed}
      onChange={(event) => setTyped(event.target.value)}
      placeholder={label}
      aria-label={label}
      className="h-11 bg-surface"
    />
  );
}
