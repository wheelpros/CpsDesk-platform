import {
  ASSIGNMENT_STATUSES,
  missingInputs,
  WORK_NOTE_MAX_LENGTH,
  type AssignmentStatus,
  type InputState,
} from "@cpsdesk/contracts";
import { z } from "zod";

/** Someone chosen in a Team step, as the phase and content forms hold them. */
export interface TeamMember<Input extends string = string> {
  userId: string;
  status: AssignmentStatus;
  assignmentNote: string;
  requireEstimate: boolean;
  /** What they fill in, and all they may change unless they edit the whole of it. */
  inputs: Input[];
}

export const teamMemberForm = <Input extends string>(inputs: z.ZodType<Input[], Input[]>) =>
  z.object({
    userId: z.string(),
    status: z.enum(ASSIGNMENT_STATUSES),
    assignmentNote: z.string().max(WORK_NOTE_MAX_LENGTH),
    requireEstimate: z.boolean(),
    inputs,
  });

/** The part of a saved teammate the form can change. */
export interface SavedMember<Input extends string = string> {
  id: string;
  status: AssignmentStatus;
  assignmentNote: string | null;
  requireEstimate: boolean;
  inputs: Input[];
}

export const newMember = <Input extends string>(userId: string): TeamMember<Input> => ({
  userId,
  status: "todo",
  assignmentNote: "",
  requireEstimate: false,
  inputs: [],
});

export const teamMembersOf = <Input extends string>(
  saved: readonly SavedMember<Input>[],
): TeamMember<Input>[] =>
  saved.map((person) => ({
    userId: person.id,
    status: person.status,
    assignmentNote: person.assignmentNote ?? "",
    requireEstimate: person.requireEstimate,
    inputs: person.inputs,
  }));

/** New inputs for someone. Being given an empty one puts a finished person back to work. */
export function givenInputs<Input extends string>(
  member: Pick<TeamMember<Input>, "status" | "inputs">,
  inputs: Input[],
  state: InputState<Input>,
): Partial<TeamMember<Input>> {
  const isNew = (input: Input) => !member.inputs.includes(input);
  const isReopened =
    member.status === "done" && missingInputs(inputs.filter(isNew), state).length > 0;
  return { inputs, ...(isReopened && { status: "in_progress" }) };
}

/**
 * The people as the API takes them. A status goes only where the editor
 * changed it, so a person's own change made meanwhile isn't undone. The
 * editor's own goes with the rest of their part instead.
 */
export function teamBodyOf<Input extends string>(
  members: readonly TeamMember<Input>[],
  { saved = [], ownId }: { saved?: readonly Pick<SavedMember, "id" | "status">[]; ownId: string },
) {
  const savedStatus = new Map(saved.map((person) => [person.id, person.status]));
  return members.map(({ status, ...member }) =>
    member.userId === ownId || savedStatus.get(member.userId) === status
      ? member
      : { ...member, status },
  );
}
