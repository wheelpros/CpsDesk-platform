import type { ActivityReport } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { useRefreshReports } from "../../common/use-refresh-reports";
import { usePersonName } from "../../people/use-person-name";
import { reportsApi } from "../../reports-api";
import { changesAsked, reviewInputOf, type ReviewValues } from "./review-values";

/** Finishes the review, or sends the report back when any activity needs changes. */
export function useFinishReview(report: ActivityReport) {
  const { t } = useTranslation();
  const refresh = useRefreshReports();
  const nameOf = usePersonName();
  const review = useMutation({
    mutationFn: (values: ReviewValues) =>
      reportsApi.review(report.id, reviewInputOf(values, report.version)),
    onSuccess: async (_, values) => {
      const done = changesAsked(values) ? "reports.review.sentBack" : "reports.review.finished";
      toast.success(t(done, { name: isolate(nameOf(report.author)) }));
      await refresh();
    },
  });
  return {
    finish: review.mutate,
    isPending: review.isPending,
    problem: review.error
      ? errorMessage(review.error, t, {
          403: "reports.review.changed",
          409: "reports.review.changed",
        })
      : null,
  };
}
