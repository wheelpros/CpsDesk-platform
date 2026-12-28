import type { DemoLink, DemoLinkState } from "@cpsdesk/contracts";
import type { demoLinks } from "@cpsdesk/db";

export type DemoLinkRow = typeof demoLinks.$inferSelect;

export function stateOf(link: DemoLinkRow, now = new Date()): DemoLinkState {
  if (link.failedAt) return "failed";
  if (link.stoppedAt) return "stopped";
  if (link.endsAt <= now) return "ended";
  if (!link.readyAt) return "preparing";
  return link.openedAt ? "active" : "not_opened";
}

/** While its copy is kept, a link can be given more time, even after it was stopped. */
export const canExtend = (link: DemoLinkRow): boolean =>
  Boolean(link.readyAt && link.copyAgencyId && !link.failedAt);

export const toDemoLink = (link: DemoLinkRow): DemoLink => ({
  id: link.id,
  visitorName: link.visitorName,
  company: link.company,
  email: link.email,
  businessType: link.businessType as DemoLink["businessType"],
  state: stateOf(link),
  days: link.days,
  endsAt: link.endsAt.toISOString(),
  lastUsedAt: link.lastUsedAt?.toISOString() ?? null,
  createdAt: link.createdAt.toISOString(),
  canExtend: canExtend(link),
});
