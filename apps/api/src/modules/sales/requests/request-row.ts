import type { DemoRequest } from "@cpsdesk/contracts";
import type { demoRequests } from "@cpsdesk/db";

export type DemoRequestRow = typeof demoRequests.$inferSelect;

/** Without the link: only asking for that one demo's link gives it out. */
export const toDemoRequest = ({
  agencyId: _agencyId,
  demoLinkUrl: _demoLinkUrl,
  receivedAt,
  ...row
}: DemoRequestRow): DemoRequest => ({
  ...row,
  receivedAt: receivedAt.toISOString(),
});
