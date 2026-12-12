import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Input } from "@/shared/ui/input";

interface SettledSearchProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  label: string;
}

/** Hands the search over once the person pauses, so each key press isn't a request. */
export function SettledSearch({ value, onChange, label }: SettledSearchProps) {
  const [typed, setTyped] = useState(value ?? "");
  const settled = useDebouncedValue(typed.trim());
  useEffect(() => setTyped(value ?? ""), [value]);
  const sent = useRef(settled);
  useEffect(() => {
    if (settled === sent.current) return;
    sent.current = settled;
    onChange(settled || undefined);
  }, [settled, onChange]);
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
