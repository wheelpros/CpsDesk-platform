import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useDiscardGuard } from "@/shared/ui/use-close-guard";
import { PersonPermissions } from "./person/person-permissions";
import { RolePermissionsCard } from "./roles/role-permissions-card";

/** Who may do what: a column per role, or one person's own exceptions. */
export function PermissionsSection() {
  const { t } = useTranslation();
  const { person } = useSearch({ from: "/app/settings/$section" });
  const navigate = useNavigate({ from: "/settings/$section" });
  const [tab, setTab] = useState(person ? "person" : "roles");
  const [unsaved, setUnsaved] = useState(false);
  const { guard, question } = useDiscardGuard({ changed: unsaved });
  const choosePerson = (id: string) => {
    if (id !== person) guard(() => void navigate({ search: { person: id }, replace: true }));
  };
  return (
    <Tabs
      value={tab}
      onValueChange={(next) => guard(() => setTab(next))}
      // Arrow keys move along the tabs without opening one, which could ask about unsaved changes.
      activationMode="manual"
      className="grid gap-5"
    >
      <TabsList className="w-full tablet:w-fit">
        <TabsTrigger value="roles" className="flex-1 tablet:flex-none">
          {t("settings.permissions.byRole")}
        </TabsTrigger>
        <TabsTrigger value="person" className="flex-1 tablet:flex-none">
          {t("settings.permissions.byPerson")}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="roles">
        <RolePermissionsCard onUnsaved={setUnsaved} />
      </TabsContent>
      <TabsContent value="person">
        <PersonPermissions personId={person} onChoose={choosePerson} onUnsaved={setUnsaved} />
      </TabsContent>
      {question}
      <LeaveDialog when={() => unsaved} />
    </Tabs>
  );
}
