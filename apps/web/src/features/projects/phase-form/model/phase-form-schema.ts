import { z } from "zod";
import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_PRIORITIES,
  PHASE_TEAMMATE_LIMIT,
  PHASE_TITLE_MAX_LENGTH,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { askOnSaveSchema, dontAsk } from "@/features/approvals/ask-on-save";
import { linkField, richTextLength, scheduleProblems } from "@/features/work-form/model/rules";
import type { Schedule, ScheduleBody } from "@/features/work-form/model/schedule";
import { teamBodyOf, teamMemberForm, teamMembersOf } from "@/shared/team/team-member";

/* The rules the API checks, with the reader's own messages. */
export const phaseForm = z.object({
  title: z
    .string()
    .trim()
    .min(1, "projects.phaseForm.titleRequired")
    .max(PHASE_TITLE_MAX_LENGTH, "shared.tooLong"),
  link: linkField(PHASE_LINK_MAX_LENGTH),
  description: z.string(),
  date: z.string(),
  time: z.string(),
  dueDate: z.string(),
  priority: z.enum(PHASE_PRIORITIES),
  notes: z.string().max(PHASE_NOTES_MAX_LENGTH, "shared.tooLong"),
  teammates: z.array(teamMemberForm).max(PHASE_TEAMMATE_LIMIT, "workTeam.full"),
  /** Asking the client to approve, sent after the save. */
  ask: askOnSaveSchema,
});
export type PhaseFormValues = z.infer<typeof phaseForm>;

/** The rules that depend on the day and on what was saved. */
export const phaseFormFor = (dates: { today: string; saved?: Schedule }) =>
  phaseForm.superRefine((values, context) => {
    const fail = (path: keyof PhaseFormValues, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (richTextLength(values.description) > PHASE_DESCRIPTION_TEXT_MAX_LENGTH) {
      fail("description", "shared.tooLong");
    }
    const { date, time } = scheduleProblems(values, dates);
    if (date) fail("date", date);
    if (time) fail("time", time);
  });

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

export const scheduleOf = ({ date, time }: Pick<StaffPhase, "date" | "time">): Schedule => ({
  date: date ?? "",
  time: time ?? "",
});

export const phaseValuesOf = (phase: StaffPhase): PhaseFormValues => ({
  title: phase.title,
  link: phase.link ?? "",
  description: phase.description,
  ...scheduleOf(phase),
  dueDate: phase.dueDate ?? "",
  priority: phase.priority,
  notes: phase.notes ?? "",
  teammates: teamMembersOf(phase.teammates),
  ask: dontAsk(),
});

/** The body the API takes: empty fields are none. */
export const phaseBodyOf = (
  values: PhaseFormValues,
  schedule: ScheduleBody,
  savedTeam?: StaffPhase["teammates"],
) => ({
  title: values.title,
  link: values.link.trim() || null,
  description: values.description,
  dueDate: values.dueDate || null,
  priority: values.priority,
  notes: values.notes.trim() || null,
  ...schedule,
  teammates: teamBodyOf(values.teammates, savedTeam),
});
