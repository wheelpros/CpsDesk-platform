import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isolate } from "@/shared/lib/bidi";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MyTeam } from "@cpsdesk/contracts";
import { useFormatDate } from "@/shared/lib/time/dates";
import { errorMessage } from "@/shared/lib/error-message";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { InviteTeammateDialog } from "./invite-teammate-dialog";
import { myTeamQuery, profileApi, TEAM } from "../profile-api";

type Person = MyTeam["people"][number];

/** People at the company with a login. The owner invites, resends, revokes and removes. */
export function TeamCard() {
  const { t } = useTranslation();
  const team = useQuery(myTeamQuery);
  return (
    <Card aria-labelledby="profile-team">
      <CardHeader>
        <div>
          <CardTitle id="profile-team">{t("profile.team.title")}</CardTitle>
          <CardDescription>{t("profile.team.hint")}</CardDescription>
        </div>
      </CardHeader>
      <div className="px-4 py-5 tablet:px-6">
        {team.isPending && <Skeleton className="h-16" />}
        {team.isError && (
          <p role="alert" className="text-danger">
            {t("errors.loadFailed")}
          </p>
        )}
        {team.data && <Team team={team.data} />}
      </div>
    </Card>
  );
}

function Team({ team }: { team: MyTeam }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState<Person | null>(null);
  const update = (next: MyTeam) => queryClient.setQueryData(TEAM, next);
  const remove = useMutation({
    mutationFn: (person: Person) => profileApi.removeTeammate(person.id),
    onSuccess: (next, person) => {
      update(next);
      toast.warning(t("clientProfile.people.removed", { name: isolate(person.name) }));
      setLeaving(null);
    },
  });
  const full = team.seatsUsed >= team.seatLimit;

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px] font-bold">
          {t("profile.team.seats", { count: team.seatsUsed, limit: team.seatLimit })}
        </span>
        {team.canManage && <InviteTeammateDialog disabled={full} />}
      </div>
      {team.canManage && full && (
        <p className="mb-2 text-xs text-ink-muted">{t("profile.team.full")}</p>
      )}
      <ul>
        {team.people.map((person) => (
          <li
            key={person.id}
            className="flex items-center gap-3 border-t border-line py-3 first:border-t-0"
          >
            <Avatar>
              {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
              <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                <bdi>{person.name}</bdi>
                {person.isOwner && <Badge size="sm">{t("clientProfile.people.owner")}</Badge>}
                {person.isYou && (
                  <span className="text-xs font-normal text-ink-muted">
                    ({t("profile.team.you")})
                  </span>
                )}
              </p>
              <p className="text-start text-xs break-all text-ink-muted">
                <span dir="ltr">{person.email}</span>
              </p>
            </div>
            {team.canManage && !person.isOwner && (
              <Button
                variant="soft"
                size="sm"
                onClick={() => setLeaving(person)}
                aria-label={t("clientProfile.people.removeNamed", { name: person.name })}
              >
                {t("clientProfile.people.remove")}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {team.canManage && team.invites.length > 0 && <Invites team={team} onChange={update} />}
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (open) return;
          setLeaving(null);
          remove.reset();
        }}
        title={t("clientProfile.people.removeTitle")}
        description={t("clientProfile.people.removeBody", { name: isolate(leaving?.name ?? "") })}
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
    </>
  );
}

function Invites({ team, onChange }: { team: MyTeam; onChange: (team: MyTeam) => void }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const resend = useMutation({
    mutationFn: profileApi.resend,
    onSuccess: (next) => {
      onChange(next);
      toast.success(t("profile.team.resent"));
    },
  });
  const revoke = useMutation({
    mutationFn: profileApi.revoke,
    onSuccess: (next) => {
      onChange(next);
      toast.warning(t("profile.team.revoked"));
    },
  });
  const failure = resend.error ?? revoke.error;

  return (
    <section aria-labelledby="pending-invites" className="mt-4">
      <h3 id="pending-invites" className="text-sm font-bold">
        {t("profile.team.pendingTitle")}
      </h3>
      <p className="mb-1 text-xs text-ink-muted">{t("profile.team.pendingHint")}</p>
      <ul>
        {team.invites.map((invite) => (
          <li
            key={invite.id}
            className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-t-0"
          >
            <div className="min-w-0 flex-1">
              <p className="text-start font-bold break-all">
                <span dir="ltr">{invite.email}</span>
              </p>
              <p className="text-xs text-ink-muted">
                {invite.expired
                  ? t("clientProfile.people.expired")
                  : t("profile.team.sentOn", { date: formatDate(invite.sentAt) })}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="soft"
                size="sm"
                disabled={resend.isPending}
                onClick={() => resend.mutate(invite.id)}
                aria-label={t("profile.team.resendTo", { email: invite.email })}
              >
                {t("profile.team.resend")}
              </Button>
              <Button
                variant="soft"
                size="sm"
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(invite.id)}
                aria-label={t("profile.team.revokeFor", { email: invite.email })}
              >
                {t("profile.team.revoke")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {failure && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(failure, t, { 409: "profile.team.full" })}
        </p>
      )}
    </section>
  );
}
