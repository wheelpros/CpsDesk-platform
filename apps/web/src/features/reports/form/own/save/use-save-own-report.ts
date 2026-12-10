import type { ActivityReport } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { toast } from "@/shared/ui/sonner";
import { useRefreshReports } from "../../../common/use-refresh-reports";
import { saveProblem } from "../../common/save-problem";
import { saveOwnReport, type OwnReportSave, type OwnReportSaved } from "./save-own-report";

/** Saves or sends the report, says what happened, then opens it. */
export function useSaveOwnReport(report?: ActivityReport) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const refresh = useRefreshReports();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  /** Set before opening the saved report, which the leave check reads before the next render. */
  const saved = useRef(false);

  function announce({ failedFiles, sent }: OwnReportSaved, title: string) {
    if (failedFiles.length) {
      const names = formatList(failedFiles.map(isolate), i18n.language);
      return toast.error(t("reports.form.filesFailed", { names }));
    }
    if (sent === false) return toast.error(t("reports.form.sendFailed"));
    toast.success(
      sent ? t("reports.send.done") : t("reports.form.saved", { name: isolate(title) }),
    );
  }

  const mutation = useMutation({
    mutationFn: (save: Pick<OwnReportSave, "values" | "files" | "send">) =>
      saveOwnReport({ ...save, report, idempotencyKey }),
    onSuccess: async (result, { values }) => {
      announce(result, values.title);
      saved.current = true;
      await refresh();
      await navigate({ to: "/activity-reports/$id", params: { id: result.id } });
    },
  });
  return {
    save: mutation.mutate,
    isPending: mutation.isPending,
    hasSaved: () => saved.current,
    problem: saveProblem(mutation.error, t),
  };
}
