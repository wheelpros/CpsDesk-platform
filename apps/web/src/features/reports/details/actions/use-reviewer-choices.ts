import type { ActivityReport } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { withSaved, type Choice } from "../../people/choices";
import { reportOptionsQuery } from "../../reports-queries";

/**
 * Who can review this report: never its author. The options leave the viewer
 * out, as they can't review their own, but they can review somebody else's.
 */
export function useReviewerChoices(report: ActivityReport): Choice[] {
  const { t } = useTranslation();
  const { id, name, role } = useSignedInUser();
  const options = useQuery(reportOptionsQuery);
  const people: Choice[] = [{ id, name, role }, ...(options.data?.reviewers ?? [])];
  return withSaved(
    people.filter((person) => person.id !== report.author.id),
    report.reviewers,
    t("reports.formerMember"),
  );
}
