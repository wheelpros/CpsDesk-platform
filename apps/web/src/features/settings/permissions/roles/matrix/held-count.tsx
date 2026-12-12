import type { AssignableStaffRole } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

interface HeldCountProps {
  role: AssignableStaffRole;
  held: number;
  total: number;
}

/** "3/5" at a glance; read out as the role, then how many of the area's permissions it holds. */
export function HeldCount({ role, held, total }: HeldCountProps) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        "inline-flex rounded-full border border-line bg-surface px-2 text-xs font-medium",
        held === total ? "text-success" : "text-ink-muted",
      )}
    >
      <span aria-hidden dir="ltr">
        {held}/{total}
      </span>
      <span className="sr-only">
        {t("settings.permissions.held", { role: t(`roles.${role}`), held, total })}
      </span>
    </span>
  );
}
