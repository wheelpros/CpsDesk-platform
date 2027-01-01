import { z } from "zod";
import type { AccessScope } from "../connected-apps/access";
import {
  inviteStaffSchema,
  setStaffActiveSchema,
  staffFieldsSchema,
} from "../settings/staff/requests";
import {
  personPermissionChangesSchema,
  rolePermissionChangesSchema,
} from "../settings/permissions/requests";

export const adminAreas = {
  add_staff: "staff:write",
  update_staff: "staff:write",
  set_staff_active: "staff:write",
  assign_staff_to_manager: "staff:write",
  set_role_permissions: "permissions:write",
  set_staff_permissions: "permissions:write",
  delete_phase: "phase_deletion:write",
} as const satisfies Record<string, AccessScope>;

// The owning service checks IDs before lookup so unavailable records give the same refusal.
const id = z.string().max(128).describe("UUID");
const placement = { departmentId: id.nullable(), reportsToId: id.nullable() };
const roles = rolePermissionChangesSchema.shape.changes;
const people = personPermissionChangesSchema.shape.changes;
export const adminInputs = {
  add_staff: inviteStaffSchema.extend(placement).strict(),
  update_staff: staffFieldsSchema.extend({ id, ...placement }).strict(),
  set_staff_active: z.strictObject({
    id,
    active: setStaffActiveSchema.shape.active,
    handOverToId: id
      .nullable()
      .default(null)
      .describe("When deactivating: who takes over their work. Null leaves it in their name."),
  }),
  assign_staff_to_manager: z.strictObject({ id, reportsToId: placement.reportsToId }),
  set_role_permissions: z.strictObject({
    changes: z.array(roles.element.strict()).min(1).max(200),
  }),
  set_staff_permissions: z.strictObject({
    id,
    changes: z.array(people.element.strict()).min(1).max(200),
  }),
  delete_phase: z.strictObject({ projectId: id, id }),
};
