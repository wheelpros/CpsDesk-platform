import { EllipsisVertical, UserMinus, UserRoundCheck } from "lucide-react";
import { useState } from "react";
import { isolate } from "@/shared/lib/bidi";
import { useTranslation } from "react-i18next";
import type { ClientPerson, ClientProfile } from "@cpsdesk/contracts";
import { useCan } from "@/features/auth/use-session";
import { useFormatDate } from "@/shared/lib/time/dates";
import { errorMessage } from "@/shared/lib/error-message";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../../clients-api";
import { useClientMutation } from "../use-client-mutation";
import { StakeholderProfile } from "./stakeholder-profile";

type Asking = { kind: "owner" | "remove"; person: ClientPerson } | null;

/** The client's own teammates and invitations, with the owner first. */
export function PeoplePanel({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const can = useCan();
  const [asking, setAsking] = useState<Asking>(null);
  const close = () => setAsking(null);

  const makeOwner = useClientMutation(
    (person: ClientPerson) => clientsApi.changeOwner(client.id, person.id),
    (_, person) => {
      toast.success(t("clientProfile.people.ownerChanged", { name: isolate(person.name) }));
      close();
    },
  );
  const remove = useClientMutation(
    (person: ClientPerson) => clientsApi.removePerson(client.id, person.id),
    (_, person) => {
      toast.warning(t("clientProfile.people.removed", { name: isolate(person.name) }));
      close();
    },
  );
  const action = asking?.kind === "owner" ? makeOwner : remove;

  return (
    <Card aria-labelledby="client-people" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-people">{t("clientProfile.people.title")}</CardTitle>
          <CardDescription>{t("clientProfile.people.subtitle")}</CardDescription>
        </div>
      </CardHeader>
      <ul>
        {client.people.map((person) => (
          <PersonRow
            key={person.id}
            person={person}
            onMakeOwner={
              can("clients.manage_accounts") && !person.isOwner && person.status === "active"
                ? () => setAsking({ kind: "owner", person })
                : undefined
            }
            onRemove={
              can("clients.edit") && !person.isOwner
                ? () => setAsking({ kind: "remove", person })
                : undefined
            }
          />
        ))}
      </ul>
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (open) return;
          close();
          makeOwner.reset();
          remove.reset();
        }}
        title={t(
          asking?.kind === "owner"
            ? "clientProfile.people.ownerTitle"
            : "clientProfile.people.removeTitle",
        )}
        description={t(
          asking?.kind === "owner"
            ? "clientProfile.people.ownerBody"
            : "clientProfile.people.removeBody",
          { name: isolate(asking?.person.name ?? "") },
        )}
        word={asking?.kind === "owner" ? "OWNER" : undefined}
        wordLabel={t("shared.typeToConfirm", { word: "OWNER" })}
        variant={asking?.kind === "owner" ? "primary" : "danger"}
        confirmLabel={t(
          asking?.kind === "owner"
            ? "clientProfile.people.makeOwner"
            : "clientProfile.people.remove",
        )}
        cancelLabel={t("shared.cancel")}
        pending={action.isPending}
        onConfirm={() => asking && action.mutate(asking.person)}
      >
        {action.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(action.error, t, { 409: "clientProfile.people.cantChange" })}
          </p>
        )}
      </ConfirmDialog>
    </Card>
  );
}

interface PersonRowProps {
  person: ClientPerson;
  onMakeOwner?: () => void;
  onRemove?: () => void;
}

function PersonRow({ person, onMakeOwner, onRemove }: PersonRowProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const joined = person.status === "active";
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-t border-line px-4 py-3 first:border-t-0 tablet:grid-cols-[auto_minmax(0,1fr)_auto_auto] tablet:px-6">
      <Avatar>
        {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
        <AvatarFallback>{initialOf(joined ? person.name : person.email)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-bold">
          {joined ? (
            <bdi className="wrap-anywhere">{person.name}</bdi>
          ) : (
            <span className="text-ink-muted">{t("clientProfile.people.invited")}</span>
          )}
          {person.isOwner && <Badge size="sm">{t("clientProfile.people.owner")}</Badge>}
        </p>
        <p className="text-start text-xs break-all text-ink-muted">
          {person.jobTitle && (
            <>
              <bdi className="text-ink">{person.jobTitle}</bdi>
              {" · "}
            </>
          )}
          <span dir="ltr">{person.email}</span>
        </p>
      </div>
      <span className="col-start-2 text-xs text-ink-muted tabular-nums tablet:col-start-auto">
        {joined && t("clientProfile.people.joined", { date: formatDate(person.joinedAt) })}
        {person.status === "invited" && t("clients.status.pending")}
        {person.status === "expired" && t("clientProfile.people.expired")}
      </span>
      <div className="col-start-2 flex flex-wrap items-center gap-2 tablet:col-start-auto">
        <StakeholderProfile person={person} />
        {(onMakeOwner || onRemove) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("clientProfile.people.actionsFor", {
                  name: isolate(joined ? person.name : person.email),
                })}
              >
                <EllipsisVertical aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onMakeOwner && (
                <DropdownMenuItem onSelect={onMakeOwner}>
                  <UserRoundCheck aria-hidden />
                  {t("clientProfile.people.makeOwner")}
                </DropdownMenuItem>
              )}
              {onRemove && (
                <DropdownMenuItem variant="danger" onSelect={onRemove}>
                  <UserMinus aria-hidden />
                  {t("clientProfile.people.remove")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}
