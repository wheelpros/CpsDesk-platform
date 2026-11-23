import { Eye, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";

/** Who will see what follows: the client, or only the agency's team. */
export function AudienceHeading({ audience }: { audience: "client" | "team" }) {
  const { t } = useTranslation();
  const Icon = audience === "client" ? Eye : Lock;
  return (
    <h2 className="flex items-center gap-2.5 text-xs font-extrabold tracking-[0.5px] text-ink-muted uppercase after:h-px after:flex-1 after:bg-line">
      <span
        className={
          audience === "client"
            ? "inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-success"
            : "inline-flex items-center gap-1.5 rounded-full bg-field px-2.5 py-1 text-ink-muted"
        }
      >
        <Icon className="size-3.5" aria-hidden />
        {t(audience === "client" ? "projects.phaseForm.clientSees" : "projects.phaseForm.teamOnly")}
      </span>
    </h2>
  );
}

interface FormCardProps {
  id?: string;
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
}

/** One card of the phase form, with an optional titled header. */
export function FormCard({ id, title, aside, children }: FormCardProps) {
  return (
    <Card aria-labelledby={title ? id : undefined}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 tablet:px-6">
          <h3 id={id} className="text-[16px] font-bold">
            {title}
          </h3>
          {aside}
        </div>
      )}
      <div className="grid gap-4.5 px-4 py-5 tablet:px-6">{children}</div>
    </Card>
  );
}
