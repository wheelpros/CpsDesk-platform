import { z } from "zod";
import {
  PHASE_LINK_MAX_LENGTH,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_PRIORITIES,
  PHASE_TITLE_MAX_LENGTH,
  WORK_NOTE_MAX_LENGTH,
  type StaffPhase,
} from "@cpsdesk/contracts";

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
  publishNow: z.boolean(),
  teammates: z.array(
    z.object({
      userId: z.string(),
      workNote: z.string().max(WORK_NOTE_MAX_LENGTH, "projects.form.tooLong"),
    }),
  ),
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
  publishNow: false,
  teammates: [],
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
  publishNow: phase.visibility !== "draft" && !phase.date,
  teammates: phase.teammates.map((t) => ({ userId: t.id, workNote: t.workNote ?? "" })),
});

/** The body the API takes: empty fields are none. */
export const phaseBodyOf = (values: PhaseFormValues) => ({
  title: values.title,
  link: values.link.trim() || null,
  description: values.description,
  date: values.date || null,
  time: values.date && values.time ? values.time : null,
  dueDate: values.dueDate || null,
  priority: values.priority,
  notes: values.notes.trim() || null,
  publishNow: values.publishNow,
  teammates: values.teammates.map((t) => ({
    userId: t.userId,
    workNote: t.workNote.trim() || null,
  })),
});
