import type { AgencyRow } from "@cpsdesk/db";
import type { DirectorArea, LiveAccess } from "../../connected-apps/access/staff-policy";

export interface StaffPrincipal {
  source: "mcp";
  agencyId: string;
  userId: string;
  clientAccountId?: string;
  applicationId: string;
  grantId: string;
  requestId: string;
  agency: string;
  /** Per-request bookkeeping. Never reused by a different request. */
  confirmationId?: string;
  recorded?: boolean;
  timeZone: string;
  defaultLocale: AgencyRow["defaultLocale"];
  displayName: string;
  /** Director-only visibility must hold both at approval and on this request. */
  directorFor?: (area: DirectorArea) => boolean;
  /** The areas open to this call, with the permissions each may use. Identity is always open. */
  access: LiveAccess;
}
