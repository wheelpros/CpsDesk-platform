import type { DemoRequest, Industry } from "@cpsdesk/contracts";
import type { demoRequests } from "@cpsdesk/db";

export type DemoRequestRow = typeof demoRequests.$inferSelect;

/** Without the link: only asking for that one demo's link gives it out. */
export const toDemoRequest = ({
  agencyId: _agencyId,
  demoLinkUrl: _demoLinkUrl,
  receivedAt,
  industry,
  ...row
}: DemoRequestRow): DemoRequest => ({
  ...row,
  industry: industry as Industry | null,
  receivedAt: receivedAt.toISOString(),
});
