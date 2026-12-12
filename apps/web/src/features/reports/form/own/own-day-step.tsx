import { REPORT_FILE_LIMIT, type StoredFile } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { DayFields } from "../../day/day-fields";
import { ReportStepHeading } from "../common/report-step-heading";
import type { OwnReportValues } from "./own-report-values";

interface OwnDayStepProps {
  existing: readonly StoredFile[];
  files: FileChanges;
  onFiles: (files: FileChanges) => void;
  disabled: boolean;
}

/** The end-of-day answers and the report's files. */
export function OwnDayStep({ existing, files, onFiles, disabled }: OwnDayStepProps) {
  const { t } = useTranslation();
  const form = useFormContext<OwnReportValues>();
  const errorOf = useErrorOf(form);
  return (
    <div className="grid gap-5">
      <ReportStepHeading form="own" step="endOfDay" />
      <FormCard>
        <Controller
          control={form.control}
          name="endOfDay"
          render={({ field }) => (
            // Not checked on blur: the priority only shows once a challenge is written.
            <DayFields
              value={field.value}
              onChange={(change) => {
                field.onChange({ ...field.value, ...change });
                form.clearErrors("endOfDay");
              }}
              priorityError={errorOf("endOfDay.challengePriority")}
            />
          )}
        />
      </FormCard>
      <FormCard>
        <FilesBlock title={t("reports.day.files")}>
          <FilesField
            uploadLabel={t("reports.day.addFiles")}
            hint={t("reports.day.filesHint", { max: REPORT_FILE_LIMIT })}
            accepts="any"
            limit={REPORT_FILE_LIMIT}
            existing={existing}
            changes={files}
            onChange={onFiles}
            disabled={disabled}
          />
        </FilesBlock>
      </FormCard>
    </div>
  );
}
