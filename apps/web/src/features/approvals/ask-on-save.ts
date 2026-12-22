import { APPROVAL_TEXT_MAX_LENGTH, type AskApproval } from "@cpsdesk/contracts";
import { z } from "zod";

/** A form's part on approval. Sent after the save, as its own request, so it covers what was saved. */
export const askOnSaveSchema = z.object({
  wanted: z.boolean(),
  /** Who at the client is asked; none asks the owner. */
  approver: z.object({ id: z.string(), name: z.string() }).nullable(),
  note: z.string().max(APPROVAL_TEXT_MAX_LENGTH),
});
export type AskOnSave = z.infer<typeof askOnSaveSchema>;

export const dontAsk = (): AskOnSave => ({ wanted: false, approver: null, note: "" });

/** Asks when it was ticked: whether that worked, or null when it wasn't ticked. */
export async function askAfterSave(
  { wanted, approver, note }: AskOnSave,
  ask: (body: AskApproval) => Promise<unknown>,
): Promise<boolean | null> {
  if (!wanted) return null;
  return ask({ note: note.trim() || null, memberId: approver?.id ?? null })
    .then(() => true)
    .catch(() => false);
}
