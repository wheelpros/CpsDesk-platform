import { z } from "zod";
import { staffOptionSchema } from "../staff/replies";

/** Where a person's answer comes from, as @cpsdesk/permissions decides it. */
export const permissionSourceSchema = z.enum(["director", "override", "role", "default"]);
export type PermissionSource = z.infer<typeof permissionSourceSchema>;

const roleCellSchema = z.object({
  allowed: z.boolean(),
  /** The Director set it; false means the catalog default. */
  changed: z.boolean(),
});

/** One row per permission key, a cell per assignable role. */
export const rolePermissionsSchema = z.object({
  rows: z.array(
    z.object({
      permission: z.string(),
      admin: roleCellSchema,
      super_admin: roleCellSchema,
      account_manager: roleCellSchema,
    }),
  ),
});
export type RolePermissions = z.infer<typeof rolePermissionsSchema>;

export const personPermissionsSchema = z.object({
  person: staffOptionSchema,
  rows: z.array(
    z.object({
      permission: z.string(),
      allowed: z.boolean(),
      source: permissionSourceSchema,
      /** What their role alone would give, for "Reset to role". */
      roleAllows: z.boolean(),
    }),
  ),
});
export type PersonPermissions = z.infer<typeof personPermissionsSchema>;
