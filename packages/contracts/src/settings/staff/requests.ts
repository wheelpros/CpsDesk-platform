/* Staff management in Settings: who works here, their role, department and manager. */
import { z } from "zod";
import { emailSchema } from "../../shared/contact-fields";
import { pageQuerySchema } from "../../shared/paging";

/** The roles the Director gives; there is only ever one Director. */
export const ASSIGNABLE_STAFF_ROLES = ["admin", "super_admin", "account_manager"] as const;
export const assignableStaffRoleSchema = z.enum(ASSIGNABLE_STAFF_ROLES);
export type AssignableStaffRole = z.infer<typeof assignableStaffRoleSchema>;

export const STAFF_STATUSES = ["active", "invited", "deactivated"] as const;
export const staffStatusSchema = z.enum(STAFF_STATUSES);
export type StaffStatus = z.infer<typeof staffStatusSchema>;

export const STAFF_NAME_MAX_LENGTH = 150;

const staffFieldsSchema = z.object({
  name: z.string().trim().min(1).max(STAFF_NAME_MAX_LENGTH),
  role: assignableStaffRoleSchema,
  departmentId: z.uuid().nullable(),
  /** Who they work under. */
  reportsToId: z.uuid().nullable(),
});

/** They get an email to choose a password. */
export const inviteStaffSchema = staffFieldsSchema.extend({ email: emailSchema });
export type InviteStaff = z.infer<typeof inviteStaffSchema>;

/** Their email is theirs to change, from Profile. */
export const updateStaffSchema = staffFieldsSchema;
export type UpdateStaff = z.infer<typeof updateStaffSchema>;

export const setStaffActiveSchema = z.object({ active: z.boolean() });
export type SetStaffActive = z.infer<typeof setStaffActiveSchema>;

export const staffQuerySchema = pageQuerySchema.extend({
  role: z
    .enum(["director", ...ASSIGNABLE_STAFF_ROLES])
    .optional()
    .catch(undefined),
  departmentId: z.uuid().optional().catch(undefined),
  status: staffStatusSchema.optional().catch(undefined),
});
export type StaffQuery = z.infer<typeof staffQuerySchema>;
