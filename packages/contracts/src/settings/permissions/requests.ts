/*
 * The Director's permission choices. Keys are checked against the catalog in
 * @cpsdesk/permissions by the API. allowed: null removes the choice, so the
 * role's row or the default applies again.
 */
import { z } from "zod";
import { assignableStaffRoleSchema } from "../staff/requests";

const MAX_CHANGES = 200;
const permissionKeySchema = z.string().min(1).max(60);

export const rolePermissionChangesSchema = z.object({
  changes: z
    .array(
      z.object({
        role: assignableStaffRoleSchema,
        permission: permissionKeySchema,
        allowed: z.boolean().nullable(),
      }),
    )
    .min(1)
    .max(MAX_CHANGES),
});
export type RolePermissionChanges = z.infer<typeof rolePermissionChangesSchema>;

export const personPermissionChangesSchema = z.object({
  changes: z
    .array(z.object({ permission: permissionKeySchema, allowed: z.boolean().nullable() }))
    .min(1)
    .max(MAX_CHANGES),
});
export type PersonPermissionChanges = z.infer<typeof personPermissionChangesSchema>;
