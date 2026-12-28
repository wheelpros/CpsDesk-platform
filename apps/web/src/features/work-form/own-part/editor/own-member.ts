import { WORK_NOTE_MAX_LENGTH, type AssignmentStatus } from "@cpsdesk/contracts";
import { z } from "zod";
import { fieldsFromEstimate } from "@/shared/estimates/estimate-duration";
import {
  estimateForm,
  estimateProblem,
  estimateToSave,
  type EstimatedWork,
} from "@/shared/estimates/own-estimate";
import type { TeamMember } from "@/shared/team/team-member";
import type { OwnWorkBody } from "../own-part-schema";

/* An editor who is on the team too: what only they fill in, on their own card in the Team step. */

export const ownFieldsForm = z.object({
  estimate: estimateForm,
  workNote: z.string().max(WORK_NOTE_MAX_LENGTH, "shared.tooLong"),
});
export type OwnFields = z.infer<typeof ownFieldsForm>;

interface SavedPart {
  id: string;
  status: AssignmentStatus;
  estimateMinutes: number | null;
  workNote: string | null;
}

/** The editor, and the people on it as saved. */
export interface OwnMember {
  userId: string;
  saved?: readonly SavedPart[];
}

const savedPartOf = ({ userId, saved = [] }: OwnMember) =>
  saved.find((person) => person.id === userId);

export function ownFieldsOf(own: OwnMember): OwnFields {
  const part = savedPartOf(own);
  return {
    estimate: fieldsFromEstimate(part?.estimateMinutes ?? null),
    workNote: part?.workNote ?? "",
  };
}

interface TeamValues {
  teammates: readonly TeamMember[];
  own: OwnFields;
}

/** The editor's card, and their part as it stands; nothing when they aren't on the team. */
export function ownCardOf(teammates: readonly TeamMember[], own: OwnMember) {
  const member = teammates.find(({ userId }) => userId === own.userId);
  if (!member) return null;
  const saved = savedPartOf(own);
  const part: EstimatedWork = {
    status: saved?.status ?? "todo",
    requireEstimate: member.requireEstimate,
    estimateMinutes: saved?.estimateMinutes ?? null,
  };
  return { member, part, savedNote: saved?.workNote ?? "" };
}

export function ownFieldsProblem(values: TeamValues, own: OwnMember): string | null {
  const card = ownCardOf(values.teammates, own);
  return card && estimateProblem(card.part, card.member.status, values.own.estimate);
}

/** What to save of the editor's own part; nothing when it is as it was. */
export function ownChangeOf(values: TeamValues, own: OwnMember): OwnWorkBody | null {
  const card = ownCardOf(values.teammates, own);
  if (!card) return null;
  const { member, part, savedNote } = card;
  const estimateMinutes = estimateToSave(part, member.status, values.own.estimate);
  const isSame =
    member.status === part.status &&
    (estimateMinutes ?? part.estimateMinutes) === part.estimateMinutes &&
    values.own.workNote.trim() === savedNote;
  return isSame ? null : { status: member.status, estimateMinutes, workNote: values.own.workNote };
}
