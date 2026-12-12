import type { ReportRow } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";

/** Who the report came from: its author, or whoever asked for it. */
export function ReportSource({ report }: { report: Pick<ReportRow, "author" | "requestedBy"> }) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const { author, requestedBy } = report;
  if (!requestedBy) return t(author.id === me.id ? "reports.source.mine" : "reports.source.own");
  if (requestedBy.id === me.id) return t("reports.source.mine");
  return (
    <Trans
      i18nKey="reports.source.requested"
      values={{ name: requestedBy.name ?? t("reports.formerMember") }}
      components={{ b: <bdi /> }}
    />
  );
}
