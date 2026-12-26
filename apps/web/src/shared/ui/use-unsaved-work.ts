import { useRef } from "react";

/**
 * Whether a form still holds work that leaving would lose. Call `release`
 * once it is saved or deleted: the page that opens next is asked about before
 * the form renders again.
 */
export function useUnsavedWork(changed: boolean) {
  const released = useRef(false);
  return {
    release: () => {
      released.current = true;
    },
    isUnsaved: () => changed && !released.current,
  };
}
