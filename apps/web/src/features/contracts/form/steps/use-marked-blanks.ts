import type { ContractBlank } from "@cpsdesk/contracts";
import { useEffect, useRef, useState } from "react";
import { partOf } from "../parts/form-part";
import { stepOfBlank, type ContractStep } from "./contract-steps";

/** The first field in the step that is marked, or the one the person asked for. */
interface Search {
  part: string | null;
}

/**
 * What is missing in a step is marked only once the person tries to move on,
 * or comes back for it, and the first of it gets the focus.
 */
export function useMarkedBlanks(step: ContractStep, blanks: readonly ContractBlank[]) {
  const container = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState<Search | null>(null);
  const here = blanks.filter((blank) => stepOfBlank(blank) === step);

  useEffect(() => {
    if (!search) return;
    const scope = search.part ? `[data-part="${search.part}"] ` : "";
    container.current?.querySelector<HTMLElement>(`${scope}[aria-invalid="true"]`)?.focus();
  }, [search, step]);

  return {
    container,
    isMarked: Boolean(search),
    marked: search ? here : [],
    /** Marks what this step still misses; false when nothing is. */
    markHere: () => {
      if (!here.length) return false;
      setSearch({ part: null });
      return true;
    },
    markFor: (blank: ContractBlank) => setSearch({ part: partOf(blank) }),
    clear: () => setSearch(null),
  };
}
