import type { ActivityWork, EndOfDay } from "@cpsdesk/contracts";

export const hasWork = ({ status = "todo", outcome = null }: Partial<ActivityWork>) =>
  status !== "todo" || outcome !== null;

/** In progress rather than to fill in: any activity worked on, or any end-of-day answer. */
export const isStarted = (activities: readonly Partial<ActivityWork>[], endOfDay: EndOfDay) =>
  activities.some(hasWork) || Object.values(endOfDay).some((answer) => answer !== null);
