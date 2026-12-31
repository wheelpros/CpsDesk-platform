import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

const TONES = {
  plain: "bg-field text-ink",
  warn: "bg-warn-soft text-warn",
  success: "bg-success-soft text-success",
};

interface NoticeProps {
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}

/** A line over the contract about what is happening with it. */
export function Notice({ icon: Icon, tone = "plain", title, children, action }: NoticeProps) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-wrap items-center gap-3 rounded-panel px-4.5 py-3.5 text-sm",
        TONES[tone],
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      <div className="min-w-48 flex-1">
        {title && <p className="font-bold">{title}</p>}
        <div className="wrap-anywhere whitespace-pre-line">{children}</div>
      </div>
      {action}
    </div>
  );
}
