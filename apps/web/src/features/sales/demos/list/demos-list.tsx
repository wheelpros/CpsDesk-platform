import type { DemoLink } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useCompanyType } from "../../common/company-type";
import { Fact } from "../../common/fact";
import { useMomentLabel } from "../../common/moment-label";
import { DemoStatus } from "../demo-status";
import { DemoRowMenu } from "./demo-row-menu";

interface DemosListProps {
  demos: readonly DemoLink[];
}

/** A table on wide screens; on a phone one card per demo. */
export function DemosList(props: DemosListProps) {
  return useIsPhone() ? <DemoCards {...props} /> : <DemoTable {...props} />;
}

function DemoTable({ demos }: DemosListProps) {
  const { t } = useTranslation();
  const companyType = useCompanyType();
  return (
    <Table className="border-y border-line text-sm">
      <TableHeader>
        <TableRow>
          <TableHead className="ps-0">{t("sales.columns.visitor")}</TableHead>
          <TableHead>{t("sales.columns.type")}</TableHead>
          <TableHead>{t("sales.columns.status")}</TableHead>
          <TableHead>{t("sales.columns.lastUsed")}</TableHead>
          <TableHead className="pe-0 text-end">{t("sales.columns.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {demos.map((demo) => (
          <TableRow key={demo.id}>
            <TableCell className="ps-0">
              <Visitor demo={demo} />
            </TableCell>
            <TableCell>{companyType(demo)}</TableCell>
            <TableCell>
              <DemoStatus demo={demo} />
            </TableCell>
            <TableCell className="whitespace-nowrap text-ink-muted tabular-nums">
              <LastUsed demo={demo} />
            </TableCell>
            <TableCell className="pe-0 text-end">
              <DemoRowMenu demo={demo} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function DemoCards({ demos }: DemosListProps) {
  const { t } = useTranslation();
  const companyType = useCompanyType();
  return (
    <ul className="grid gap-2.5 pb-4">
      {demos.map((demo) => (
        <li key={demo.id} className="grid gap-3 rounded-xl border border-line p-3.5 text-[13px]">
          <div className="flex items-start justify-between gap-3">
            <Visitor demo={demo} />
            <DemoRowMenu demo={demo} />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
            <Fact label={t("sales.columns.status")}>
              <DemoStatus demo={demo} />
            </Fact>
            <Fact label={t("sales.columns.lastUsed")}>
              <LastUsed demo={demo} />
            </Fact>
            <Fact label={t("sales.columns.type")} className="col-span-full">
              {companyType(demo)}
            </Fact>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Visitor({ demo }: { demo: DemoLink }) {
  return (
    <div className="grid min-w-0 wrap-anywhere">
      <bdi className="font-heading text-[15px] font-semibold text-brand">{demo.visitorName}</bdi>
      <bdi className="text-[13px] text-ink-muted">{demo.company}</bdi>
    </div>
  );
}

function LastUsed({ demo }: { demo: DemoLink }) {
  const { t } = useTranslation();
  const moment = useMomentLabel();
  return demo.lastUsedAt ? moment(demo.lastUsedAt) : t("sales.demos.notUsed");
}
