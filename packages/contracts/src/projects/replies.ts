/* What the API answers about projects: the staff shape, and the client's narrower one. */
import { z } from "zod";
import { estimateTotalSchema } from "../shared/estimates";
import { pageOf } from "../shared/paging";
import { PROJECT_STATUSES } from "./limits";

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

export const projectStaffMemberSchema = personSchema.extend({
  role: z.enum(["director", "admin", "super_admin", "account_manager"]),
});
export type ProjectStaffMember = z.infer<typeof projectStaffMemberSchema>;

/** The pickers on the project form. */
export const projectFormOptionsSchema = z.object({
  /** Clients the viewer may put a project under. */
  clients: z.array(personSchema),
  /** Active staff holding projects.be_manager. */
  managers: z.array(personSchema),
  /** Active staff who can be added as members. */
  members: z.array(projectStaffMemberSchema),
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
  members: z.array(projectStaffMemberSchema),
  /** The client can't change any more: a phase is published or has files for the client. */
  clientLocked: z.boolean(),
  phaseCounts: z.object({
    total: z.number().int().nonnegative(),
    completed: z.number().int().nonnegative(),
    inProgress: z.number().int().nonnegative(),
  }),
  /** Everyone's time on the phases the viewer sees. */
  estimate: estimateTotalSchema,
  can: z.object({
    edit: z.boolean(),
    delete: z.boolean(),
    addPhase: z.boolean(),
    /** Whether the viewer may ask the client to approve a phase they add here. */
    askNewPhaseApproval: z.boolean(),
  }),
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
