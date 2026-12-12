import type { ActivityReport } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { useRefreshReports } from "../../common/use-refresh-reports";
import { reportsApi } from "../../reports-api";
import { saveProblem } from "../common/save-problem";
import { planOf, type RequestValues } from "./request-values";

/** Sends a new request and opens the Team list, or saves a plan and opens its report. */
export function useSaveRequest(report?: ActivityReport) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const refresh = useRefreshReports();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  /** Set before leaving, which the leave check reads before the next render. */
  const saved = useRef(false);

  const mutation = useMutation({
    mutationFn: async (values: RequestValues) => {
      const plan = planOf(values);
      if (report) {
        await reportsApi.updatePlan(report.id, { ...plan, version: report.version });
        return;
      }
      await reportsApi.requestFrom({ ...plan, personIds: values.personIds, idempotencyKey });
    },
    onSuccess: async (_, { title, personIds }) => {
      toast.success(
        report
          ? t("reports.form.planSaved", { name: isolate(title) })
          : t("reports.form.requested", { count: personIds.length }),
      );
      saved.current = true;
      await refresh();
      await (report
        ? navigate({ to: "/activity-reports/$id", params: { id: report.id } })
        : navigate({ to: "/activity-reports", search: { tab: "team" } }));
    },
  });
  return {
    save: mutation.mutate,
    isPending: mutation.isPending,
    hasSaved: () => saved.current,
    problem: saveProblem(mutation.error, t),
  };
}
