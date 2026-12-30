import { Search } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { useSettledSearch } from "./use-settled-search";

interface SettledSearchProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  label: string;
}

/** Hands the search over once the person pauses, so each key press isn't a request. */
export function SettledSearch({ value, onChange, label }: SettledSearchProps) {
  const [typed, setTyped] = useSettledSearch(value, onChange);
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
