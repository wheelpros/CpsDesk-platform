import type { StaffAbilities, StaffMember, StaffRoleName } from "@cpsdesk/contracts";
import {
  DIRECTOR_ROLE,
  staffActionRefusal,
  type StaffMember as RuleMember,
} from "@cpsdesk/permissions";
import { photoUrlOf } from "../../photos/photo-url";
import type { StaffRow } from "./staff-list.repository";

/** A listed row as the page reads it, with what the viewer may do to them. */
export function toStaffMember(row: StaffRow, viewer: RuleMember, target: RuleMember): StaffMember {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as StaffRoleName,
    status: row.status,
    version: row.version,
    emailFailed: row.emailFailed,
    invitationExpiresAt: row.invitationExpiresAt?.toISOString() ?? null,
    pendingEmail: row.pendingEmail,
    department: row.departmentId ? { id: row.departmentId, name: row.departmentName! } : null,
    reportsTo: row.managerId ? { id: row.managerId, name: row.managerName! } : null,
    photoUrl: photoUrlOf(row.id, row.photoSha256),
    lastSignInAt: row.lastSignInAt?.toISOString() ?? null,
    can: {
      ...abilitiesOf(viewer, target),
      resetTwoStep: row.hasTwoStep && viewer.role === DIRECTOR_ROLE && viewer.id !== row.id,
    },
  };
}

function abilitiesOf(viewer: RuleMember, target: RuleMember): Omit<StaffAbilities, "resetTwoStep"> {
  const may = (action: Parameters<typeof staffActionRefusal>[2]) =>
    staffActionRefusal(viewer, target, action) === null;
  return {
    edit: may("edit"),
    role: may("role"),
    manager: may("manager"),
    active: may("active"),
    permissions: may("permissions"),
  };
}
