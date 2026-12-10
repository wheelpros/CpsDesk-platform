import type { AuditEvent } from "@cpsdesk/contracts";
import { Sparkles, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { areaIcon } from "./area-icon";

/** "Director", or "Client · Nile Foods", and "removed" for someone no longer here. */
export function ActorRole({ actor }: { actor: AuditEvent["actor"] }) {
  const { t } = useTranslation();
  if (!actor.role) return null;
  const role = actor.role === "client" ? t("tracking.clientRole") : t(`roles.${actor.role}`);
  return (
    <span>
      {role}
      {actor.company && (
        <>
          {" · "}
          <bdi>{actor.company}</bdi>
        </>
      )}
      {actor.removed && ` · ${t("tracking.removed")}`}
    </span>
  );
}

/** The area, how it was made when not in the browser, and whether the record is gone. */
export function EventTags({ event }: { event: AuditEvent }) {
  const { t } = useTranslation();
  const AreaIcon = areaIcon(event.area);
  const deleted = event.target.id !== null && !event.target.exists;
  return (
    <>
      {event.area && (
        <Badge size="sm">
          <AreaIcon aria-hidden />
          {t(`tracking.areas.${event.area}`)}
        </Badge>
      )}
      {event.via === "ai" && (
        <Badge size="sm">
          <Sparkles aria-hidden />
          {t("tracking.viaAi")}
        </Badge>
      )}
      {deleted && (
        <Badge size="sm" variant="warn">
          <Trash2 aria-hidden />
          {t("tracking.deletedSince")}
        </Badge>
      )}
    </>
  );
}

/** The client the change concerns, when the actor isn't one of theirs. */
export function EventClient({ event }: { event: AuditEvent }) {
  if (!event.client || event.actor.company === event.client.name) return null;
  return <bdi>{event.client.name}</bdi>;
}
