import type { DemoRequest } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { useIndustryName } from "../../common/industry-name";
import { useMomentLabel } from "../../common/moment-label";
import { NextStep } from "../next-step";
import { RequestStanding } from "./request-standing";
import { useDemosOf } from "./use-demos-of";

interface RequestsListProps {
  requests: readonly DemoRequest[];
  onOpen: (request: DemoRequest) => void;
  onCreate: (request: DemoRequest) => void;
}

/** A table on wide screens; on a phone one card per request. */
export function RequestsList(props: RequestsListProps) {
  return useIsPhone() ? <RequestCards {...props} /> : <RequestTable {...props} />;
}

function RequestTable({ requests, onOpen, onCreate }: RequestsListProps) {
  const { t } = useTranslation();
  const received = useMomentLabel();
  const industryName = useIndustryName();
  const demos = useDemosOf(requests);
  return (
    <Table className="border-y border-line text-sm">
      <TableHeader>
        <TableRow>
          <TableHead className="ps-0">{t("sales.columns.visitor")}</TableHead>
          <TableHead>{t("sales.columns.industry")}</TableHead>
          <TableHead>{t("sales.columns.received")}</TableHead>
          <TableHead>{t("sales.columns.status")}</TableHead>
          <TableHead className="pe-0 text-end">{t("sales.columns.nextStep")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((request) => (
          <TableRow key={request.id}>
            <TableCell className="ps-0">
              <Visitor request={request} onOpen={onOpen} />
            </TableCell>
            <TableCell>{industryName(request)}</TableCell>
            <TableCell className="whitespace-nowrap text-ink-muted tabular-nums">
              {received(request.receivedAt)}
            </TableCell>
            <TableCell>
              <RequestStanding request={request} demo={demos.get(request.demoLinkId ?? "")} />
            </TableCell>
            <TableCell className="pe-0 text-end whitespace-nowrap">
              <NextStep request={request} onCreate={() => onCreate(request)} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RequestCards({ requests, onOpen, onCreate }: RequestsListProps) {
  const received = useMomentLabel();
  const industryName = useIndustryName();
  const demos = useDemosOf(requests);
  return (
    <ul className="grid gap-2.5 pb-4">
      {requests.map((request) => (
        <li key={request.id} className="grid gap-3 rounded-xl border border-line p-3.5 text-[13px]">
          <div className="flex items-start justify-between gap-3">
            <Visitor request={request} onOpen={onOpen} />
            <RequestStanding request={request} demo={demos.get(request.demoLinkId ?? "")} />
          </div>
          <p className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-ink-muted">
            <span>{industryName(request)}</span>
            <span className="tabular-nums">{received(request.receivedAt)}</span>
          </p>
          <NextStep request={request} onCreate={() => onCreate(request)} />
        </li>
      ))}
    </ul>
  );
}

/** Who asked, which opens the whole request. */
function Visitor({
  request,
  onOpen,
}: { request: DemoRequest } & Pick<RequestsListProps, "onOpen">) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => onOpen(request)}
      className="group grid min-h-11 min-w-0 content-center text-start wrap-anywhere"
    >
      <bdi className="font-heading text-[15px] font-semibold text-brand group-hover:underline">
        {request.name}
      </bdi>
      <bdi className="text-[13px] text-ink-muted">{request.company}</bdi>
    </button>
  );
}
