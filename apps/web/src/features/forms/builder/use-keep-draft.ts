import { useEffect, useRef } from "react";
import { toInput, type FormDraft } from "./draft";
import { dropDraft, keepDraft, type DraftSlot } from "./draft-storage";

const contentOf = (draft: FormDraft) => JSON.stringify([draft.clientId, toInput(draft)]);

/** Keeps unsent work in this browser, and says whether there is any. */
export function useKeepDraft(slot: DraftSlot, origin: FormDraft, draft: FormDraft) {
  const released = useRef(false);
  const changed = contentOf(draft) !== contentOf(origin);

  useEffect(() => {
    if (released.current) return;
    if (changed) keepDraft(slot, draft);
    else dropDraft(slot);
  }, [slot, draft, changed]);

  return {
    /** Read when leaving: after a send there is nothing to lose. */
    isDirty: () => changed && !released.current,
    release: () => {
      released.current = true;
      dropDraft(slot);
    },
  };
}
