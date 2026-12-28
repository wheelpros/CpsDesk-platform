import type { AssignmentStatus } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { EstimateFields } from "@/shared/estimates/estimate-fields";
import { asksEstimate, type EstimatedWork } from "@/shared/estimates/own-estimate";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { formatList } from "@/shared/lib/lists";
import { ProgressSelect } from "@/shared/team/progress-select";
import { FormField } from "@/shared/ui/form-field";
import { OwnNoteField } from "./own-note-field";
import type { OwnPartValues } from "./own-part-schema";
import type { OwnPartWork } from "./use-own-part";

interface OwnWorkFieldsProps {
  part: EstimatedWork;
  statuses: readonly AssignmentStatus[];
  /** The names of what is still empty, when they try to finish without it. */
  missing: readonly string[];
  work: Pick<OwnPartWork, "onStatus" | "onEstimate" | "pending">;
}

/** How someone's part is going: their progress, how long it takes, and their note. */
export function OwnWorkFields({ part, statuses, missing, work }: OwnWorkFieldsProps) {
  const { t, i18n } = useTranslation();
  const form = useFormContext<OwnPartValues>();
  const errorOf = useErrorOf(form);
  const status = form.watch("status");
  const notDone = missing.length
    ? t("workInputs.beforeDone", { inputs: formatList([...missing], i18n.language) })
    : undefined;
  return (
    <>
      <FormField label={t("workInputs.myProgress")} error={notDone}>
        {({ id, describedBy, isInvalid }) => (
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <ProgressSelect
                value={field.value}
                onChange={work.onStatus}
                label={t("workInputs.myProgress")}
                options={statuses}
                disabled={work.pending}
                field={{ id, describedBy, isInvalid, ref: field.ref }}
              />
            )}
          />
        )}
      </FormField>
      {asksEstimate(part, status) && (
        <Controller
          control={form.control}
          name="estimate"
          render={({ field }) => (
            <EstimateFields
              value={field.value}
              onChange={work.onEstimate}
              error={errorOf("estimate")}
              disabled={work.pending}
              inputRef={field.ref}
            />
          )}
        />
      )}
      <Controller
        control={form.control}
        name="workNote"
        render={({ field }) => (
          <OwnNoteField value={field.value} onChange={field.onChange} disabled={work.pending} />
        )}
      />
    </>
  );
}
