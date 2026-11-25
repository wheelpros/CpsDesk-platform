import { PROJECT_STATUSES } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Slider } from "@/shared/ui/slider";
import type { ProjectFormValues } from "./project-form-schema";

/** Where the project stands. */
export function ProjectProgressFields({ form }: { form: UseFormReturn<ProjectFormValues> }) {
  const { t } = useTranslation();
  return (
    <>
      <Controller
        control={form.control}
        name="status"
        render={({ field: status }) => (
          <FormField label={t("projects.form.status")}>
            {({ id }) => (
              <Select value={status.value} onValueChange={status.onChange}>
                <SelectTrigger id={id}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_STATUSES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`projects.status.${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
        )}
      />
      <Controller
        control={form.control}
        name="progress"
        render={({ field: progress }) => (
          <FormField
            label={t("projects.form.progress", { value: progress.value })}
            hint={t("projects.form.progressHint")}
          >
            {({ describedBy }) => (
              <div className="flex h-10 items-center" aria-describedby={describedBy}>
                <Slider
                  min={0}
                  max={100}
                  step={5}
                  value={[progress.value]}
                  onValueChange={([value]) => progress.onChange(value ?? 0)}
                  thumbLabel={t("projects.form.progressLabel")}
                />
              </div>
            )}
          </FormField>
        )}
      />
    </>
  );
}
