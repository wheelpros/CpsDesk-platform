/* What staff send about projects and their phases. */
import { z } from "zod";
import { optionalText } from "../shared/contact-fields";
import {
  ASSIGNMENT_STATUSES,
  PHASE_DESCRIPTION_HTML_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_PRIORITIES,
  PHASE_TEAMMATE_LIMIT,
  PHASE_TITLE_MAX_LENGTH,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_MEMBER_LIMIT,
  PROJECT_STATUSES,
  PROJECT_TITLE_MAX_LENGTH,
  WORK_NOTE_MAX_LENGTH,
} from "./limits";

/** A calendar day, YYYY-MM-DD. */
export const isoDateSchema = z.iso.date();

/** ?page=&q=&client= on the projects list. A malformed client filter is no filter. */
export const projectListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  q: z.string().trim().max(150).optional(),
  client: z.uuid().optional().catch(undefined),
});
export type ProjectListQuery = z.infer<typeof projectListQuerySchema>;

/** A retried create sends the same key and gets the first project back, not a second one. */
export const idempotencyKeySchema = z.uuid().optional();

const projectFields = z.object({
  clientId: z.uuid(),
  title: z.string().trim().min(1).max(PROJECT_TITLE_MAX_LENGTH),
  description: optionalText(PROJECT_DESCRIPTION_MAX_LENGTH),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  status: z.enum(PROJECT_STATUSES),
  progress: z.number().int().min(0).max(100),
  managerId: z.uuid().nullable(),
  memberIds: z.array(z.uuid()).max(PROJECT_MEMBER_LIMIT),
});

const endsAfterStart = (value: { startDate: string; endDate: string }) =>
  value.endDate >= value.startDate;
const endMessage = { message: "The end date can't be before the start", path: ["endDate"] };

export const createProjectSchema = projectFields
  .extend({ idempotencyKey: idempotencyKeySchema })
  .refine(endsAfterStart, endMessage);
export type CreateProject = z.infer<typeof createProjectSchema>;
export type CreateProjectInput = z.input<typeof createProjectSchema>;

/** An edit names the version it started from; a newer one on the server refuses it. */
export const updateProjectSchema = projectFields
  .extend({ version: z.number().int().positive() })
  .refine(endsAfterStart, endMessage);
export type UpdateProject = z.infer<typeof updateProjectSchema>;
export type UpdateProjectInput = z.input<typeof updateProjectSchema>;

/** Deleting a project, or a phase, is typed out. */
export const confirmDeleteSchema = z.object({ confirm: z.literal("DELETE") });
export type ConfirmDelete = z.infer<typeof confirmDeleteSchema>;

/** Empty is none; anything else must be a web address. */
const phaseLinkSchema = optionalText(PHASE_LINK_MAX_LENGTH).refine(
  (value) => value === null || z.url({ protocol: /^https?$/ }).safeParse(value).success,
  "Enter a web address starting with http:// or https://",
);

/**
 * Who is on the phase. What each person does and how far they are is theirs
 * to say (PUT .../my-note and .../my-status); whoever edits the phase only
 * adds and removes people.
 */
export const phaseTeammateInputSchema = z.object({ userId: z.uuid() });
export type PhaseTeammateInput = z.infer<typeof phaseTeammateInputSchema>;

const phaseFields = z.object({
  title: z.string().trim().min(1).max(PHASE_TITLE_MAX_LENGTH),
  link: phaseLinkSchema,
  /** Rich text. The API keeps only the allowed markup and counts the text that's left. */
  description: z.string().max(PHASE_DESCRIPTION_HTML_MAX_LENGTH),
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
   * date still to come holds it back from the client until then.
   */
  publishNow: z.boolean(),
  teammates: z.array(phaseTeammateInputSchema).max(PHASE_TEAMMATE_LIMIT),
});

export const createPhaseSchema = phaseFields.extend({ idempotencyKey: idempotencyKeySchema });
export type CreatePhase = z.infer<typeof createPhaseSchema>;
export type CreatePhaseInput = z.input<typeof createPhaseSchema>;

export const updatePhaseSchema = phaseFields.extend({ version: z.number().int().positive() });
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

export const myPhaseStatusSchema = z.object({ status: z.enum(ASSIGNMENT_STATUSES) });
export type MyPhaseStatus = z.infer<typeof myPhaseStatusSchema>;

/** The signed-in teammate's own note on what they do on the phase. Empty clears it. */
export const myPhaseNoteSchema = z.object({ workNote: optionalText(WORK_NOTE_MAX_LENGTH) });
export type MyPhaseNote = z.infer<typeof myPhaseNoteSchema>;

/** ?month=YYYY-MM on a client's schedule; this month when left off. */
export const scheduleQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
});
export type ScheduleQuery = z.infer<typeof scheduleQuerySchema>;
