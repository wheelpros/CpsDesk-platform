import { z } from "zod";
import { createFormSchema, formSectionSchema, formAnswerSchema, submitFormSchema } from "../forms";
import { idempotencyKeySchema } from "../projects/requests";
import { pageOf } from "../shared/paging";
import { staffRoleSchema, staffOptionSchema } from "../settings/staff/replies";

export const teamFormAudienceSchema = z
  .strictObject({
    everyone: z.boolean(),
    roles: z.array(staffRoleSchema).max(4),
    userIds: z.array(z.uuid()).max(1000),
  })
  .refine((q) =>
    q.everyone ? !q.roles.length && !q.userIds.length : q.roles.length + q.userIds.length > 0,
  );
export const sendTeamFormSchema = createFormSchema
  .omit({ clientId: true })
  .extend({
    audience: teamFormAudienceSchema,
    dueDate: z.iso.date().nullable(),
    idempotencyKey: idempotencyKeySchema,
  })
  .strict()
  .refine((form) => form.sections.every((s) => s.questions.every((q) => q.id === null)));
export type SendTeamForm = z.infer<typeof sendTeamFormSchema>;
export const teamAudienceOptions = z.object({ items: z.array(staffOptionSchema) });
export const teamSubmission = submitFormSchema.pick({ answers: true }).strict();
export type TeamSubmission = z.infer<typeof teamSubmission>;
export const teamFormState = z.strictObject({ closed: z.boolean() });
const summary = z.object({
  id: z.uuid(),
  title: z.string(),
  sender: z.string(),
  dueDate: z.iso.date().nullable(),
  closed: z.boolean(),
  createdAt: z.iso.datetime(),
  canAnswer: z.boolean(),
  answered: z.boolean(),
  canManage: z.boolean(),
  canReadAll: z.boolean(),
});
export const teamFormPage = pageOf(summary);
export const teamFormDetail = summary.extend({
  description: z.string().nullable(),
  sections: z.array(formSectionSchema),
  answers: z.array(formAnswerSchema).nullable(),
});
export type TeamFormDetail = z.infer<typeof teamFormDetail>;
export const teamResultsPage = pageOf(
  z.object({
    userId: z.uuid(),
    name: z.string(),
    submittedAt: z.iso.datetime().nullable(),
    answers: z.array(formAnswerSchema).nullable(),
  }),
).extend({ submitted: z.number().int().nonnegative() });
export type TeamResultsPage = z.infer<typeof teamResultsPage>;
