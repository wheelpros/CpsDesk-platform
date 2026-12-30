import { useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

/**
 * What the search box shows, handed over once the person pauses, so each key
 * press isn't a request. Follows the value when it changes elsewhere.
 */
export function useSettledSearch(
  value: string | undefined,
  onChange: (value: string | undefined) => void,
): [typed: string, setTyped: (typed: string) => void] {
  const [typed, setTyped] = useState(value ?? "");
  const settled = useDebouncedValue(typed.trim());
  const isLeaving = useIsLeaving();
  useEffect(() => setTyped(value ?? ""), [value]);
  const sent = useRef(settled);
  useEffect(() => {
    if (settled === sent.current || isLeaving()) return;
    sent.current = settled;
    onChange(settled || undefined);
  }, [settled, onChange, isLeaving]);
  return [typed, setTyped];
}

/**
 * Whether another page is already opening. The search sits in the address, so
 * writing it then would call the reader back from the record they just opened.
 */
function useIsLeaving(): () => boolean {
  const router = useRouter();
  return useCallback(() => {
    const shown = router.state.resolvedLocation;
    return shown !== undefined && shown.pathname !== router.latestLocation.pathname;
  }, [router]);
}
