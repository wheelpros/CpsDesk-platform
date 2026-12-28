import type { InputLock } from "@cpsdesk/contracts";

/** What someone's part belongs to. */
export type WorkKind = "post" | "phase";

interface PartNoticeOptions {
  kind: WorkKind;
  inputs: readonly string[];
  lock: InputLock | null;
  /** The client asked for changes, which opened the inputs again. */
  isReopened: boolean;
}

/** The line over someone's inputs, when there is something to say about them. */
export function partNotice({ kind, inputs, lock, isReopened }: PartNoticeOptions) {
  if (inputs.length === 0) return "none";
  if (lock === "review") return "review";
  if (lock === "published") return kind;
  return isReopened ? "reopened" : null;
}
