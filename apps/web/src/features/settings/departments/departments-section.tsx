import { useQuery } from "@tanstack/react-query";
import { Network } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { SwitchRow } from "@/shared/ui/switch-row";
import { AddDepartmentForm } from "./add-department-form";
import { DepartmentRow } from "./department-row";
import { departmentsQuery } from "./departments-api";

/** The teams staff belong to. An archived one keeps its people but takes no new ones. */
export function DepartmentsSection() {
  const { t } = useTranslation();
  const departments = useQuery(departmentsQuery);
  const [showArchived, setShowArchived] = useState(false);
  const all = departments.data?.items ?? [];
  const shown = all.filter((department) => showArchived || !department.archived);
  const archivedCount = all.length - all.filter((department) => !department.archived).length;

  return (
    <Card aria-labelledby="settings-departments">
      <CardHeader>
        <div>
          <CardTitle id="settings-departments">{t("settings.departments.title")}</CardTitle>
          <CardDescription>{t("settings.departments.description")}</CardDescription>
        </div>
      </CardHeader>
      <AddDepartmentForm />
      {departments.isPending && <LoadingRows />}
      {departments.isError && <LoadFailure error={departments.error} />}
      {departments.data && shown.length === 0 && (
        <EmptyState
          icon={Network}
          title={t("settings.departments.emptyTitle")}
          body={t("settings.departments.emptyBody")}
        />
      )}
      {shown.length > 0 && (
        <ul className="divide-y divide-line">
          {shown.map((department) => (
            <DepartmentRow key={department.id} department={department} />
          ))}
        </ul>
      )}
      {archivedCount > 0 && (
        <div className="border-t border-line px-4 py-4 tablet:px-6">
          <SwitchRow
            label={t("settings.departments.showArchived", { count: archivedCount })}
            checked={showArchived}
            onChange={setShowArchived}
          />
        </div>
      )}
    </Card>
  );
}
