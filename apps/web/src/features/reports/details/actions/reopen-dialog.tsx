import type { ActivityReport } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { useRefreshReports } from "../../common/use-refresh-reports";
import { reportsApi } from "../../reports-api";

interface ReopenDialogProps {
  report: ActivityReport;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Puts a reviewed report back with its reviewers. */
export function ReopenDialog({ report, open, onOpenChange }: ReopenDialogProps) {
  const { t } = useTranslation();
  const refresh = useRefreshReports();
  const reopening = useMutation({
    mutationFn: () => reportsApi.reopen(report.id),
    onSuccess: async () => {
      toast.success(t("reports.reopen.done"));
      onOpenChange(false);
      await refresh();
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reopening.reset();
        onOpenChange(next);
      }}
      variant="primary"
      title={t("reports.reopen.title")}
      description={t("reports.reopen.body")}
      confirmLabel={t("reports.reopen.action")}
      cancelLabel={t("shared.cancel")}
      pending={reopening.isPending}
      onConfirm={() => reopening.mutate()}
    >
      {reopening.isError && (
        <FormAlert>{errorMessage(reopening.error, t, { 409: "reports.review.changed" })}</FormAlert>
      )}
    </ConfirmDialog>
  );
}
