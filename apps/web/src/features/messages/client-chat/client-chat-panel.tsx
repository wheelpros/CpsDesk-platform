import type { ClientPerson, ClientChatPreview } from "@cpsdesk/contracts";
import { useQueries } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { clientChatQuery } from "../messages-queries";
import { RecentMessage } from "./recent-message";
import { useOpenClientChat } from "./use-open-client-chat";

/** A preview never marks a chat read. Only show the staff participant's conversations. */
export function ClientChatPanel({
  clientId,
  people,
}: {
  clientId: string;
  people: ClientPerson[];
}) {
  const { t } = useTranslation();
  const active = people.filter((person) => person.status === "active");
  const previews = useQueries({
    queries: active.map((person) => clientChatQuery(clientId, person.id)),
  });
  const rows = active.flatMap((person, i) => {
    const result = previews[i]!;
    if (
      result.isPending ||
      (result.error instanceof ApiRequestError && result.error.status === 404)
    )
      return [];
    return [
      result.isError ? (
        <LoadFailure key={person.id} error={result.error} />
      ) : (
        <MemberChat key={person.id} clientId={clientId} person={person} preview={result.data} />
      ),
    ];
  });
  if (!rows.length) return null;
  return (
    <Card aria-labelledby="client-chat-title" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-chat-title">{t("messages.profile.title")}</CardTitle>
          <CardDescription>{t("messages.profile.hint")}</CardDescription>
        </div>
      </CardHeader>
      <div className="divide-y divide-line px-4 tablet:px-6">{rows}</div>
    </Card>
  );
}

function MemberChat({
  clientId,
  person,
  preview,
}: {
  clientId: string;
  person: ClientPerson;
  preview: ClientChatPreview;
}) {
  const { t } = useTranslation();
  const { open, pending } = useOpenClientChat(clientId, person.id, preview.chat?.id ?? null);
  return (
    <section aria-labelledby={person.id + "-chat"} className="grid gap-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={person.id + "-chat"} className="min-w-0 break-words font-bold">
          <bdi>{person.name}</bdi>{" "}
          <span className="text-xs font-normal text-ink-muted">
            {t(person.isOwner ? "messages.roles.owner" : "messages.roles.teammate")}
          </span>
        </h3>
        <Button variant="secondary" size="sm" onClick={open} disabled={pending}>
          <MessageSquare aria-hidden />
          {t(preview.chat ? "messages.profile.open" : "messages.profile.message")}
        </Button>
      </div>
      {preview.recent.length ? (
        <ul className="divide-y divide-line">
          {preview.recent.map((message) => (
            <RecentMessage key={message.id} message={message} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">{t("messages.profile.none")}</p>
      )}
    </section>
  );
}
