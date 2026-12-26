/* What staff send about projects and their phases. */
import { z } from "zod";
import { optionalText } from "../shared/contact-fields";
import { projectBucketSchema } from "./replies";
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_MEMBER_LIMIT,
  PROJECT_STATUSES,
  PROJECT_TITLE_MAX_LENGTH,
} from "./limits";

/** A calendar day, YYYY-MM-DD. */
export const isoDateSchema = z.iso.date();

/** ?page=&q=&client=&status= on the projects list. A malformed filter is no filter. */
export const projectListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  q: z.string().trim().max(150).optional(),
  client: z.uuid().optional().catch(undefined),
  /** Active, upcoming or completed: the bucket each row shows. */
  status: projectBucketSchema.optional().catch(undefined),
});
export type ProjectListQuery = z.infer<typeof projectListQuerySchema>;

/** A retried create sends the same key and gets the first project back, not a second one. */
export const idempotencyKeySchema = z.uuid().optional();
/**
 * Every save from one open form sends the same key, so trying again after a
 * lost reply isn't refused as someone else's change.
 */
export const saveKeySchema = z.uuid().optional();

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
