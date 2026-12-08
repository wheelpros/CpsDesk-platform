import type { ClientChatPreview } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { clientChatQuery } from "../messages-queries";
import { RecentMessage } from "./recent-message";
import { useOpenClientChat } from "./use-open-client-chat";

const notTheirs = (error: unknown) => error instanceof ApiRequestError && error.status === 404;

/**
 * The viewer's own chat with this client: its latest messages and a way in.
 * Only the Director and the client's account manager have one; for anyone
 * else the panel isn't there.
 */
export function ClientChatPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const preview = useQuery(clientChatQuery(clientId));
  if (preview.isPending || notTheirs(preview.error)) return null;

  return (
    <Card aria-labelledby="client-chat-title" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-chat-title">{t("messages.profile.title")}</CardTitle>
          <CardDescription>{t("messages.profile.hint")}</CardDescription>
        </div>
        {preview.data && <OpenChatButton clientId={clientId} preview={preview.data} />}
      </CardHeader>
      <div className="px-4 py-4 tablet:px-6">
        {preview.isError ? (
          <LoadFailure error={preview.error} />
        ) : preview.data.recent.length ? (
          <ul className="divide-y divide-line">
            {preview.data.recent.map((message) => (
              <RecentMessage key={message.id} message={message} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">{t("messages.profile.none")}</p>
        )}
      </div>
    </Card>
  );
}

function OpenChatButton({ clientId, preview }: { clientId: string; preview: ClientChatPreview }) {
  const { t } = useTranslation();
  const { open, pending } = useOpenClientChat(clientId, preview.chat?.id ?? null);
  return (
    <Button variant="secondary" size="sm" onClick={open} disabled={pending}>
      <MessageSquare aria-hidden />
      {t(preview.chat ? "messages.profile.open" : "messages.profile.start")}
    </Button>
  );
}
