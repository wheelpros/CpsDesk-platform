import type { AssignmentStatus } from "@cpsdesk/contracts";
import type { AssignmentEventRow } from "../trend/assignment-history.repository";
import { timelinesBy, type StatusAt } from "../trend/timeline";
import type { TeamPhaseRow } from "./team-work.repository";
import { teamStatus } from "./team-status";

/**
 * Where a phase stood for the team at any instant: nowhere before it was
 * made, then by the team rule over the people on it at the time. Narrowed to
 * one person, by that person's own status, as the list shows it.
 */
export function teamTimelines(
  phases: readonly TeamPhaseRow[],
  history: readonly AssignmentEventRow[],
  person: string | undefined,
): Map<string, StatusAt> {
  const byPerson = timelinesBy(history, (event) => `${event.phaseId}:${event.userId}`);
  const peopleOf = new Map<string, StatusAt[]>();
  for (const event of history) {
    if (person && event.userId !== person) continue;
    const key = `${event.phaseId}:${event.userId}`;
    const list = peopleOf.get(event.phaseId) ?? [];
    if (!list.includes(byPerson.get(key)!)) list.push(byPerson.get(key)!);
    peopleOf.set(event.phaseId, list);
  }
  return new Map(
    phases.map((phase) => {
      const people = peopleOf.get(phase.phaseId) ?? [];
      const statusAt: StatusAt = (at) => {
        if (phase.createdAt.getTime() > at.getTime()) return undefined;
        const statuses = people
          .map((personAt) => personAt(at))
          .filter((status): status is AssignmentStatus => status !== undefined);
        if (person) return statuses[0];
        return teamStatus(statuses, false);
      };
      return [phase.phaseId, statusAt];
    }),
  );
}
