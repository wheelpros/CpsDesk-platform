/* Asking a client to approve something, a post or a phase, and their answer. */
import { z } from "zod";
import { optionalText } from "./contact-fields";

export const APPROVAL_TEXT_MAX_LENGTH = 2000;
/** `edited`: approved, then something the client had reviewed changed. */
export const APPROVAL_STATES = ["pending", "approved", "changes_requested", "edited"] as const;
export const approvalStateSchema = z.enum(APPROVAL_STATES);
export type ApprovalState = z.infer<typeof approvalStateSchema>;

/** One ask for approval and how it ended; an open one has no outcome yet. */
export const approvalRoundSchema = z.object({
  id: z.uuid(),
  askedBy: z.string().nullable(),
  note: z.string().nullable(),
  askedAt: z.iso.datetime({ offset: true }),
  /** Goes up each time the team changes what the client reviews while they wait. */
  revision: z.number().int().positive(),
  /** When it last did; none if nothing changed since the ask. */
  revisedAt: z.iso.datetime({ offset: true }).nullable(),
  outcome: z.enum(["approved", "changes_requested", "withdrawn"]).nullable(),
  answeredBy: z.string().nullable(),
  comment: z.string().nullable(),
  answeredAt: z.iso.datetime({ offset: true }).nullable(),
});
export type ApprovalRound = z.infer<typeof approvalRoundSchema>;

/** Where approval stands, for whoever may see the post or the phase. */
export const approvalFields = {
  approval: approvalStateSchema.nullable(),
  rounds: z.array(approvalRoundSchema),
  /** Who was asked and hasn't answered yet; none when anyone at the client may answer. */
  waitingFor: z.string().nullable(),
};

/** `memberId` is who at the client is asked; none asks the account's owner. */
export const askApprovalSchema = z.object({
  note: optionalText(APPROVAL_TEXT_MAX_LENGTH),
  memberId: z.uuid().nullable().default(null),
});
export type AskApproval = z.infer<typeof askApprovalSchema>;

/** What the client was looking at: an answer to an older version is refused, not counted. */
const answeredVersion = { roundId: z.uuid(), revision: z.number().int().positive() };

/** A client's answer. Asking for changes needs a comment saying what to change. */
export const answerApprovalSchema = z.discriminatedUnion("answer", [
  z.object({
    ...answeredVersion,
    answer: z.literal("approved"),
    comment: optionalText(APPROVAL_TEXT_MAX_LENGTH),
  }),
  z.object({
    ...answeredVersion,
    answer: z.literal("changes_requested"),
    comment: z.string().trim().min(1).max(APPROVAL_TEXT_MAX_LENGTH),
  }),
]);
export type AnswerApproval = z.infer<typeof answerApprovalSchema>;
