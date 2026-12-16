import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { MyTeam } from "@cpsdesk/contracts";
import { Card } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import { Skeleton } from "@/shared/ui/skeleton";
import { myTeamQuery, TEAM } from "../company-api";
import { InviteList } from "./invite-list";
import { InviteTeammateDialog } from "./invite-teammate-dialog";
import { PeopleList } from "./people-list";

/** People at the company with a login, and the invitations still waiting. */
export function TeamSection() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const team = useQuery(myTeamQuery);
  if (team.isPending) return <Skeleton className="h-44 rounded-panel" />;
  if (team.isError) return <LoadFailure error={team.error} />;

  const update = (next: MyTeam) => queryClient.setQueryData(TEAM, next);
  const { people, invites, seatsUsed, seatLimit } = team.data;
  const isFull = seatsUsed >= seatLimit;
  return (
    <Card>
      <SettingGroup
        title={t("companySettings.team.title")}
        hint={t("companySettings.team.hint")}
        aside={
          <div className="mt-4 grid max-w-72 justify-items-start gap-4">
            <p className="text-[13px] font-bold">
              {t("companySettings.team.seats", { count: seatsUsed, limit: seatLimit })}
            </p>
            {isFull && <p className="text-xs text-ink-muted">{t("companySettings.team.full")}</p>}
            <InviteTeammateDialog disabled={isFull} />
          </div>
        }
      >
        <PeopleList people={people} onChange={update} />
      </SettingGroup>
      {invites.length > 0 && (
        <SettingGroup
          title={t("companySettings.team.pendingTitle")}
          hint={t("companySettings.team.pendingHint")}
        >
          <InviteList invites={invites} onChange={update} />
        </SettingGroup>
      )}
    </Card>
  );
}
