import type { ContractBlank } from "@cpsdesk/contracts";
import { useEffect, useRef, useState } from "react";
import { partOf, type ContractPlace } from "../parts/contract-place";
import { stepOf, type ContractStep } from "./contract-steps";

/** The field to put the reader at: the first one marked in the step, or the place they asked for. */
interface Search {
  part: string | null;
  /** Marks what the step still misses, as well as going there. */
  marks: boolean;
}

/**
 * What is missing in a step is marked only once the person tries to move on,
 * or comes back for it, and the first of it gets the focus.
 */
export function useMarkedBlanks(step: ContractStep, blanks: readonly ContractBlank[]) {
  const container = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState<Search | null>(null);
  const here = blanks.filter((blank) => stepOf(blank) === step);

  useEffect(() => {
    if (!search) return;
    const scope = search.part ? `[data-part="${search.part}"] ` : "";
    const wanted = search.marks ? '[aria-invalid="true"]' : ":is(input, textarea, button)";
    const field = container.current?.querySelector<HTMLElement>(scope + wanted);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  }, [search, step]);

  return {
    container,
    isMarked: Boolean(search?.marks),
    marked: search?.marks ? here : [],
    /** Marks what this step still misses; false when nothing is. */
    markHere: () => {
      if (!here.length) return false;
      setSearch({ part: null, marks: true });
      return true;
    },
    /** Puts the reader at this place, marked if it is still missing. */
    goTo: (place: ContractPlace) => {
      const part = partOf(place);
      setSearch({ part, marks: blanks.some((blank) => partOf(blank) === part) });
    },
    clear: () => setSearch(null),
  };
}
