import { useEffect, useState } from "react";

/** A new object each time, so the same element can be asked for twice. */
interface FocusTarget {
  id: string;
  block: ScrollLogicalPosition;
}

/** Focuses an element by its id once the page has drawn it. */
export function useFocusTarget() {
  const [target, setTarget] = useState<FocusTarget | null>(null);
  useEffect(() => {
    if (!target) return;
    const element = document.getElementById(target.id);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: target.block });
  }, [target]);
  return (id: string, block: ScrollLogicalPosition = "center") => setTarget({ id, block });
}
