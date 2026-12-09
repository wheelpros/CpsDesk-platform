import type { InquirySummary } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { InquiryStatusBadge } from "../common/inquiry-labels";
import { InquiryRowMenu } from "./inquiry-row-menu";

interface InquiryTableProps {
  inquiries: readonly InquirySummary[];
}

/** A table on wide screens, one card per inquiry on a phone. */
export function InquiryTable({ inquiries }: InquiryTableProps) {
  const isPhone = useIsPhone();
  return isPhone ? <InquiryCards inquiries={inquiries} /> : <InquiryRows inquiries={inquiries} />;
}

function InquiryRows({ inquiries }: InquiryTableProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("inquiries.columns.inquiry")}</TableHead>
          <TableHead>{t("inquiries.columns.owner")}</TableHead>
          <TableHead>{t("inquiries.columns.leads")}</TableHead>
          <TableHead>{t("inquiries.columns.status")}</TableHead>
          <TableHead>{t("inquiries.columns.created")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("inquiries.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {inquiries.map((inquiry) => (
          <TableRow key={inquiry.id}>
            <TableCell>
              <TitleLink inquiry={inquiry} />
            </TableCell>
            <TableCell>
              <bdi>{inquiry.owner.name}</bdi>
            </TableCell>
            <TableCell>
              <LeadCounts inquiry={inquiry} />
            </TableCell>
            <TableCell>
              <InquiryStatusBadge inquiry={inquiry} />
            </TableCell>
            <TableCell className="text-ink-muted tabular-nums">
              {formatDate(inquiry.createdAt)}
            </TableCell>
            <TableCell>
              <span className="flex justify-end">
                <InquiryRowMenu inquiry={inquiry} />
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function InquiryCards({ inquiries }: InquiryTableProps) {
  return (
    <ul className="grid gap-2.5 px-4 pt-3 pb-4">
      {inquiries.map((inquiry) => (
        <li key={inquiry.id} className="grid gap-2 rounded-xl border border-line p-3.5">
          <span className="flex items-start justify-between gap-2">
            <TitleLink inquiry={inquiry} />
            <InquiryRowMenu inquiry={inquiry} />
          </span>
          <span className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <InquiryStatusBadge inquiry={inquiry} size="sm" />
            <bdi>{inquiry.owner.name}</bdi>
          </span>
          <LeadCounts inquiry={inquiry} />
        </li>
      ))}
    </ul>
  );
}

function TitleLink({ inquiry }: { inquiry: InquirySummary }) {
  return (
    <span className="grid min-w-0 gap-0.5 text-start">
      <Link
        to="/inquiries/$id"
        params={{ id: inquiry.id }}
        className="font-bold underline-offset-4 hover:underline focus-visible:underline"
      >
        <bdi>{inquiry.title}</bdi>
      </Link>
      {inquiry.reference && (
        <span className="text-xs text-ink-muted">
          <span dir="ltr">{inquiry.reference}</span>
        </span>
      )}
    </span>
  );
}

function LeadCounts({ inquiry }: { inquiry: InquirySummary }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2 text-sm tabular-nums">
      {t("inquiries.leadCount", { count: inquiry.leadCount })}
      {inquiry.newCount > 0 && (
        <Badge variant="warn" size="sm">
          {t("inquiries.newCount", { count: inquiry.newCount })}
        </Badge>
      )}
    </span>
  );
}
