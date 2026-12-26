import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { RetryNotice } from "../../retry-notice";
import { HeldAreas } from "./held-areas";
import type { StaffHandover } from "./use-staff-handover";

const NOBODY = "";

/** Before someone is deactivated: what stays in their name, or who takes it over. */
export function HandoverPanel({ holdings, successorId, successor, setSuccessorId }: StaffHandover) {
  const { t } = useTranslation();
  if (holdings.isPending) return <LoadingRows rows={3} />;
  if (holdings.isError)
    return <RetryNotice message={t("settings.staffChanges.handOver.failed")} query={holdings} />;

  const { areas, successors } = holdings.data;
  if (areas.length === 0)
    return (
      <p className="text-[13px] text-ink-muted">{t("settings.staffChanges.handOver.nothing")}</p>
    );

  const label = t("settings.staffChanges.handOver.to");
  const nobody = t("settings.staffChanges.handOver.nobody");
  const chosen = successor?.name ?? nobody;
  return (
    <div className="grid gap-4">
      <HeldAreas areas={areas} handedOver={successorId !== null} loading={holdings.isFetching} />
      <FormField label={label} hint={t("settings.staffChanges.handOver.toHint")}>
        {({ id, describedBy }) => (
          <Combobox
            id={id}
            describedBy={describedBy}
            label={`${label}: ${chosen}`}
            placeholder={chosen}
            searchPlaceholder={t("settings.staff.form.searchPeople")}
            emptyText={t("settings.staff.form.noPeople")}
            options={[
              { value: NOBODY, label: nobody, icon: Ban },
              ...successors.map((option) => ({
                value: option.id,
                label: option.name,
                hint: t(`roles.${option.role}`),
              })),
            ]}
            onSelect={(option) => setSuccessorId(option.value === NOBODY ? null : option.value)}
            className={successor ? "text-ink" : undefined}
          />
        )}
      </FormField>
    </div>
  );
}
