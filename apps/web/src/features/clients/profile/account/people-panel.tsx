import { useTranslation } from "react-i18next";
import type { ClientPerson, ClientProfile } from "@cpsdesk/contracts";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { UndeliveredBadge } from "@/shared/ui/undelivered-badge";
import { StakeholderProfile } from "./stakeholder-profile";

/** The client's own teammates and invitations, with the owner first. */
export function PeoplePanel({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();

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
          <PersonRow key={person.id} person={person} />
        ))}
      </ul>
    </Card>
  );
}

function PersonRow({ person }: { person: ClientPerson }) {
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
          {person.emailFailed && <UndeliveredBadge />}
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
      <div className="col-start-2 tablet:col-start-auto">
        <StakeholderProfile person={person} />
      </div>
    </li>
  );
}
