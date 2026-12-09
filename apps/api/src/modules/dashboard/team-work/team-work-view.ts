import type {
  TeamMember,
  TeamPerson,
  TeamWork,
  TeamWorkItem,
  UnassignedPhase,
} from "@cpsdesk/contracts";
import { photoUrlOf } from "../../photos/photo-url";
import { buildTrend } from "../trend/build-trend";
import { byStatusThenDue, countByStatus, isOverdue } from "../work-order";
import type { TeamAssignmentRow, TeamPhaseRow, TeamSnapshot } from "./team-work.repository";
import { teamStatus } from "./team-status";
import { leadItems, otherPeople, postItems } from "./team-other-items";
import { teamTimelines } from "./team-trend";

const toPerson = (row: TeamAssignmentRow): TeamPerson => ({
  userId: row.userId,
  name: row.name,
  photoUrl: photoUrlOf(row.userId, row.photoSha256),
  status: row.status,
});

function peopleByPhase(assignments: readonly TeamAssignmentRow[]): Map<string, TeamPerson[]> {
  const byPhase = new Map<string, TeamPerson[]>();
  for (const row of assignments) {
    byPhase.set(row.phaseId, [...(byPhase.get(row.phaseId) ?? []), toPerson(row)]);
  }
  return byPhase;
}

/**
 * One phase for the team. Narrowed to one person, it stands where that
 * person's own part stands, as the original portal's person filter showed it.
 */
function toItem(
  phase: TeamPhaseRow,
  people: TeamPerson[],
  person: string | undefined,
  today: string,
): TeamWorkItem & { type: "phase" } {
  const own = person ? people.find((p) => p.userId === person)?.status : undefined;
  const statuses = people.map((p) => p.status);
  const status = own ?? teamStatus(statuses, phase.isComplete);
  return {
    type: "phase",
    phaseId: phase.phaseId,
    projectId: phase.projectId,
    projectTitle: phase.projectTitle,
    clientName: phase.clientName,
    title: phase.title,
    dueDate: phase.dueDate,
    status,
    overdue: isOverdue(status, phase.dueDate, today),
    people,
  };
}

function everyoneOn(
  assignments: readonly Omit<TeamAssignmentRow, "phaseId" | "status">[],
): TeamMember[] {
  const members = new Map<string, TeamMember>();
  for (const row of assignments) {
    members.set(row.userId, { userId: row.userId, name: row.name, role: row.role });
  }
  return [...members.values()];
}

const unassignedOf = (phases: readonly TeamPhaseRow[], byPhase: Map<string, TeamPerson[]>) =>
  phases
    .filter((phase) => !byPhase.has(phase.phaseId))
    .map((phase): UnassignedPhase => ({
      phaseId: phase.phaseId,
      title: phase.title,
      projectId: phase.projectId,
      projectTitle: phase.projectTitle,
      clientName: phase.clientName,
    }))
    .sort((a, b) => a.projectTitle.localeCompare(b.projectTitle) || a.title.localeCompare(b.title));

/**
 * Team tasks: every phase in scope with its people, and the posts and new
 * leads within reach. The person filter keeps the tasks that person is on; what needs attention and the people to pick
 * from stay the whole team's.
 */
export function presentTeamWork(
  snapshot: TeamSnapshot,
  person: string | undefined,
  now: Date,
  today: string,
): TeamWork {
  const byPhase = peopleByPhase(snapshot.assignments);
  const phaseItems = snapshot.phases
    .map((phase) => ({ phase, people: byPhase.get(phase.phaseId) ?? [] }))
    .filter(({ people }) => !person || people.some((p) => p.userId === person))
    .map(({ phase, people }) => toItem(phase, people, person, today));
  const items = [
    ...phaseItems,
    ...postItems(snapshot.posts, snapshot.postParts, person, today),
    ...leadItems(snapshot.leads, person),
  ].sort(byStatusThenDue);
  return {
    items,
    counts: {
      ...countByStatus(items.map((item) => item.status)),
      overdue: items.filter((item) => item.overdue).length,
    },
    projects: snapshot.projects,
    unassigned: unassignedOf(snapshot.phases, byPhase),
    people: everyoneOn([
      ...snapshot.assignments,
      ...otherPeople(snapshot.postParts, snapshot.leads),
    ]),
    ...trendOf(snapshot, phaseItems, person, now, today),
  };
}

/** The listed phases' last eight weeks, each judged as the list judges it today. */
function trendOf(
  snapshot: TeamSnapshot,
  items: readonly (TeamWorkItem & { type: "phase" })[],
  person: string | undefined,
  now: Date,
  today: string,
) {
  const timelines = teamTimelines(snapshot.phases, snapshot.history, person);
  return buildTrend(
    items.map((item) => ({ dueDate: item.dueDate, statusAt: timelines.get(item.phaseId)! })),
    now,
    today,
  );
}
