import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { EmptyState } from "@/shared/ui/empty-state";
import { staffOptionsQuery } from "../../staff/staff-api";
import { PersonPermissionsForm } from "./person-permissions-form";

interface PersonPermissionsProps {
  personId: string | undefined;
  onChoose: (id: string | undefined) => void;
}

/** Pick someone, then allow or deny single permissions for them alone. */
export function PersonPermissions({ personId, onChoose }: PersonPermissionsProps) {
  const { t } = useTranslation();
  const options = useQuery(staffOptionsQuery);
  const people = (options.data?.people ?? []).filter((person) => person.role !== "director");
  const chosen = people.find((person) => person.id === personId);
  return (
    <Card aria-labelledby="settings-person-permissions">
      <CardHeader>
        <div>
          <CardTitle id="settings-person-permissions">
            {t("settings.permissions.personTitle")}
          </CardTitle>
          <CardDescription>{t("settings.permissions.personDescription")}</CardDescription>
        </div>
      </CardHeader>
      <div className="border-b border-line px-4 py-4 tablet:px-6">
        <Combobox
          label={t("settings.permissions.choosePerson")}
          placeholder={chosen?.name ?? t("settings.permissions.choosePerson")}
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
        <PersonPermissionsForm key={personId} personId={personId} />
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
