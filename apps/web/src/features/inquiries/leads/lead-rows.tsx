import type { LeadSummary } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { LeadStatusBadge } from "../common/inquiry-labels";

interface LeadRowsProps {
  leads: readonly LeadSummary[];
  /** Across inquiries, each lead names the one it came from. */
  showInquiry: boolean;
  onOpen: (id: string) => void;
}

/** Leads newest first: a table on wide screens, one card per lead on a phone. */
export function LeadRows(props: LeadRowsProps) {
  const isPhone = useIsPhone();
  return isPhone ? <LeadCards {...props} /> : <LeadTable {...props} />;
}

function LeadTable({ leads, showInquiry, onOpen }: LeadRowsProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("inquiries.columns.lead")}</TableHead>
          {showInquiry && <TableHead>{t("inquiries.columns.from")}</TableHead>}
          <TableHead>{t("inquiries.columns.status")}</TableHead>
          <TableHead>{t("inquiries.columns.submitted")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("inquiries.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {leads.map((lead) => (
          <TableRow key={lead.id}>
            <TableCell>
              <LeadName lead={lead} />
            </TableCell>
            {showInquiry && (
              <TableCell>
                <bdi>{lead.inquiry.title}</bdi>
              </TableCell>
            )}
            <TableCell>
              <LeadStatusBadge status={lead.status} />
            </TableCell>
            <TableCell className="text-ink-muted tabular-nums">
              <span className="flex flex-wrap items-center gap-1.5">
                {formatDate(lead.submittedAt)}
                {lead.source === "ai" && <AiBadge />}
              </span>
            </TableCell>
            <TableCell>
              <span className="flex justify-end">
                <OpenButton lead={lead} onOpen={onOpen} />
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function LeadCards({ leads, showInquiry, onOpen }: LeadRowsProps) {
  const formatDate = useFormatDate();
  return (
    <ul className="grid gap-2.5 px-4 pt-3 pb-4">
      {leads.map((lead) => (
        <li key={lead.id} className="grid gap-2 rounded-xl border border-line p-3.5">
          <span className="flex items-start justify-between gap-2">
            <LeadName lead={lead} />
            <LeadStatusBadge status={lead.status} size="sm" />
          </span>
          {showInquiry && (
            <span className="text-start text-xs text-ink-muted">
              <bdi>{lead.inquiry.title}</bdi>
            </span>
          )}
          <span className="flex items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
            {formatDate(lead.submittedAt)}
            <OpenButton lead={lead} onOpen={onOpen} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function LeadName({ lead }: { lead: LeadSummary }) {
  const contact = lead.email ?? lead.phone;
  return (
    <span className="grid min-w-0 gap-0.5 text-start">
      <span className="font-bold">
        <bdi>{lead.name}</bdi>
      </span>
      {contact && (
        <span className="truncate text-xs text-ink-muted">
          <span dir="ltr">{contact}</span>
        </span>
      )}
    </span>
  );
}

function OpenButton({ lead, onOpen }: { lead: LeadSummary; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <Button
      size="sm"
      onClick={() => onOpen(lead.id)}
      aria-label={t("inquiries.lead.openNamed", { name: lead.name })}
    >
      {t("inquiries.lead.open")}
    </Button>
  );
}

function AiBadge() {
  const { t } = useTranslation();
  return (
    <Badge variant="neutral" size="sm">
      {t("inquiries.lead.viaAi")}
    </Badge>
  );
}
