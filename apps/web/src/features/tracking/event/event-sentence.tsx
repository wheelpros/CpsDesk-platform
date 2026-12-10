import type { AuditEvent } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { Trans, useTranslation } from "react-i18next";
import { targetLink } from "./target-link";

/** Who made the change, as the sentence names them. */
export function useActorName(event: AuditEvent): string {
  const { t } = useTranslation();
  if (event.actor.name) return event.actor.name;
  return event.via === "system" ? t("tracking.theSystem") : t("tracking.someone");
}

const name = <bdi className="font-bold text-ink" />;

/**
 * What happened, in the reader's language whatever language it was made in.
 * The record links to its page while it exists; `plain` keeps it as text, for
 * rows that open as a whole.
 */
export function EventSentence({ event, plain = false }: { event: AuditEvent; plain?: boolean }) {
  const { t } = useTranslation();
  const who = useActorName(event);
  const what = event.target.label ?? t("tracking.unnamed");
  const link = plain ? null : targetLink(event.target);
  const record = link ? (
    <Link
      {...link}
      className="font-bold text-ink underline decoration-line underline-offset-3 hover:decoration-brand"
    >
      <bdi />
    </Link>
  ) : (
    name
  );
  return (
    <Trans
      i18nKey={`tracking.sentence.${event.action}`}
      defaults="<who>{{who}}</who> made a change"
      values={{ who, what }}
      components={{ who: name, what: record }}
    />
  );
}
