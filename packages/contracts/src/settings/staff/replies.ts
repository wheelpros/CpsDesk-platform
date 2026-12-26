import { z } from "zod";
import { pageOf } from "../../shared/paging";
import { staffStatusSchema } from "./requests";

export const staffRoleSchema = z.enum(["director", "admin", "super_admin", "account_manager"]);
export type StaffRoleName = z.infer<typeof staffRoleSchema>;

const namedSchema = z.object({ id: z.uuid(), name: z.string() });

/**
 * What the viewer may do to this person. A false comes from the rules no
 * permission lifts: nobody changes the Director, or their own role or access.
 */
export const staffAbilitiesSchema = z.object({
  edit: z.boolean(),
  role: z.boolean(),
  manager: z.boolean(),
  active: z.boolean(),
  permissions: z.boolean(),
  /** The Director's, for someone who lost their phone and recovery codes. */
  resetTwoStep: z.boolean(),
});
export type StaffAbilities = z.infer<typeof staffAbilitiesSchema>;

export const staffMemberSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  status: staffStatusSchema,
  /** Send it back when saving. */
  version: z.int().positive(),
  /** Their invitation email hasn't gone out. */
  emailFailed: z.boolean(),
  /** When the link they were sent stops working; null once they have joined. */
  invitationExpiresAt: z.iso.datetime({ offset: true }).nullable(),
  /** The corrected address they still have to confirm. */
  pendingEmail: z.string().nullable(),
  department: namedSchema.nullable(),
  reportsTo: namedSchema.nullable(),
  photoUrl: z.string().nullable(),
  lastSignInAt: z.iso.datetime({ offset: true }).nullable(),
  can: staffAbilitiesSchema,
});
export type StaffMember = z.infer<typeof staffMemberSchema>;

export const staffPageSchema = pageOf(staffMemberSchema);
export type StaffPage = z.infer<typeof staffPageSchema>;

/** A staff member as the pickers show them. */
export const staffOptionSchema = namedSchema.extend({ role: staffRoleSchema });
export type StaffOption = z.infer<typeof staffOptionSchema>;

/** What the staff form chooses from: active staff, open departments. */
export const staffFormOptionsSchema = z.object({
  people: z.array(staffOptionSchema),
  departments: z.array(namedSchema),
});
export type StaffFormOptions = z.infer<typeof staffFormOptionsSchema>;

export const createdStaffSchema = z.object({ id: z.uuid() });
export type CreatedStaff = z.infer<typeof createdStaffSchema>;
