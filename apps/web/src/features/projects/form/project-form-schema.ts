import { z } from "zod";
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_STATUSES,
  PROJECT_TITLE_MAX_LENGTH,
  type StaffProject,
} from "@cpsdesk/contracts";

/* The rules the API checks, with the reader's own messages. */
export const projectForm = z
  .object({
    clientId: z.string().min(1, "projects.form.clientRequired"),
    title: z
      .string()
      .trim()
      .min(1, "projects.form.titleRequired")
      .max(PROJECT_TITLE_MAX_LENGTH, "projects.form.tooLong"),
    description: z.string().max(PROJECT_DESCRIPTION_MAX_LENGTH, "projects.form.tooLong"),
    startDate: z.iso.date("projects.form.dateRequired"),
    endDate: z.iso.date("projects.form.dateRequired"),
    status: z.enum(PROJECT_STATUSES),
    progress: z.number().int().min(0).max(100),
    managerId: z.string().nullable(),
    memberIds: z.array(z.string()),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "projects.form.endBeforeStart",
    path: ["endDate"],
  });
export type ProjectFormValues = z.infer<typeof projectForm>;

export function emptyProject(): ProjectFormValues {
  const today = new Date().toISOString().slice(0, 10);
  return {
    clientId: "",
    title: "",
    description: "",
    startDate: today,
    endDate: today,
    status: "planning",
    progress: 0,
    managerId: null,
    memberIds: [],
  };
}

export function valuesOf(project: StaffProject): ProjectFormValues {
  return {
    clientId: project.client.id,
    title: project.title,
    description: project.description ?? "",
    startDate: project.startDate,
    endDate: project.endDate,
    status: project.status,
    progress: project.progress,
    managerId: project.manager?.id ?? null,
    memberIds: project.members.map((member) => member.id),
  };
}
