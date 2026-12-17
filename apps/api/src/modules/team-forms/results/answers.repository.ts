import type { FormAnswer } from "@cpsdesk/contracts";
import {
  and,
  eq,
  inArray,
  isNotNull,
  teamAnswers as answers,
  teamRecipients as recipients,
  type TenantTx,
} from "@cpsdesk/db";

export const submitted = and(
  eq(answers.formId, recipients.formId),
  eq(answers.userId, recipients.userId),
  isNotNull(recipients.submittedAt),
);

export async function answersFor(tx: TenantTx, formId: string, userIds: string[]) {
  const grouped = new Map<string, FormAnswer[]>();
  if (!userIds.length) return grouped;
  const rows = await tx
    .select({ answer: answers })
    .from(answers)
    .innerJoin(recipients, submitted)
    .where(and(eq(answers.formId, formId), inArray(answers.userId, userIds)));
  for (const {
    answer: { id, userId, name, sizeBytes, questionId, text, choices },
  } of rows) {
    const items = grouped.get(userId) ?? [];
    const file =
      name && sizeBytes
        ? { id, name, sizeBytes, downloadUrl: `/api/team-forms/${formId}/files/${id}` }
        : null;
    items.push({ questionId, text, choices, file });
    grouped.set(userId, items);
  }
  return grouped;
}
