import { REPORT_TITLE_MAX_LENGTH, type ReportTemplate } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormField } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Input } from "@/shared/ui/input";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { ActivityList } from "../../activities/editor/activity-list";
import { CancelLink } from "../../form/common/cancel-link";
import { FormBar } from "../../form/common/form-bar";
import { templateForm, templateValuesOf, type TemplateValues } from "./template-values";
import { useSaveTemplate } from "./use-save-template";

/** A template's name and activities, on one page without steps. */
export function TemplateForm({ template }: { template?: ReportTemplate }) {
  const { t } = useTranslation();
  const form = useForm<TemplateValues>({
    resolver: zodResolver(templateForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: templateValuesOf(template),
  });
  const errorOf = useErrorOf(form);
  const { save, isPending, hasSaved, problem } = useSaveTemplate(template);
  const { isDirty } = form.formState;
  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => save(values))}
        className="grid gap-5 pb-24 tablet:pb-0"
      >
        <FormCard>
          <FormField label={t("reports.templates.name")} error={errorOf("name")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={REPORT_TITLE_MAX_LENGTH}
                aria-required
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...form.register("name", { onChange: () => form.clearErrors("name") })}
              />
            )}
          </FormField>
        </FormCard>
        <ActivityList withWork={false} />
        {problem && <FormAlert>{problem}</FormAlert>}
        <FormBar start={<CancelLink tab="templates" />}>
          <Button type="submit" disabled={isPending} aria-busy={isPending}>
            {t("reports.templates.save")}
          </Button>
        </FormBar>
        <LeaveDialog
          when={() => isDirty && !hasSaved()}
          title={t("reports.form.leave.title")}
          body={t("reports.form.leave.body")}
        />
      </form>
    </FormProvider>
  );
}
