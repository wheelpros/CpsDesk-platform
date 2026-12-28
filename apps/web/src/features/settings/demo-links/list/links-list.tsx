import type { DemoLink } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { LinkRowMenu } from "./link-row-menu";
import { LinkStatus } from "./link-status";
import { LinkVisitor } from "./link-visitor";

interface LinksListProps {
  links: readonly DemoLink[];
  usualDays: number;
}

/** A table on wide screens; on a phone one card per demo. */
export function LinksList(props: LinksListProps) {
  return useIsPhone() ? <LinkCards {...props} /> : <LinkTable {...props} />;
}

function LinkTable({ links, usualDays }: LinksListProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("settings.demoLinks.columns.visitor")}</TableHead>
          <TableHead>{t("settings.demoLinks.columns.type")}</TableHead>
          <TableHead>{t("settings.demoLinks.columns.status")}</TableHead>
          <TableHead>{t("settings.demoLinks.columns.lastUsed")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("settings.demoLinks.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {links.map((link) => (
          <TableRow key={link.id}>
            <TableCell>
              <LinkVisitor link={link} />
            </TableCell>
            <TableCell>{t(`settings.demoLinks.types.${link.businessType}`)}</TableCell>
            <TableCell>
              <LinkStatus link={link} />
            </TableCell>
            <TableCell>
              <LastUsed link={link} />
            </TableCell>
            <TableCell className="text-end">
              <LinkRowMenu link={link} usualDays={usualDays} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function LinkCards({ links, usualDays }: LinksListProps) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-2.5 px-4 py-4">
      {links.map((link) => (
        <li key={link.id} className="grid gap-3 rounded-xl border border-line p-3.5">
          <div className="flex items-start justify-between gap-3">
            <LinkVisitor link={link} />
            <LinkRowMenu link={link} usualDays={usualDays} />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13px]">
            <Fact label={t("settings.demoLinks.columns.status")}>
              <LinkStatus link={link} />
            </Fact>
            <Fact label={t("settings.demoLinks.columns.lastUsed")}>
              <LastUsed link={link} />
            </Fact>
            <Fact label={t("settings.demoLinks.columns.type")}>
              {t(`settings.demoLinks.types.${link.businessType}`)}
            </Fact>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function LastUsed({ link }: { link: DemoLink }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return link.lastUsedAt ? formatDate(link.lastUsedAt) : t("settings.demoLinks.notUsed");
}
