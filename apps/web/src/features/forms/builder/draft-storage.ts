import type { FormDraft } from "./draft";

/*
 * Work that was not sent yet, kept in this browser. An edit also remembers the
 * version it started from: once the form has moved on, the old work is dropped
 * rather than laid over someone else's change.
 */

interface StoredDraft {
  version: number | null;
  draft: FormDraft;
}

const keyFor = (userId: string, what: string) => `cpsdesk.form-draft.${userId}.${what}`;

export interface DraftSlot {
  userId: string;
  /** "new", the form being edited, or the one being sent again. */
  what: string;
  version: number | null;
}

export function loadDraft({ userId, what, version }: DraftSlot): FormDraft | null {
  try {
    const stored = JSON.parse(localStorage.getItem(keyFor(userId, what)) ?? "null") as StoredDraft;
    return stored?.version === version && stored.draft.sections.length > 0 ? stored.draft : null;
  } catch {
    return null;
  }
}

export function keepDraft({ userId, what, version }: DraftSlot, draft: FormDraft): void {
  try {
    localStorage.setItem(keyFor(userId, what), JSON.stringify({ version, draft }));
  } catch {
    // A full or closed storage only means the work isn't kept for next time.
  }
}

export const dropDraft = ({ userId, what }: DraftSlot) =>
  localStorage.removeItem(keyFor(userId, what));
