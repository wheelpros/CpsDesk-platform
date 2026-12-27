import type { DemoRequest } from "@cpsdesk/contracts";
import type { demoRequests } from "@cpsdesk/db";

export type DemoRequestRow = typeof demoRequests.$inferSelect;

export const toDemoRequest = ({
  agencyId: _,
  receivedAt,
  ...row
}: DemoRequestRow): DemoRequest => ({
  ...row,
  receivedAt: receivedAt.toISOString(),
});
