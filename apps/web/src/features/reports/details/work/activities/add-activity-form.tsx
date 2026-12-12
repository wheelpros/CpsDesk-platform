import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_TITLE_MAX_LENGTH,
  type ActivityReport,
} from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { DialogFooter } from "@/shared/ui/dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { OptionalTag } from "../../../common/optional-tag";
import { reportsApi } from "../../../reports-api";
import { changesTo, reportQuery } from "../../../reports-queries";

interface AddActivityFormProps {
  report: ActivityReport;
  onAdded: (activityId: string) => void;
  onClose: () => void;
}

/** What to do, and any details. */
export function AddActivityForm({ report, onAdded, onClose }: AddActivityFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState } = useForm({
    defaultValues: { title: "", details: "" },
  });
  const adding = useMutation({
    ...changesTo(report.id),
    mutationFn: (values: { title: string; details: string }) =>
      reportsApi.addActivity(report.id, values),
    onSuccess: (saved) => {
      queryClient.setQueryData(reportQuery(report.id).queryKey, saved);
      toast.success(t("reports.fill.added"));
      onClose();
      const added = saved.activities.at(-1);
      if (added) onAdded(added.id);
    },
  });
  const titleError = formState.errors.title && t("reports.activity.titleRequired");
  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => adding.mutate(values))}
      className="grid gap-4"
    >
      <FormField label={t("reports.activity.title")} error={titleError}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            maxLength={REPORT_TITLE_MAX_LENGTH}
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...register("title", { validate: (title) => Boolean(title.trim()) })}
          />
        )}
      </FormField>
      <FormField label={t("reports.activity.details")} aside={<OptionalTag />}>
        {({ id }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={3}
            maxLength={REPORT_DETAILS_MAX_LENGTH}
            {...register("details")}
          />
        )}
      </FormField>
      {adding.isError && <FormAlert>{errorMessage(adding.error, t)}</FormAlert>}
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t("shared.cancel")}
        </Button>
        <Button type="submit" disabled={adding.isPending} aria-busy={adding.isPending}>
          {t("reports.activity.add")}
        </Button>
      </DialogFooter>
    </form>
  );
}
