/* Staff management in Settings: who works here, their role, department and manager. */
import { z } from "zod";
import { emailSchema } from "../../shared/contact-fields";
import { pageQuerySchema } from "../../shared/paging";

/** The roles the Director gives; there is only ever one Director. */
export const ASSIGNABLE_STAFF_ROLES = ["admin", "super_admin", "account_manager"] as const;
export const assignableStaffRoleSchema = z.enum(ASSIGNABLE_STAFF_ROLES);
export type AssignableStaffRole = z.infer<typeof assignableStaffRoleSchema>;

export const STAFF_STATUSES = ["active", "invited", "expired", "deactivated"] as const;
export const staffStatusSchema = z.enum(STAFF_STATUSES);
export type StaffStatus = z.infer<typeof staffStatusSchema>;

export const STAFF_NAME_MAX_LENGTH = 150;

export const staffFieldsSchema = z.object({
  name: z.string().trim().min(1).max(STAFF_NAME_MAX_LENGTH),
  role: assignableStaffRoleSchema,
  departmentId: z.uuid().nullable(),
  /** Who they work under. */
  reportsToId: z.uuid().nullable(),
});

export type StaffFields = z.infer<typeof staffFieldsSchema>;

/** They get an email to choose a password. */
export const inviteStaffSchema = staffFieldsSchema.extend({ email: emailSchema });
export type InviteStaff = z.infer<typeof inviteStaffSchema>;

/** Where a new Account Manager meets another on one client: who stays its manager. */
const managerChoiceSchema = z.object({ clientId: z.uuid(), keep: z.enum(["current", "new"]) });
export type ManagerChoice = z.infer<typeof managerChoiceSchema>;

export const updateStaffSchema = staffFieldsSchema.extend({
  /** The version the form was opened on; an older one is refused. */
  version: z.int().positive(),
  managerChoices: z.array(managerChoiceSchema).max(1000).default([]),
  /** Drops the person's own permission exceptions, so the new role alone decides. */
  clearExceptions: z.boolean().default(false),
});
export type UpdateStaff = z.infer<typeof updateStaffSchema>;

export const changeStaffEmailSchema = z.object({ email: emailSchema });
export type ChangeStaffEmail = z.infer<typeof changeStaffEmailSchema>;

export const setStaffActiveSchema = z.object({
  active: z.boolean(),
  /** When deactivating: who takes over what they hold. Without one, it all stays in their name. */
  handOverToId: z.uuid().nullable().default(null),
});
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
