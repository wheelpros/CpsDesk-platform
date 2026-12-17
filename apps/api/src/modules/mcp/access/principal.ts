import type { LiveAccess } from "../../connected-apps/access/staff-policy";

export interface StaffPrincipal {
  source: "mcp";
  agencyId: string;
  userId: string;
  applicationId: string;
  grantId: string;
  requestId: string;
  agency: string;
  timeZone: string;
  displayName: string;
  /** The areas open to this call, with the permissions each may use. Identity is always open. */
  access: LiveAccess;
}
