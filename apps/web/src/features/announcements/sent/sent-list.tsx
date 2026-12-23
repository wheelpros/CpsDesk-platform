import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { SentRowMenu } from "./sent-row-menu";

interface SentListProps {
  items: readonly ManagedAnnouncement[];
}

const COLUMNS = ["title", "audience", "recipients", "email", "sentBy", "sentOn"] as const;

/** A table on wide screens, two-line rows on a phone. */
export function SentList({ items }: SentListProps) {
  return useIsPhone() ? <SentRows items={items} /> : <SentTable items={items} />;
}

function SentTable({ items }: SentListProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {COLUMNS.map((column) => (
            <TableHead key={column}>{t(`announcements.sent.columns.${column}`)}</TableHead>
          ))}
          <TableHead>
            <span className="sr-only">{t("announcements.sent.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>
              <Title item={item} />
            </TableCell>
            <TableCell>{t(`announcements.compose.${item.audience}`)}</TableCell>
            <TableCell className="tabular-nums">{item.recipients}</TableCell>
            <TableCell>
              <Emailed item={item} />
            </TableCell>
            <TableCell>
              <bdi>{item.sentBy}</bdi>
            </TableCell>
            <TableCell className="text-ink-muted tabular-nums">
              {formatDate(item.createdAt)}
            </TableCell>
            <TableCell className="text-end">
              <SentRowMenu item={item} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** The rest of what the table shows is in the announcement's own pop-up. */
function SentRows({ items }: SentListProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-2 py-2.5 ps-4.5 pe-2">
          <div className="grid min-w-0 flex-1 gap-0.5">
            <TitleLink item={item} />
            <p className="text-[13px] text-ink-muted">
              {t("announcements.sent.recipientCount", { count: item.recipients })}
              {" · "}
              {formatDate(item.createdAt)}
              {item.editedAt && <> · {t("announcements.sent.edited")}</>}
            </p>
          </div>
          <SentRowMenu item={item} />
        </li>
      ))}
    </ul>
  );
}

function TitleLink({ item }: { item: ManagedAnnouncement }) {
  return (
    <Link
      to="/notifications"
      search={{ announcement: item.id }}
      className="min-w-0 font-bold [overflow-wrap:anywhere] underline-offset-4 hover:underline focus-visible:underline"
    >
      <bdi>{item.title}</bdi>
    </Link>
  );
}

function Title({ item }: { item: ManagedAnnouncement }) {
  const { t } = useTranslation();
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2 text-start">
      <TitleLink item={item} />
      {item.editedAt && (
        <Badge variant="neutral" size="sm">
          {t("announcements.sent.edited")}
        </Badge>
      )}
    </span>
  );
}

function Emailed({ item }: { item: ManagedAnnouncement }) {
  const { t } = useTranslation();
  return t(item.emailed ? "announcements.sent.emailed" : "announcements.sent.notEmailed");
}
