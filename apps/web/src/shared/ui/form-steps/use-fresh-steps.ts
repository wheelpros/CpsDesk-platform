import { useState } from "react";

/**
 * The steps of a new form. Reloading it on a later step empties the earlier
 * ones, so it opens on the first whatever the address says, until the reader
 * moves on.
 */
export function useFreshSteps<S extends string>(first: S, step: S, onStep: (step: S) => void) {
  const [hasMoved, setHasMoved] = useState(false);
  return {
    step: hasMoved ? step : first,
    onStep: (next: S) => {
      setHasMoved(true);
      onStep(next);
    },
  };
}
