import { Eye, Lock, Send } from "lucide-react";
import { cn } from "@/shared/lib/cn";

const AUDIENCES = {
  client: { icon: Eye, className: "bg-success-soft text-success" },
  team: { icon: Lock, className: "bg-field text-ink" },
  release: { icon: Send, className: "bg-warn-soft text-warn" },
} as const;

/** Who sees what a step or card holds: the client, the team only, or when it goes out. */
export type StepAudience = keyof typeof AUDIENCES;

export function AudienceTag({ kind, label }: { kind: StepAudience; label: string }) {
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
