import type { ChatPage } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { lastSeen } from "../format/chat-time";

interface PresenceTextProps {
  presence: ChatPage["presence"];
  typing: string | null;
}

/** Under the name: typing…, online, or when they were last seen. */
export function PresenceText({ presence, typing }: PresenceTextProps) {
  const { t, i18n } = useTranslation();
  if (typing) return <span className="text-success">{t("messages.presence.typing")}</span>;
  if (!presence) return null;
  if (presence.online) return <span className="text-success">{t("messages.presence.online")}</span>;
  if (!presence.lastSeenAt) return null;
  return <span>{lastSeen(presence.lastSeenAt, i18n.language, t)}</span>;
}
