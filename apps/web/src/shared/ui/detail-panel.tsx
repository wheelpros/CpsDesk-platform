import type { ReactNode } from "react";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";

interface DetailPanelProps {
  id: string;
  title: string;
  className?: string;
  /** Beside the title, such as who can see the card. */
  aside?: ReactNode;
  children: ReactNode;
}

/** A titled card of a record's page, such as a phase, a post or a report. */
export function DetailPanel({ id, title, className, aside, children }: DetailPanelProps) {
  return (
    <Card aria-labelledby={id} className={className}>
      <CardHeader className="py-4">
        <CardTitle id={id}>{title}</CardTitle>
        {aside}
      </CardHeader>
      <div className="px-4 py-4.5 tablet:px-6">{children}</div>
    </Card>
  );
}

/** One label and value of a panel's facts list. */
export function DetailFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
