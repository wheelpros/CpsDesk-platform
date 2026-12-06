import type { MessageStatus } from "@cpsdesk/contracts";
import { Check, CheckCheck, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

/** Still on its way from this browser, before the server has it. */
export type TickStatus = MessageStatus | "pending";

/** Ticks on your own message: a clock, then one grey, two grey, two blue. */
export function MessageTicks({ status }: { status: TickStatus }) {
  const { t } = useTranslation();
  const Icon = status === "pending" ? Clock : status === "sent" ? Check : CheckCheck;
  return (
    <Icon
      className={cn("size-4 shrink-0", status === "read" ? "text-tick-read" : "text-ink-faint")}
      role="img"
      aria-label={t(`messages.status.${status}`)}
    />
  );
}
