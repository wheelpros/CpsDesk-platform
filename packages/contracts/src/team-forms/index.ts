import { z } from "zod";
import { createFormSchema, formSectionSchema, formAnswerSchema, submitFormSchema } from "../forms";
import { confirmDeleteSchema, idempotencyKeySchema } from "../projects/requests";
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
const newForm = createFormSchema
  .omit({ clientId: true })
  .extend({ audience: teamFormAudienceSchema, dueDate: z.iso.date().nullable() })
  .strict();
const asksNewQuestions = ({ sections }: Pick<z.infer<typeof newForm>, "sections">) =>
  sections.every((s) => s.questions.every((q) => q.id === null));
export const teamFormContent = newForm.refine(asksNewQuestions);
export const sendTeamFormSchema = newForm
  .extend({ idempotencyKey: idempotencyKeySchema })
  .refine(asksNewQuestions);
export type SendTeamForm = z.infer<typeof sendTeamFormSchema>;
export const teamAudienceOptions = z.object({ items: z.array(staffOptionSchema) });
export const teamSubmission = submitFormSchema.pick({ answers: true }).strict();
export type TeamSubmission = z.infer<typeof teamSubmission>;
export const teamFormState = z.strictObject({ closed: z.boolean() });
/** Names how many had answered when the person looked, so a later answer isn't lost unseen. */
export const deleteTeamFormSchema = confirmDeleteSchema.extend({
  answered: z.number().int().nonnegative(),
});
export type DeleteTeamForm = z.infer<typeof deleteTeamFormSchema>;
export const teamFormSummary = z.object({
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
export type TeamFormSummary = z.infer<typeof teamFormSummary>;
export const teamFormPage = pageOf(teamFormSummary);
export const teamFormDetail = teamFormSummary.extend({
  description: z.string().nullable(),
  sections: z.array(formSectionSchema),
  answers: z.array(formAnswerSchema).nullable(),
  /** Names of everyone who has answered. Null for someone who can't read all answers. */
  answeredBy: z.array(z.string()).nullable(),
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
