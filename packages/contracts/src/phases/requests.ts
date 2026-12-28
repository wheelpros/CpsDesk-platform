/* What staff send about a project's phases. */
import { z } from "zod";
import { rewritten } from "../shared/assigned-inputs";
import { optionalText } from "../shared/contact-fields";
import { estimateMinutesSchema } from "../shared/estimates";
import { phaseInputsSchema } from "./inputs";
import {
  ASSIGNMENT_STATUSES,
  PHASE_DESCRIPTION_HTML_MAX_LENGTH,
  PHASE_FILE_KINDS,
  PHASE_LINK_MAX_LENGTH,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_PRIORITIES,
  PHASE_TEAMMATE_LIMIT,
  PHASE_TITLE_MAX_LENGTH,
  WORK_NOTE_MAX_LENGTH,
} from "./limits";
import { idempotencyKeySchema, isoDateSchema, saveKeySchema } from "../projects/requests";

/** Empty is none; anything else must be a web address. */
const phaseLinkSchema = optionalText(PHASE_LINK_MAX_LENGTH).refine(
  (value) => value === null || z.url({ protocol: /^https?$/ }).safeParse(value).success,
  "Enter a web address starting with http:// or https://",
);

/** Rich text. The API keeps only the allowed markup and counts the text that's left. */
const descriptionSchema = z.string().max(PHASE_DESCRIPTION_HTML_MAX_LENGTH);

/**
 * Who is on the phase. Whoever edits the phase may set each person's status,
 * the inputs they fill in and what is asked of them; anything left out stays
 * as it is. Each person saves their own part themselves (PUT .../my-part).
 */
export const phaseTeammateInputSchema = z.object({
  userId: z.uuid(),
  status: z.enum(ASSIGNMENT_STATUSES).optional(),
  inputs: phaseInputsSchema.optional(),
  /** What they are asked to do. Empty clears it. */
  assignmentNote: z.string().trim().max(WORK_NOTE_MAX_LENGTH).optional(),
  /** Ask them how long it will take before they start. */
  requireEstimate: z.boolean().optional(),
});
export type PhaseTeammateInput = z.infer<typeof phaseTeammateInputSchema>;

const phaseFields = z.object({
  title: z.string().trim().min(1).max(PHASE_TITLE_MAX_LENGTH),
  link: phaseLinkSchema,
  description: descriptionSchema,
  date: isoDateSchema.nullable(),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:30")
    .nullable(),
  dueDate: isoDateSchema.nullable(),
  priority: z.enum(PHASE_PRIORITIES),
  notes: optionalText(PHASE_NOTES_MAX_LENGTH),
  /**
   * A date or this switch publishes the phase; neither keeps it a draft. A
   * date and time still to come hold it back from the client until then.
   */
  publishNow: z.boolean(),
  /** Keeps it a draft whatever else is sent; its date is then only the one planned. */
  keepDraft: z.boolean().optional(),
  teammates: z.array(phaseTeammateInputSchema).max(PHASE_TEAMMATE_LIMIT),
});

export const createPhaseSchema = phaseFields.extend({ idempotencyKey: idempotencyKeySchema });
export type CreatePhase = z.infer<typeof createPhaseSchema>;
export type CreatePhaseInput = z.input<typeof createPhaseSchema>;

export const updatePhaseSchema = phaseFields.extend({
  version: z.number().int().positive(),
  saveKey: saveKeySchema,
});
export type UpdatePhase = z.infer<typeof updatePhaseSchema>;
export type UpdatePhaseInput = z.input<typeof updatePhaseSchema>;

/** ?page=&day=&month= on a project's phases: a day filters the list, a month adds the calendar. */
export const phaseListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  day: isoDateSchema.optional().catch(undefined),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
});
export type PhaseListQuery = z.infer<typeof phaseListQuerySchema>;

export const myPhaseStatusSchema = z.object({
  status: z.enum(ASSIGNMENT_STATUSES),
  /** Kept only when the phase asks for an estimate and has none yet. */
  estimateMinutes: estimateMinutesSchema.optional(),
});
export type MyPhaseStatus = z.infer<typeof myPhaseStatusSchema>;

export const myPhaseEstimateSchema = z.object({ estimateMinutes: estimateMinutesSchema });
export type MyPhaseEstimate = z.infer<typeof myPhaseEstimateSchema>;

/** The signed-in teammate's own note on what they do on the phase. Empty clears it. */
export const myPhaseNoteSchema = z.object({ workNote: optionalText(WORK_NOTE_MAX_LENGTH) });
export type MyPhaseNote = z.infer<typeof myPhaseNoteSchema>;

/** A teammate's whole part, saved at once: the inputs they were given that are text, and their work. */
export const myPhasePartSchema = myPhaseStatusSchema.extend({
  description: rewritten(descriptionSchema).optional(),
  link: rewritten(phaseLinkSchema).optional(),
  ...myPhaseNoteSchema.shape,
});
export type MyPhasePart = z.infer<typeof myPhasePartSchema>;
export type MyPhasePartInput = z.input<typeof myPhasePartSchema>;

/** ?month=YYYY-MM on a client's schedule; this month when left off. */
export const scheduleQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
});
export type ScheduleQuery = z.infer<typeof scheduleQuerySchema>;

/** ?kind= on a phase's uploads: which of its file lists the file joins. */
export const phaseFileQuerySchema = z.object({
  kind: z.enum(PHASE_FILE_KINDS),
});
export type PhaseFileKind = z.infer<typeof phaseFileQuerySchema>["kind"];
