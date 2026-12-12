import { REPORT_FILE_LIMIT, type ActivityReport, type StoredFile } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { UploadTiles } from "@/shared/ui/files/upload-tiles";
import { toast } from "@/shared/ui/sonner";
import { reportsApi } from "../../reports-api";
import { changesTo, reportQuery } from "../../reports-queries";

/** The author's files on an open report, saved as they are picked or removed. */
export function ReportFiles({ report }: { report: ActivityReport }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState<readonly File[]>([]);
  const keep = (saved: ActivityReport) =>
    queryClient.setQueryData(reportQuery(report.id).queryKey, saved);

  /** One after another, so each answer holds the files before it. */
  const upload = useMutation({
    ...changesTo(report.id),
    mutationFn: async (files: File[]) => {
      setUploading(files);
      for (const file of files) {
        await reportsApi.addFile(report.id, file).then(keep, () => {
          toast.error(t("reports.details.fileFailed", { name: isolate(file.name) }));
        });
        setUploading((left) => left.filter((other) => other !== file));
      }
    },
  });
  const removal = useMutation({
    ...changesTo(report.id),
    mutationFn: (file: StoredFile) => reportsApi.removeFile(report.id, file.id),
    onSuccess: (saved, file) => {
      keep(saved);
      toast.warning(t("projects.files.fileRemoved", { name: isolate(file.name) }));
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });

  return (
    <div className="grid gap-3">
      <UploadTiles
        uploadLabel={t("reports.day.addFiles")}
        hint={t("reports.day.filesHint", { max: REPORT_FILE_LIMIT })}
        accepts="any"
        limit={REPORT_FILE_LIMIT}
        kept={report.files}
        added={uploading}
        onPick={(files) => upload.mutate(files)}
        onRemoveKept={report.can.removeFiles ? (file) => removal.mutate(file) : undefined}
        disabled={upload.isPending || removal.isPending}
      />
      {!report.can.removeFiles && (
        <p className="text-xs text-ink-muted">{t("reports.details.filesStay")}</p>
      )}
    </div>
  );
}
