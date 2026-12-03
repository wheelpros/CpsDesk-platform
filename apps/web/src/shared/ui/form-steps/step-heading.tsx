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
  audience: StepAudience;
  audienceLabel: string;
  description: string;
}

/** A step's title, with a badge naming who sees what it holds. */
export function StepHeading({ title, audience, audienceLabel, description }: StepHeadingProps) {
  const { icon: Icon, className } = AUDIENCES[audience];
  return (
    <div className="grid gap-1">
      <h2 className="flex flex-wrap items-center gap-2.5 text-[17px] font-bold">
        {title}
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold",
            className,
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {audienceLabel}
        </span>
      </h2>
      <p className="text-[13px] text-ink-muted">{description}</p>
    </div>
  );
}
