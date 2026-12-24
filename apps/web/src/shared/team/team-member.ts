import {
  ASSIGNMENT_STATUSES,
  WORK_NOTE_MAX_LENGTH,
  type AssignmentStatus,
} from "@cpsdesk/contracts";
import { z } from "zod";

/** Someone chosen in a Team step, as the phase and content forms hold them. */
export const teamMemberForm = z.object({
  userId: z.string(),
  status: z.enum(ASSIGNMENT_STATUSES),
  assignmentNote: z.string().max(WORK_NOTE_MAX_LENGTH),
  requireEstimate: z.boolean(),
});
export type TeamMember = z.infer<typeof teamMemberForm>;

/** The part of a saved teammate the form can change. */
export interface SavedMember {
  id: string;
  status: AssignmentStatus;
  assignmentNote: string | null;
  requireEstimate: boolean;
}

export const newMember = (userId: string): TeamMember => ({
  userId,
  status: "todo",
  assignmentNote: "",
  requireEstimate: false,
});

export const teamMembersOf = (saved: readonly SavedMember[]): TeamMember[] =>
  saved.map((person) => ({
    userId: person.id,
    status: person.status,
    assignmentNote: person.assignmentNote ?? "",
    requireEstimate: person.requireEstimate,
  }));

/**
 * The people as the API takes them. A status goes only where the editor
 * changed it, so a person's own change made meanwhile isn't undone.
 */
export function teamBodyOf(
  members: readonly TeamMember[],
  saved: readonly Pick<SavedMember, "id" | "status">[] = [],
) {
  const savedStatus = new Map(saved.map((person) => [person.id, person.status]));
  return members.map(({ status, ...member }) =>
    savedStatus.get(member.userId) === status ? member : { ...member, status },
  );
}
