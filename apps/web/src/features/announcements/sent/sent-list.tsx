import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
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

/** A table on wide screens, one card per announcement on a phone. */
export function SentList({ items }: SentListProps) {
  return useIsPhone() ? <SentCards items={items} /> : <SentTable items={items} />;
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

function SentCards({ items }: SentListProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <ul className="grid gap-2.5 px-4 py-4">
      {items.map((item) => (
        <li key={item.id} className="grid gap-3 rounded-xl border border-line p-3.5">
          <div className="flex items-start justify-between gap-3">
            <Title item={item} />
            <SentRowMenu item={item} />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13px]">
            <Fact label={t("announcements.sent.columns.audience")}>
              {t(`announcements.compose.${item.audience}`)}
            </Fact>
            <Fact label={t("announcements.sent.columns.recipients")}>{item.recipients}</Fact>
            <Fact label={t("announcements.sent.columns.email")}>
              <Emailed item={item} />
            </Fact>
            <Fact label={t("announcements.sent.columns.sentOn")}>{formatDate(item.createdAt)}</Fact>
            <Fact label={t("announcements.sent.columns.sentBy")}>
              <bdi>{item.sentBy}</bdi>
            </Fact>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Title({ item }: { item: ManagedAnnouncement }) {
  const { t } = useTranslation();
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2 text-start">
      <Link
        to="/notifications"
        search={{ announcement: item.id }}
        className="min-w-0 font-bold break-words underline-offset-4 hover:underline focus-visible:underline"
      >
        <bdi>{item.title}</bdi>
      </Link>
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

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
