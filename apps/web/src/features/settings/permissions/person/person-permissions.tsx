import { PERMISSION_AREAS } from "@cpsdesk/permissions";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadFailure } from "@/shared/ui/load-failure";
import { permissionPeopleQuery } from "../permissions-api";
import { PermissionSearch } from "../areas/permission-search";
import { useAreaFolding } from "../areas/use-area-folding";
import { PersonPermissionsForm } from "./person-permissions-form";

interface PersonPermissionsProps {
  personId: string | undefined;
  onChoose: (id: string) => void;
  onUnsaved: (unsaved: boolean) => void;
}

/** Pick someone, then allow or deny single permissions for them alone. */
export function PersonPermissions({ personId, onChoose, onUnsaved }: PersonPermissionsProps) {
  const { t } = useTranslation();
  const staff = useQuery(permissionPeopleQuery);
  const people = staff.data ?? [];
  const chosen = people.find((person) => person.id === personId);
  const [query, setQuery] = useState("");
  const choose = t("settings.permissions.choosePerson");
  const folding = useAreaFolding(PERMISSION_AREAS, query.trim() !== "");
  return (
    <Card aria-labelledby="settings-person-permissions">
      <CardHeader>
        <div>
          <CardTitle id="settings-person-permissions">
            {t("settings.permissions.personTitle")}
          </CardTitle>
          <CardDescription>{t("settings.permissions.personDescription")}</CardDescription>
        </div>
        {personId && (
          <PermissionSearch
            query={query}
            onQuery={setQuery}
            allOpen={folding.allOpen}
            onToggleAll={folding.toggleAll}
          />
        )}
      </CardHeader>
      <div className="border-b border-line px-4 py-4 tablet:px-6">
        {staff.isError && <LoadFailure error={staff.error} onRetry={() => void staff.refetch()} />}
        <Combobox
          label={chosen ? `${choose}: ${chosen.name}` : choose}
          placeholder={chosen?.name ?? choose}
          searchPlaceholder={t("settings.staff.form.searchPeople")}
          emptyText={t("settings.staff.form.noPeople")}
          options={people.map((person) => ({
            value: person.id,
            label: person.name,
            hint: t(`roles.${person.role}`),
          }))}
          onSelect={(option) => onChoose(option.value)}
          className={chosen ? "text-ink tablet:max-w-96" : "tablet:max-w-96"}
        />
      </div>
      {personId ? (
        <PersonPermissionsForm
          key={personId}
          personId={personId}
          query={query}
          folding={folding}
          onUnsaved={onUnsaved}
        />
      ) : (
        <EmptyState
          icon={UserRound}
          title={t("settings.permissions.noPersonTitle")}
          body={t("settings.permissions.noPersonBody")}
        />
      )}
    </Card>
  );
}
