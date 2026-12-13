import { z } from "zod";
import { listOf } from "../../shared/paging";

export const departmentSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  archived: z.boolean(),
  /** Staff in it now, deactivated people included. */
  people: z.number().int().nonnegative(),
});
export type Department = z.infer<typeof departmentSchema>;
export const departmentListSchema = listOf(departmentSchema);
export type DepartmentList = z.infer<typeof departmentListSchema>;
