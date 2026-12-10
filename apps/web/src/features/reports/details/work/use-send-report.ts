import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { useRefreshReports } from "../../common/use-refresh-reports";
import { reportsApi } from "../../reports-api";
import { changesTo } from "../../reports-queries";
import type { ReportSaves } from "./saves/use-report-saves";

/** Sends the report to its reviewers, after any save still on its way and only if that worked. */
export function useSendReport(reportId: string, saves: ReportSaves) {
  const { t } = useTranslation();
  const refresh = useRefreshReports();
  const sending = useMutation({
    ...changesTo(reportId),
    mutationFn: async () => {
      if (saves.hasFailed()) throw new Error("A change isn't saved");
      return reportsApi.send(reportId);
    },
    onSuccess: async () => {
      toast.success(t("reports.send.done"));
      await refresh();
    },
  });
  return {
    send: () => sending.mutate(),
    isPending: sending.isPending,
    reset: sending.reset,
    problem: sending.error ? errorMessage(sending.error, t, { 409: "reports.form.stale" }) : null,
  };
}
