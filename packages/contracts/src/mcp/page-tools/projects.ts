import { z } from "zod";
import { myPhaseNoteSchema } from "../../phases/requests";
import { updateProjectSchema } from "../../projects/requests";
import type { AccessScope } from "../../connected-apps/access";
import { recordId } from "../paging";

export const projectChanges = {
  create_project: "project_details:write",
  update_project: "project_details:write",
  set_my_phase_note: "work_notes:write",
} as const satisfies Record<string, AccessScope>;

const project = z.strictObject(updateProjectSchema.shape).omit({ version: true });
export const projectChangeInputs = {
  create_project: project.refine((input) => input.endDate >= input.startDate, {
    message: "The end date can't be before the start",
    path: ["endDate"],
  }),
  update_project: project.partial().extend({ id: recordId }),
  set_my_phase_note: myPhaseNoteSchema.extend({ projectId: recordId, id: recordId }).strict(),
} satisfies Record<keyof typeof projectChanges, z.ZodObject>;
