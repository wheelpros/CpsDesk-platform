import type { ActivityReport } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { useRefreshReports } from "../../common/use-refresh-reports";
import { ReviewersField } from "../../people/reviewers-field";
import { reportsApi } from "../../reports-api";
import { useReviewerChoices } from "./use-reviewer-choices";

interface ReviewersDialogProps {
  report: ActivityReport;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Chooses who reviews a report that isn't reviewed yet. */
export function ReviewersDialog({ report, open, onOpenChange }: ReviewersDialogProps) {
  const { t } = useTranslation();
  const refresh = useRefreshReports();
  const choices = useReviewerChoices(report);
  const [reviewerIds, setReviewerIds] = useState(() => report.reviewers.map(({ id }) => id));
  const [tried, setTried] = useState(false);
  const change = useMutation({
    mutationFn: () =>
      reportsApi.changeReviewers(report.id, { reviewerIds, version: report.version }),
    onSuccess: async () => {
      toast.success(t("reports.changeReviewers.done"));
      onOpenChange(false);
      await refresh();
    },
  });
  const save = () => {
    setTried(true);
    if (reviewerIds.length) change.mutate();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("shared.cancel")}>
        <DialogHeader>
          <DialogTitle>{t("reports.changeReviewers.action")}</DialogTitle>
          <DialogDescription>
            <bdi>{report.title}</bdi>
          </DialogDescription>
        </DialogHeader>
        <ReviewersField
          choices={choices}
          value={reviewerIds}
          onChange={setReviewerIds}
          error={tried && !reviewerIds.length ? t("reports.form.reviewersRequired") : undefined}
        />
        {change.isError && (
          <FormAlert>{errorMessage(change.error, t, { 409: "reports.form.stale" })}</FormAlert>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {t("shared.cancel")}
          </Button>
          <Button onClick={save} disabled={change.isPending} aria-busy={change.isPending}>
            {t("reports.form.saveChanges")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
