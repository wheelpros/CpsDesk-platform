import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Card } from "@/shared/ui/card";
import { leadPageQuery } from "../inquiries-queries";

/** On a client's profile: the inquiry they first came through, when they did. */
export function ClientLeadSource({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const reads = useCan()("inquiries.read");
  const leads = useQuery({ ...leadPageQuery({ page: 1, client: clientId }), enabled: reads });
  const lead = leads.data?.items.at(-1);
  if (!reads || !lead) return null;
  return (
    <Card className="mb-5.5 flex flex-wrap items-center gap-3 px-4 py-3.5 tablet:px-6">
      <Inbox className="size-5 text-ink-muted" aria-hidden />
      <p className="min-w-0 flex-1 text-sm">
        {t("inquiries.source.cameFrom")}{" "}
        <Link
          to="/inquiries/$id"
          params={{ id: lead.inquiry.id }}
          search={{ lead: lead.id }}
          className="font-bold text-brand underline-offset-2 hover:underline"
        >
          <bdi>{lead.inquiry.title}</bdi>
        </Link>{" "}
        <span className="text-ink-muted">
          {t("inquiries.source.on", { date: formatDate(lead.submittedAt) })}
        </span>
      </p>
    </Card>
  );
}
