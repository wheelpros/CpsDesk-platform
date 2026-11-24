/* What the API answers about projects: the staff shape, and the client's narrower one. */
import { z } from "zod";
import { pageOf } from "../shared/paging";
import { ASSIGNMENT_STATUSES, PHASE_PRIORITIES, PROJECT_STATUSES } from "./limits";

export const projectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

/**
 * Where a project sits on the list's tiles: completed by its status,
 * upcoming until its start date, active otherwise.
 */
export const projectBucketSchema = z.enum(["active", "completed", "upcoming"]);
export type ProjectBucket = z.infer<typeof projectBucketSchema>;

/** Counted over everything the viewer may see, whatever the list is filtered by. */
export const projectStatsSchema = z.object({
  total: z.number().int().nonnegative(),
  active: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  upcoming: z.number().int().nonnegative(),
});
export type ProjectStats = z.infer<typeof projectStatsSchema>;

const personSchema = z.object({ id: z.uuid(), name: z.string() });
export type ProjectPerson = z.infer<typeof personSchema>;

const projectBase = {
  id: z.uuid(),
  title: z.string(),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  status: projectStatusSchema,
  progress: z.number().int().min(0).max(100),
  bucket: projectBucketSchema,
};

export const staffProjectRowSchema = z.object({
  ...projectBase,
  client: personSchema,
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});
export type StaffProjectRow = z.infer<typeof staffProjectRowSchema>;

export const staffProjectPageSchema = pageOf(staffProjectRowSchema).extend({
  stats: projectStatsSchema,
  canCreate: z.boolean(),
});
export type StaffProjectPage = z.infer<typeof staffProjectPageSchema>;

export const clientProjectRowSchema = z.object(projectBase);
export type ClientProjectRow = z.infer<typeof clientProjectRowSchema>;

export const clientProjectPageSchema = pageOf(clientProjectRowSchema).extend({
  stats: projectStatsSchema,
});
export type ClientProjectPage = z.infer<typeof clientProjectPageSchema>;

const staffMemberSchema = personSchema.extend({
  role: z.enum(["director", "admin", "super_admin", "account_manager"]),
});
export type ProjectStaffMember = z.infer<typeof staffMemberSchema>;

/** The pickers on the project form. */
export const projectFormOptionsSchema = z.object({
  /** Clients the viewer may put a project under. */
  clients: z.array(personSchema),
  /** Active staff holding projects.be_manager. */
  managers: z.array(personSchema),
  /** Active staff who can be added as members. */
  members: z.array(staffMemberSchema),
});
export type ProjectFormOptions = z.infer<typeof projectFormOptionsSchema>;

export const createdProjectSchema = z.object({ id: z.uuid() });
export type CreatedProject = z.infer<typeof createdProjectSchema>;

export const staffProjectSchema = z.object({
  ...projectBase,
  view: z.literal("staff"),
  description: z.string().nullable(),
  client: personSchema,
  imageUrl: z.string().nullable(),
  manager: personSchema.nullable(),
  /** The saved manager no longer holds projects.be_manager, so they lost the role's access. */
  managerLostRole: z.boolean(),
  members: z.array(staffMemberSchema),
  /** The client can't change any more: a phase is published or has files for the client. */
  clientLocked: z.boolean(),
  phaseCounts: z.object({
    total: z.number().int().nonnegative(),
    completed: z.number().int().nonnegative(),
    inProgress: z.number().int().nonnegative(),
  }),
  can: z.object({ edit: z.boolean(), delete: z.boolean(), addPhase: z.boolean() }),
  version: z.number().int().positive(),
});
export type StaffProject = z.infer<typeof staffProjectSchema>;

/** A client's own project: no manager, members or anything the agency keeps to itself. */
export const clientProjectSchema = z.object({
  ...projectBase,
  view: z.literal("client"),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
});
export type ClientProject = z.infer<typeof clientProjectSchema>;

export const projectSchema = z.discriminatedUnion("view", [
  staffProjectSchema,
  clientProjectSchema,
]);
export type Project = z.infer<typeof projectSchema>;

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
  workNote: z.string().nullable(),
  status: assignmentStatusSchema,
  /** Deactivated people stay on the phase but no longer count towards it being done. */
  active: z.boolean(),
});
export type PhaseTeammate = z.infer<typeof phaseTeammateSchema>;

export const staffPhaseSchema = z.object({
  view: z.literal("staff"),
  id: z.uuid(),
  projectId: z.uuid(),
  clientName: z.string(),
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
  teammates: z.array(phaseTeammateSchema),
  can: z.object({
    edit: z.boolean(),
    delete: z.boolean(),
    /** On the phase: the viewer sets their own status and note. */
    setOwnStatus: z.boolean(),
    /** The Director, the phase's creator, or staff who may add or edit phases. */
    editNotes: z.boolean(),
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

/** A live phase as the client sees it: no team, notes, team files or gallery. */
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
});
export type ClientPhase = z.infer<typeof clientPhaseSchema>;

export const phaseSchema = z.discriminatedUnion("view", [staffPhaseSchema, clientPhaseSchema]);
export type Phase = z.infer<typeof phaseSchema>;

/** Who can work on a phase: the project's people (W-02). */
export const phaseTeamOptionsSchema = z.object({ people: z.array(staffMemberSchema) });
export type PhaseTeamOptions = z.infer<typeof phaseTeamOptionsSchema>;

export const createdPhaseSchema = z.object({ id: z.uuid() });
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
