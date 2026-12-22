import { z } from "zod";
import { PHASE_TITLE_MAX_LENGTH } from "../phases/limits";
import { PROJECT_TITLE_MAX_LENGTH } from "../projects/limits";
import { projectStatusSchema } from "../projects/replies";
import { estimateTotalSchema } from "../shared/estimates";
import { readPage, readPageOf, recordInput } from "./paging";

const project = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1).max(PROJECT_TITLE_MAX_LENGTH),
  status: projectStatusSchema,
});
const milestone = z.strictObject({
  id: z.uuid(),
  title: z.string().min(1).max(PHASE_TITLE_MAX_LENGTH),
  dueDate: z.iso.date().nullable(),
});

export const listProjectsInput = z.strictObject({
  page: readPage,
  clientId: recordInput.shape.id.optional(),
});
export const listProjectsOutput = readPageOf(project);
export const getProjectInput = recordInput.extend({ page: readPage });
export type ProjectBriefQuery = z.infer<typeof getProjectInput>;
export type ProjectBriefListQuery = z.infer<typeof listProjectsInput>;

export const getProjectOutput = project.extend({
  endDate: z.iso.date(),
  /** Everyone's time on the published phases. */
  estimate: estimateTotalSchema,
  milestones: readPageOf(milestone),
});
