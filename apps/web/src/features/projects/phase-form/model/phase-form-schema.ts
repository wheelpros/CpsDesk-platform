import { z } from "zod";
import {
  PHASE_LINK_MAX_LENGTH,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_PRIORITIES,
  PHASE_TEAMMATE_LIMIT,
  PHASE_TITLE_MAX_LENGTH,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { askOnSaveSchema, dontAsk } from "@/features/approvals/ask-on-save";
import { teamBodyOf, teamMemberForm, teamMembersOf } from "@/shared/team/team-member";
import type { SaveIntent } from "./phase-schedule";

const webLink = (value: string) => {
  if (!value.trim()) return true;
  try {
    return ["http:", "https:"].includes(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
};

/* The rules the API checks, with the reader's own messages. */
export const phaseForm = z.object({
  title: z
    .string()
    .trim()
    .min(1, "projects.phaseForm.titleRequired")
    .max(PHASE_TITLE_MAX_LENGTH, "projects.form.tooLong"),
  link: z
    .string()
    .max(PHASE_LINK_MAX_LENGTH, "projects.form.tooLong")
    .refine(webLink, "projects.phaseForm.linkInvalid"),
  description: z.string(),
  date: z.string(),
  time: z.string(),
  dueDate: z.string(),
  priority: z.enum(PHASE_PRIORITIES),
  notes: z.string().max(PHASE_NOTES_MAX_LENGTH, "projects.form.tooLong"),
  teammates: z.array(teamMemberForm).max(PHASE_TEAMMATE_LIMIT, "workTeam.full"),
  /** Asking the client to approve, sent after the save. */
  ask: askOnSaveSchema,
});
export type PhaseFormValues = z.infer<typeof phaseForm>;

export const emptyPhase = (): PhaseFormValues => ({
  title: "",
  link: "",
  description: "",
  date: "",
  time: "",
  dueDate: "",
  priority: "medium",
  notes: "",
  teammates: [],
  ask: dontAsk(),
});

export const phaseValuesOf = (phase: StaffPhase): PhaseFormValues => ({
  title: phase.title,
  link: phase.link ?? "",
  description: phase.description,
  date: phase.date ?? "",
  time: phase.time ?? "",
  dueDate: phase.dueDate ?? "",
  priority: phase.priority,
  notes: phase.notes ?? "",
  teammates: teamMembersOf(phase.teammates),
  ask: dontAsk(),
});

/**
 * The body the API takes: empty fields are none. A draft carries no date,
 * and publishing without one publishes now.
 */
export const phaseBodyOf = (
  values: PhaseFormValues,
  intent: SaveIntent,
  savedTeam?: StaffPhase["teammates"],
) => {
  const publishing = intent === "publish";
  const date = publishing ? values.date : "";
  return {
    title: values.title,
    link: values.link.trim() || null,
    description: values.description,
    date: date || null,
    time: date && values.time ? values.time : null,
    dueDate: values.dueDate || null,
    priority: values.priority,
    notes: values.notes.trim() || null,
    publishNow: publishing && !date,
    teammates: teamBodyOf(values.teammates, savedTeam),
  };
};
