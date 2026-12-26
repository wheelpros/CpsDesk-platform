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

/** The ask as the API takes it: the person chosen, or the client's owner when nobody was. */
export const askBodyOf = ({ approver, note }: AskOnSave): AskApproval => ({
  note: note.trim() || null,
  memberId: approver?.id ?? null,
});
