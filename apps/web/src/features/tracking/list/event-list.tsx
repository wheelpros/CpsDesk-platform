import type { AuditEvent } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { dayHeading, dayKeyOf } from "./event-day";

interface EventListProps {
  events: readonly AuditEvent[];
  row: (event: AuditEvent) => ReactNode;
}

function groupByDay(events: readonly AuditEvent[]) {
  const days = new Map<string, AuditEvent[]>();
  for (const event of events) {
    const key = dayKeyOf(event.createdAt);
    days.set(key, [...(days.get(key) ?? []), event]);
  }
  return [...days.entries()];
}

/** Changes under a heading for each day, newest first. */
export function EventList({ events, row }: EventListProps) {
  const { t, i18n } = useTranslation();
  return groupByDay(events).map(([key, group]) => {
    const heading = dayHeading(group[0]!.createdAt, i18n.language);
    return (
      <section key={key} aria-labelledby={`changes-${key}`}>
        <h2
          id={`changes-${key}`}
          className="border-t border-line bg-canvas/50 px-4 py-2 text-xs font-bold text-ink-muted first:border-t-0 tablet:px-6"
        >
          {heading.relative ? t(`tracking.days.${heading.relative}`) : heading.date}
        </h2>
        <ul>{group.map(row)}</ul>
      </section>
    );
  });
}
