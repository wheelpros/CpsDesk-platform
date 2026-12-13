import { z } from "zod";

export const DEPARTMENT_NAME_MAX_LENGTH = 80;

export const departmentNameSchema = z.object({
  name: z.string().trim().min(1).max(DEPARTMENT_NAME_MAX_LENGTH),
});
export type DepartmentName = z.infer<typeof departmentNameSchema>;

export const setDepartmentArchivedSchema = z.object({ archived: z.boolean() });
export type SetDepartmentArchived = z.infer<typeof setDepartmentArchivedSchema>;
