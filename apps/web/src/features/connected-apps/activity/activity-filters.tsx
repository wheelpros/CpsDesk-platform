import { useSignedInUser } from "@/features/auth/use-session";
import { useTranslation } from "react-i18next";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import {
  ACCESS_SCOPES,
  isClientScope,
  changeAreas,
  readAreas,
  changeNames,
  readNames,
  callOutcome,
  type ActivityQuery,
} from "@cpsdesk/contracts";
import { AREA_LABEL } from "../access-areas";

interface Props {
  personal: boolean;
  filters: ActivityQuery;
  change: (patch: Partial<ActivityQuery>) => void;
}
export function ActivityFilters({ personal, filters, change }: Props) {
  const { t } = useTranslation();
  const client = useSignedInUser().kind === "client";
  const visible = (scope: string) => !personal || isClientScope(scope) === client;
  const allLabel = t("connectedApps.activity.all");
  const unknown = { value: "unknown" as const, label: t("connectedApps.activity.unknown") };
  return (
    <div className="grid grid-cols-1 gap-2 tablet:grid-cols-3">
      {!personal && (
        <Input
          dir="auto"
          aria-label={t("connectedApps.director.person")}
          placeholder={t("connectedApps.director.person")}
          maxLength={150}
          value={filters.actor ?? ""}
          onChange={(e) => change({ actor: e.target.value })}
        />
      )}
      <FilterSelect
        label={t("connectedApps.director.app")}
        allLabel={allLabel}
        options={["ChatGPT", "Claude"].map((label) => ({
          label,
          value: "cpsdesk-" + label.toLowerCase(),
        }))}
        value={filters.applicationId ?? null}
        onChange={(value) => change({ applicationId: value ?? undefined })}
      />
      <FilterSelect
        label={t("connectedApps.activity.module")}
        allLabel={allLabel}
        options={[
          { value: "identity" as const, label: t("connectedApps.activity.identity") },
          ...ACCESS_SCOPES.filter(visible).map((value) => ({ value, label: t(AREA_LABEL[value]) })),
          unknown,
        ]}
        value={filters.module ?? null}
        onChange={(value) => change({ module: value ?? undefined })}
      />
      <FilterSelect
        label={t("connectedApps.activity.operation")}
        allLabel={allLabel}
        options={[
          { value: "whoami" as const, label: "whoami" },
          ...[
            ...readNames.filter((n) => visible(readAreas[n])),
            ...changeNames.filter((n) => visible(changeAreas[n])),
            "confirm_change" as const,
          ].map((value) => ({
            value,
            label: value,
          })),
          unknown,
        ]}
        value={filters.operation ?? null}
        onChange={(value) => change({ operation: value ?? undefined })}
      />
      <FilterSelect
        label={t("connectedApps.activity.outcome")}
        allLabel={allLabel}
        options={callOutcome.options.map((value) => ({
          value,
          label: t(`connectedApps.activity.${value}`),
        }))}
        value={filters.outcome ?? null}
        onChange={(value) => change({ outcome: value ?? undefined })}
      />
      <Input
        type="date"
        aria-label={t("connectedApps.activity.day")}
        value={filters.day ?? ""}
        onChange={(e) => change({ day: e.target.value })}
      />
    </div>
  );
}
