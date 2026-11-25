import { useEffect, useRef, useState } from "react";

/** Long enough for the click that follows a finger or mouse going up. */
const CLICK_MS = 60;

/**
 * Runs a change once no pointer is held down. Showing a message when a field
 * loses focus moves the page, and the button being pressed must not move away
 * from under the pointer before its click lands.
 */
function useAfterPointer() {
  const isDown = useRef(false);
  useEffect(() => {
    const down = () => (isDown.current = true);
    const up = () => (isDown.current = false);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
    };
  }, []);
  return (change: () => void) => {
    if (!isDown.current) return change();
    document.addEventListener("pointerup", () => setTimeout(change, CLICK_MS), { once: true });
  };
}

/**
 * Which fields have been visited, so their problems show only after the person
 * has left them, and hide again while they type.
 */
export function useVisits() {
  const afterPointer = useAfterPointer();
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState<string | null>(null);
  const visit = (...keys: string[]) => setVisited((current) => new Set([...current, ...keys]));

  return {
    visit,
    isShown: (key: string) => visited.has(key) && focused !== key,
    isFocused: (key: string) => focused === key,
    handlers: (key: string) => ({
      onFocus: () => afterPointer(() => setFocused(key)),
      onBlur: () =>
        afterPointer(() => {
          visit(key);
          setFocused((current) => (current === key ? null : current));
        }),
    }),
  };
}
