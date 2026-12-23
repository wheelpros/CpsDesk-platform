import { useQuery } from "@tanstack/react-query";
import { useSearch, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsList, TabsContent, TabsTrigger } from "@/shared/ui/tabs";
import { TeamFormsPage } from "../team-forms/team-forms-page";
import { useSignedInUser } from "@/features/auth/use-session";
import { ClientFormsPage } from "./client/client-forms-page";
import { StaffFormsPage } from "./staff/staff-forms-page";

/** One address for both: staff build and review forms, clients answer them. */
export function FormsPage() {
  const user = useSignedInUser();
  const { t } = useTranslation();
  const { team, open } = useSearch({ from: "/app/forms" });
  const navigate = useNavigate();
  if (user.kind === "client") return <ClientFormsPage />;
  if (!user.permissions.includes("pages.forms"))
    return <TeamFormsPage open={team ? open : undefined} />;
  return (
    <Tabs
      value={team ? "team" : "clients"}
      onValueChange={(value) =>
        void navigate({ to: "/forms", search: value === "team" ? { team: true } : {} })
      }
    >
      <TabsList aria-label={t("forms.title")} className="mb-5">
        <TabsTrigger value="clients">{t("teamForms.clients")}</TabsTrigger>
        <TeamTab />
      </TabsList>
      <TabsContent value="clients">
        <StaffFormsPage />
      </TabsContent>
      <TabsContent value="team">
        <TeamFormsPage open={open} />
      </TabsContent>
    </Tabs>
  );
}

/** With how many wait for the viewer's own answer, the number the menu shows. */
function TeamTab() {
  const { t } = useTranslation();
  const waiting = useQuery(shellCountsQuery).data?.teamForms ?? 0;
  return (
    <TabsTrigger value="team">
      {t("teamForms.title")}
      {waiting > 0 && (
        <Badge variant="warn" size="sm" className="tabular-nums">
          <span className="sr-only">{t("teamForms.waitingCount", { count: waiting })}</span>
          <span aria-hidden>{waiting}</span>
        </Badge>
      )}
    </TabsTrigger>
  );
}
