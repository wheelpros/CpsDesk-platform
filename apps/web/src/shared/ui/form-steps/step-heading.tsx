import { Eye, Lock, Send } from "lucide-react";
import { cn } from "@/shared/lib/cn";

const AUDIENCES = {
  client: { icon: Eye, className: "bg-success-soft text-success" },
  team: { icon: Lock, className: "bg-field text-ink" },
  release: { icon: Send, className: "bg-warn-soft text-warn" },
} as const;

/** Who sees what a step holds: the client, the team only, or when it goes out. */
export type StepAudience = keyof typeof AUDIENCES;

interface StepHeadingProps {
  title: string;
  /** None for a form whose steps all have the same readers. */
  audience?: { kind: StepAudience; label: string };
  description: string;
}

function AudienceTag({ kind, label }: { kind: StepAudience; label: string }) {
  const { icon: Icon, className } = AUDIENCES[kind];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

/** A step's title and one line of help, with a badge where steps differ in who sees them. */
export function StepHeading({ title, audience, description }: StepHeadingProps) {
  return (
    <div className="grid gap-1">
      <h2 className="flex flex-wrap items-center gap-2.5 text-[17px] font-bold">
        {title}
        {audience && <AudienceTag {...audience} />}
      </h2>
      <p className="text-[13px] text-ink-muted">{description}</p>
    </div>
  );
}
