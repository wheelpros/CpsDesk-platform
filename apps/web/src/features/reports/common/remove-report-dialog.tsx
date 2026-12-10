import type { ReportRow } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { reportsApi } from "../reports-api";
import { useRefreshReports } from "./use-refresh-reports";

/** An own draft is deleted; a request nobody started is withdrawn, and its person is told. */
export const removalWords = (report: Pick<ReportRow, "requestedBy">) =>
  report.requestedBy ? "reports.withdraw" : "reports.delete";

interface RemoveReportDialogProps {
  report: Pick<ReportRow, "id" | "title" | "requestedBy">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Leaves the report's own page before its data is refreshed. */
  onRemoved?: () => void;
}

export function RemoveReportDialog(props: RemoveReportDialogProps) {
  const { report, open, onOpenChange, onRemoved } = props;
  const { t } = useTranslation();
  const refresh = useRefreshReports();
  const words = removalWords(report);
  const named = { name: isolate(report.title) };
  const removal = useMutation({
    mutationFn: () => reportsApi.withdraw(report.id),
    onSuccess: async () => {
      toast.warning(t(`${words}.done`, named));
      onOpenChange(false);
      onRemoved?.();
      await refresh();
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) removal.reset();
        onOpenChange(next);
      }}
      title={t(`${words}.title`)}
      description={t(`${words}.body`, named)}
      confirmLabel={t(`${words}.action`)}
      cancelLabel={t("reports.withdraw.keep")}
      pending={removal.isPending}
      onConfirm={() => removal.mutate()}
    >
      {removal.isError && (
        <FormAlert>{errorMessage(removal.error, t, {}, "reports.withdraw.failed")}</FormAlert>
      )}
    </ConfirmDialog>
  );
}
