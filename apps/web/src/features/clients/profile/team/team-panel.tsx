import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ClientStaffMember } from "@cpsdesk/contracts";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../../clients-api";
import { clientStaffQuery } from "../../clients-queries";
import { ReplaceMemberDialog } from "./replace-member-dialog";
import { TeamColumn, type StaffCandidate, type TeamColumnData } from "./team-column";
import { useClientMutation } from "../use-client-mutation";

interface Addition {
  candidate: StaffCandidate;
  replaces: ClientStaffMember | null;
}

/**
 * The staff who work on the client, in three columns. Being on the team is
 * what shows the client to someone; which columns the viewer may change
 * follows their role, and the API says which. The account manager's column
 * holds one person, so choosing someone there asks before replacing them.
 */
export function TeamPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const team = useQuery(clientStaffQuery(clientId));
  const [leaving, setLeaving] = useState<ClientStaffMember | null>(null);
  const [pending, setPending] = useState<Addition | null>(null);
  const add = useClientMutation(
    ({ candidate }: Addition) => clientsApi.addStaff(clientId, candidate.id),
    (_, { candidate, replaces }) => {
      const key = replaces ? "replaced" : "added";
      toast.success(t(`clientProfile.team.${key}`, { name: isolate(candidate.name) }));
      setPending(null);
    },
  );
  const remove = useClientMutation(
    (member: ClientStaffMember) => clientsApi.removeStaff(clientId, member.id),
    (_, member) => {
      toast.warning(t("clientProfile.team.removed", { name: isolate(member.name) }));
      setLeaving(null);
    },
  );
  const choose = (column: TeamColumnData, candidate: StaffCandidate) => {
    const replaces = column.single ? (column.members[0] ?? null) : null;
    if (replaces) setPending({ candidate, replaces });
    else add.mutate({ candidate, replaces });
  };
  const closeReplace = () => {
    setPending(null);
    add.reset();
  };

  return (
    <Card aria-labelledby="client-team" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-team">{t("clientProfile.team.title")}</CardTitle>
          <CardDescription>{t("clientProfile.team.subtitle")}</CardDescription>
        </div>
      </CardHeader>
      {team.isPending && <Skeleton className="m-6 h-20" />}
      {team.isError && (
        <p role="alert" className="px-6 py-5 text-danger">
          {t("errors.loadFailed")}
        </p>
      )}
      {team.data && (
        <div className="grid tablet:grid-cols-3">
          {team.data.columns.map((column) => (
            <TeamColumn
              key={column.role}
              column={column}
              onAdd={(candidate) => choose(column, candidate)}
              onRemove={setLeaving}
            />
          ))}
        </div>
      )}
      {add.isError && !pending && (
        <p role="alert" className="border-t border-line px-6 py-3 text-[13px] text-danger">
          {errorMessage(add.error, t)}
        </p>
      )}
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (open) return;
          setLeaving(null);
          remove.reset();
        }}
        title={t("clientProfile.team.removeTitle")}
        description={t("clientProfile.team.removeBody", { name: isolate(leaving?.name ?? "") })}
        confirmLabel={t("clientProfile.people.remove")}
        cancelLabel={t("shared.cancel")}
        pending={remove.isPending}
        onConfirm={() => leaving && remove.mutate(leaving)}
      >
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(remove.error, t)}
          </p>
        )}
      </ConfirmDialog>
      <ReplaceMemberDialog
        change={
          pending?.replaces
            ? { newcomer: pending.candidate.name, current: pending.replaces.name }
            : null
        }
        pending={add.isPending}
        error={add.error}
        onConfirm={() => pending && add.mutate(pending)}
        onClose={closeReplace}
      />
    </Card>
  );
}
