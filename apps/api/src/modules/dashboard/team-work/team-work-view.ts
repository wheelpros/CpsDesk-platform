import {
  PHASE_INPUTS,
  type TeamMember,
  type TeamPerson,
  type TeamWork,
  type TeamWorkItem,
} from "@cpsdesk/contracts";
import { photoUrlOf } from "../../photos/photo-url";
import { teamReportItems } from "../reports/team-reports";
import { buildTrend } from "../trend/build-trend";
import { byStatusThenDue, countByStatus, isOverdue } from "../work-order";
import type { TeamAssignmentRow, TeamPhaseRow, TeamSnapshot } from "./team-work.repository";
import { missingFrom } from "./team-missing";
import { teamStatus } from "./team-status";
import { leadItems, otherPeople, postItems } from "./team-other-items";
import { teamTimelines } from "./team-trend";

const toPerson = (row: TeamAssignmentRow): TeamPerson => ({
  userId: row.userId,
  name: row.name,
  photoUrl: photoUrlOf(row.userId, row.photoSha256),
  status: row.status,
});

function teamsByPhase(assignments: readonly TeamAssignmentRow[]) {
  const byPhase = new Map<string, TeamAssignmentRow[]>();
  for (const row of assignments) {
    byPhase.set(row.phaseId, [...(byPhase.get(row.phaseId) ?? []), row]);
  }
  return byPhase;
}

/**
 * One phase for the team. Narrowed to one person, it stands where that
 * person's own part stands, as the original portal's person filter showed it.
 */
function toItem(
  phase: TeamPhaseRow,
  team: readonly TeamAssignmentRow[],
  person: string | undefined,
  today: string,
): TeamWorkItem & { type: "phase" } {
  const own = person ? team.find((row) => row.userId === person)?.status : undefined;
  const statuses = team.map((row) => row.status);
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
    missing: missingFrom(PHASE_INPUTS, team, person),
    people: team.map(toPerson),
  };
}

function everyoneOn(
  assignments: readonly Omit<TeamAssignmentRow, "phaseId" | "status" | "missing">[],
): TeamMember[] {
  const members = new Map<string, TeamMember>();
  for (const row of assignments) {
    members.set(row.userId, { userId: row.userId, name: row.name, role: row.role });
  }
  return [...members.values()];
}

/**
 * Team tasks: every phase in scope with its people, and the posts, new
 * leads and reports within reach. The person filter keeps the tasks that person is on; the people to pick
 * from stay the whole team's.
 */
export function presentTeamWork(
  snapshot: TeamSnapshot,
  person: string | undefined,
  now: Date,
  today: string,
): TeamWork {
  const byPhase = teamsByPhase(snapshot.assignments);
  const phaseItems = snapshot.phases
    .map((phase) => ({ phase, team: byPhase.get(phase.phaseId) ?? [] }))
    .filter(({ team }) => !person || team.some((row) => row.userId === person))
    .map(({ phase, team }) => toItem(phase, team, person, today));
  const items = [
    ...phaseItems,
    ...postItems(snapshot.posts, snapshot.postParts, person, today),
    ...leadItems(snapshot.leads, person),
    ...teamReportItems(snapshot.reports, person),
  ].sort(byStatusThenDue);
  return {
    items,
    counts: {
      ...countByStatus(items.map((item) => item.status)),
      overdue: items.filter((item) => item.overdue).length,
    },
    projects: snapshot.projects,
    people: everyoneOn([
      ...snapshot.assignments,
      ...otherPeople(snapshot.postParts, snapshot.leads),
      ...snapshot.reports.flatMap((report) => report.waitingFor),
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
