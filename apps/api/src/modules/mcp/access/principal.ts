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
  /** Director-only visibility must hold both at approval and on this request. */
  directorFor?: (area: "reports:read" | "messages:read") => boolean;
  /** The areas open to this call, with the permissions each may use. Identity is always open. */
  access: LiveAccess;
}
