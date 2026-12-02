import { Eye, Lock, Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import type { PostStep } from "../model/post-steps";

const AUDIENCE = {
  post: { icon: Eye, className: "bg-success-soft text-success" },
  team: { icon: Lock, className: "bg-field text-ink" },
  publish: { icon: Send, className: "bg-warn-soft text-warn" },
} as const;

/** The step's title, with who sees what it holds: the client, the team only, or when it goes out. */
export function StepHeading({ step }: { step: PostStep }) {
  const { t } = useTranslation();
  const { icon: Icon, className } = AUDIENCE[step];
  return (
    <div className="grid gap-1">
      <h2 className="flex flex-wrap items-center gap-2.5 text-[17px] font-bold">
        {t(`content.steps.${step}.title`)}
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold",
            className,
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {t(`content.steps.${step}.audience`)}
        </span>
      </h2>
      <p className="text-[13px] text-ink-muted">{t(`content.steps.${step}.hint`)}</p>
    </div>
  );
}
