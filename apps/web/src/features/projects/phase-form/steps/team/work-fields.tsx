import { PHASE_PRIORITIES } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Segmented } from "@/shared/ui/segmented";
import type { PhaseFormValues } from "../../model/phase-form-schema";

/** How pressing the phase is, and when the team should have it done. */
export function WorkFields({ form }: { form: UseFormReturn<PhaseFormValues> }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5 tablet:grid-cols-2">
      <Controller
        control={form.control}
        name="priority"
        render={({ field }) => (
          <Segmented
            label={t("projects.phaseForm.priority")}
            value={field.value}
            onChange={field.onChange}
            options={PHASE_PRIORITIES.map((value) => ({
              value,
              label: t(`projects.priority.${value}`),
            }))}
          />
        )}
      />
      <Controller
        control={form.control}
        name="dueDate"
        render={({ field }) => (
          <FormField label={t("projects.phaseForm.dueDate")}>
            {({ id }) => (
              <DatePicker
                id={id}
                value={field.value}
                onChange={field.onChange}
                placeholder={t("projects.form.pickDate")}
                clearLabel={t("projects.form.clearDate")}
              />
            )}
          </FormField>
        )}
      />
    </div>
  );
}
