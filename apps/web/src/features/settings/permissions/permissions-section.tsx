import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { PersonPermissions } from "./person/person-permissions";
import { RolePermissionsCard } from "./roles/role-permissions-card";

/** Who may do what: a column per role, or one person's own exceptions. */
export function PermissionsSection() {
  const { t } = useTranslation();
  const { person } = useSearch({ from: "/app/settings/$section" });
  const navigate = useNavigate({ from: "/settings/$section" });
  const choosePerson = (id: string | undefined) =>
    void navigate({ search: { person: id }, replace: true });
  return (
    <Tabs defaultValue={person ? "person" : "roles"} className="grid gap-5">
      <TabsList className="w-full tablet:w-fit">
        <TabsTrigger value="roles" className="flex-1 tablet:flex-none">
          {t("settings.permissions.byRole")}
        </TabsTrigger>
        <TabsTrigger value="person" className="flex-1 tablet:flex-none">
          {t("settings.permissions.byPerson")}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="roles">
        <RolePermissionsCard />
      </TabsContent>
      <TabsContent value="person">
        <PersonPermissions personId={person} onChoose={choosePerson} />
      </TabsContent>
    </Tabs>
  );
}
