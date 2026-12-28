/* What the API answers about phases: the staff shape, and the client's narrower one. */
import { z } from "zod";
import { approvalFields, approvalStateSchema } from "../shared/approvals";
import { inputLockSchema } from "../shared/assigned-inputs";
import { estimateFields } from "../shared/estimates";
import { pageOf } from "../shared/paging";
import { phaseInputSchema } from "./inputs";
import { ASSIGNMENT_STATUSES, PHASE_PRIORITIES } from "./limits";
import { projectStaffMemberSchema } from "../projects/replies";

export const phasePrioritySchema = z.enum(PHASE_PRIORITIES);

export const assignmentStatusSchema = z.enum(ASSIGNMENT_STATUSES);
export type AssignmentStatus = z.infer<typeof assignmentStatusSchema>;

/**
 * Where a phase stands for the client: a draft they never see, scheduled
 * (published with a date still to come), or published and live.
 */
export const phaseVisibilitySchema = z.enum(["draft", "scheduled", "published"]);
export type PhaseVisibility = z.infer<typeof phaseVisibilitySchema>;

/** A stored file as a page lists it. Its URL downloads through the API, which checks again. */
export const storedFileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  contentType: z.string(),
  sizeBytes: z.number().int().positive(),
  url: z.string(),
});
export type StoredFile = z.infer<typeof storedFileSchema>;

export const staffPhaseCardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  date: z.iso.date().nullable(),
  time: z.string().nullable(),
  visibility: phaseVisibilitySchema,
  isComplete: z.boolean(),
  coverUrl: z.string().nullable(),
  approval: approvalStateSchema.nullable(),
  /** All of it, or one's own part. */
  canEdit: z.boolean(),
});
export type StaffPhaseCard = z.infer<typeof staffPhaseCardSchema>;

/** A dated phase on the project's month calendar. */
export const calendarPhaseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  date: z.iso.date(),
  isComplete: z.boolean(),
  visibility: phaseVisibilitySchema,
});
export type CalendarPhase = z.infer<typeof calendarPhaseSchema>;

export const staffPhasePageSchema = pageOf(staffPhaseCardSchema).extend({
  view: z.literal("staff"),
  /** Every visible dated phase in the month asked for; empty when none was. */
  calendar: z.array(calendarPhaseSchema),
});
export type StaffPhasePage = z.infer<typeof staffPhasePageSchema>;

export const clientPhaseCardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  date: z.iso.date().nullable(),
  isComplete: z.boolean(),
  coverUrl: z.string().nullable(),
  approval: approvalStateSchema.nullable(),
});
export type ClientPhaseCard = z.infer<typeof clientPhaseCardSchema>;

export const clientPhasePageSchema = pageOf(clientPhaseCardSchema).extend({
  view: z.literal("client"),
  calendar: z.array(calendarPhaseSchema),
});
export type ClientPhasePage = z.infer<typeof clientPhasePageSchema>;

export const phaseTeammateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.string().nullable(),
  photoUrl: z.string().nullable(),
  /** What they fill in here, and all they may change unless they edit the whole phase. */
  inputs: z.array(phaseInputSchema),
  /** What the phase's editor asks of them; workNote is their own. */
  assignmentNote: z.string().nullable(),
  workNote: z.string().nullable(),
  status: assignmentStatusSchema,
  ...estimateFields,
  /** Deactivated people stay on the phase but no longer count towards it being done. */
  active: z.boolean(),
});
export type PhaseTeammate = z.infer<typeof phaseTeammateSchema>;

export const staffPhaseSchema = z.object({
  view: z.literal("staff"),
  id: z.uuid(),
  projectId: z.uuid(),
  client: z.object({ id: z.uuid(), name: z.string() }),
  title: z.string(),
  link: z.string().nullable(),
  /** Sanitised by the API on the way in; safe to render. */
  description: z.string(),
  date: z.iso.date().nullable(),
  time: z.string().nullable(),
  dueDate: z.iso.date().nullable(),
  priority: phasePrioritySchema,
  notes: z.string().nullable(),
  visibility: phaseVisibilitySchema,
  isComplete: z.boolean(),
  cover: storedFileSchema.nullable(),
  teamFiles: z.array(storedFileSchema),
  clientFiles: z.array(storedFileSchema),
  gallery: z.array(storedFileSchema),
  /** Pictures the client sees on a live phase. */
  clientImages: z.array(storedFileSchema),
  teammates: z.array(phaseTeammateSchema),
  /** Why teammates can't fill in their inputs just now, if they can't. */
  inputLock: inputLockSchema.nullable(),
  ...approvalFields,
  can: z.object({
    edit: z.boolean(),
    delete: z.boolean(),
    /** On the phase: the viewer sets their own status and note. */
    setOwnStatus: z.boolean(),
    /** The Director, the phase's creator, or staff who may add or edit phases. */
    editNotes: z.boolean(),
    askApproval: z.boolean(),
  }),
  /** Its place among the phases the viewer sees, for "2 of 7" and previous/next. */
  position: z.object({
    index: z.number().int().positive(),
    total: z.number().int().positive(),
    previousId: z.uuid().nullable(),
    nextId: z.uuid().nullable(),
  }),
  version: z.number().int().positive(),
});
export type StaffPhase = z.infer<typeof staffPhaseSchema>;

/**
 * A phase as the client sees it, live or sent for their approval: no team,
 * notes, team files or gallery.
 */
export const clientPhaseSchema = z.object({
  view: z.literal("client"),
  id: z.uuid(),
  projectId: z.uuid(),
  title: z.string(),
  link: z.string().nullable(),
  description: z.string(),
  date: z.iso.date().nullable(),
  isComplete: z.boolean(),
  cover: storedFileSchema.nullable(),
  clientFiles: z.array(storedFileSchema),
  clientImages: z.array(storedFileSchema),
  ...approvalFields,
  can: z.object({ answer: z.boolean() }),
});
export type ClientPhase = z.infer<typeof clientPhaseSchema>;

export const phaseSchema = z.discriminatedUnion("view", [staffPhaseSchema, clientPhaseSchema]);
export type Phase = z.infer<typeof phaseSchema>;

/** Who can work on a phase: the project's people. */
export const phaseTeamOptionsSchema = z.object({ people: z.array(projectStaffMemberSchema) });
export type PhaseTeamOptions = z.infer<typeof phaseTeamOptionsSchema>;

export const createdPhaseSchema = z.object({
  id: z.uuid(),
  /** False when an earlier try with the same key had already made it, as it was sent then. */
  isNew: z.boolean(),
});
export type CreatedPhase = z.infer<typeof createdPhaseSchema>;

/** A dated phase on a client's profile calendar and Daily Schedule. */
export const scheduledPhaseSchema = z.object({
  id: z.uuid(),
  projectId: z.uuid(),
  projectTitle: z.string(),
  title: z.string(),
  date: z.iso.date(),
  time: z.string().nullable(),
  visibility: phaseVisibilitySchema,
  isComplete: z.boolean(),
});
export type ScheduledPhase = z.infer<typeof scheduledPhaseSchema>;

export const clientScheduleSchema = z.object({
  month: z.string(),
  items: z.array(scheduledPhaseSchema),
});
export type ClientSchedule = z.infer<typeof clientScheduleSchema>;
