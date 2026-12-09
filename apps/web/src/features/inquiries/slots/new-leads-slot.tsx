import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import { leadPageQuery } from "../inquiries-queries";

/** On the staff dashboard: how many new leads this person can work, once there are any. */
export function NewLeadsSlot() {
  const { t } = useTranslation();
  const reads = useCan()("inquiries.read");
  const fresh = useQuery({
    ...leadPageQuery({ page: 1, status: "new", workable: true }),
    enabled: reads,
  });
  const waiting = fresh.data?.total ?? 0;
  if (!reads || waiting === 0) return null;
  return (
    <section
      aria-labelledby="new-leads-title"
      className="mb-5.5 flex flex-wrap items-center gap-3 rounded-card border border-brand/30 bg-brand-soft/50 px-4 py-3.5 tablet:px-6"
    >
      <Inbox className="size-5 text-brand" aria-hidden />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <h2 id="new-leads-title" className="font-bold">
          {t("inquiries.slot.title")}
        </h2>
        <p className="text-[13px] text-ink-muted">{t("inquiries.slot.text", { count: waiting })}</p>
      </div>
      <Button asChild variant="secondary" size="sm" className="w-full tablet:w-auto">
        <Link to="/inquiries" search={{ tab: "leads", status: "new" }}>
          {t("inquiries.slot.open")}
        </Link>
      </Button>
    </section>
  );
}
