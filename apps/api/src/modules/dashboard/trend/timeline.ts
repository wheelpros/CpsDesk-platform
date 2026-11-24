import type { AssignmentStatus } from "@cpsdesk/contracts";

export interface StatusEvent {
  status: AssignmentStatus;
  at: Date;
}

/** Where something stood at an instant; undefined before it existed. */
export type StatusAt = (at: Date) => AssignmentStatus | undefined;

/** One assignment's history: the latest status set at or before each instant. */
export function timeline(events: readonly StatusEvent[]): StatusAt {
  const ordered = [...events].sort((a, b) => a.at.getTime() - b.at.getTime());
  return (at) => ordered.findLast((event) => event.at.getTime() <= at.getTime())?.status;
}

/** Events grouped by a key, such as phase and person. */
export function timelinesBy<T extends StatusEvent>(
  events: readonly T[],
  keyOf: (event: T) => string,
): Map<string, StatusAt> {
  const grouped = new Map<string, T[]>();
  for (const event of events) {
    const key = keyOf(event);
    grouped.set(key, [...(grouped.get(key) ?? []), event]);
  }
  return new Map([...grouped].map(([key, list]) => [key, timeline(list)]));
}
