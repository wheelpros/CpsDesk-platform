import type { StaffPhase } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { mayOpenForm } from "@/features/work-form/own-part/may-open-form";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { EditPhaseLink, PhaseMenu, PhaseStepper, PhoneActionBar } from "./phase-nav";
import { FactsStrip } from "./facts-strip";
import type { PhasePageTab } from "./phase-page-tabs";
import { PhaseApproval } from "./phase-approval";
import { PhaseTab } from "./phase-tab";
import { TeamTab } from "./team-tab";

interface StaffPhaseViewProps {
  phase: StaffPhase;
  tab: PhasePageTab;
  onTab: (tab: PhasePageTab) => void;
}

/**
 * A phase for staff, laid out like a content post's page: the facts across the
 * top, then what the client sees, the team's part and the client's approval
 * in tabs. On a phone, moving between phases and editing sit in a bar at the
 * bottom.
 */
export function StaffPhaseView({ phase, tab, onTab }: StaffPhaseViewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [deleting, setDeleting] = useState(false);
  const menu = <PhaseMenu phase={phase} onDelete={() => setDeleting(true)} withEdit={isPhone} />;

  return (
    <section className={cn("grid gap-4 wide:gap-5.5", isPhone && "pb-24")}>
      <PageHeader
        title={phase.title}
        description={<bdi>{phase.client.name}</bdi>}
        back={{
          to: "/projects/$id",
          params: { id: phase.projectId },
          label: t("projects.backToProject"),
        }}
        className={cn("mb-0", isPhone && "flex-nowrap")}
        actions={
          isPhone ? (
            menu
          ) : (
            <>
              <PhaseStepper phase={phase} />
              {mayOpenForm(phase.can) && <EditPhaseLink phase={phase} />}
              {menu}
            </>
          )
        }
      />
      <FactsStrip phase={phase} />
      <Tabs
        value={tab}
        onValueChange={(next) => onTab(next as PhasePageTab)}
        className="grid gap-4"
      >
        <TabsList
          aria-label={t("projects.phasePage.tabs.label")}
          className="max-w-full justify-self-start overflow-x-auto"
        >
          <TabsTrigger value="phase">{t("projects.phasePage.tabs.phase")}</TabsTrigger>
          <TabsTrigger value="team">{t("projects.phasePage.tabs.team")}</TabsTrigger>
          <TabsTrigger value="approval">{t("approvals.tab")}</TabsTrigger>
        </TabsList>
        <TabsContent value="phase">
          <PhaseTab phase={phase} />
        </TabsContent>
        <TabsContent value="team">
          <TeamTab phase={phase} />
        </TabsContent>
        <TabsContent value="approval">
          <Card className="px-4 py-5 tablet:px-6">
            <PhaseApproval phase={phase} />
          </Card>
        </TabsContent>
      </Tabs>
      {isPhone && <PhoneActionBar phase={phase} />}
      <DeletePhaseDialog
        projectId={phase.projectId}
        phase={phase}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => void navigate({ to: "/projects/$id", params: { id: phase.projectId } })}
      />
    </section>
  );
}
