import type { ClientForm, ClientFormsQuery } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { STATUS_PILL } from "../common/form-status";
import { clientFormsQuery } from "../forms-queries";
import { FormReader } from "../reader/form-reader";
import { FormRowMenu } from "../reader/form-row-menu";

/** A client profile's Surveys assigned and Responses. */
export function ClientFormsPanels({ clientId }: { clientId: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <>
      <FormsPanel clientId={clientId} kind="assigned" onOpen={setOpenId} />
      <FormsPanel clientId={clientId} kind="responses" onOpen={setOpenId} />
      {openId && <FormReader id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}

interface FormsPanelProps {
  clientId: string;
  kind: "assigned" | "responses";
  onOpen: (id: string) => void;
}

const QUERY: Record<FormsPanelProps["kind"], Pick<ClientFormsQuery, "status">> = {
  assigned: {},
  responses: { status: "answered" },
};

function FormsPanel({ clientId, kind, onOpen }: FormsPanelProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const forms = useQuery(clientFormsQuery(clientId, { page, ...QUERY[kind] }));
  const titleId = `client-forms-${kind}`;
  return (
    <Card aria-labelledby={titleId} className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id={titleId}>
            {t(`forms.profile.${kind}`)}
            {forms.data && <Badge variant="count">{forms.data.total}</Badge>}
          </CardTitle>
          <CardDescription>{t(`forms.profile.${kind}Hint`)}</CardDescription>
        </div>
      </CardHeader>
      {forms.isPending && <Skeleton className="m-4 h-24" />}
      {forms.isError && !forms.data && <LoadFailure error={forms.error} />}
      {forms.data?.items.length === 0 && (
        <p className="px-4 py-4 text-[13px] text-ink-muted tablet:px-6">
          {t(`forms.profile.${kind}None`)}
        </p>
      )}
      {forms.data && forms.data.items.length > 0 && (
        <ul className="divide-y divide-line">
          {forms.data.items.map((form) => (
            <li key={form.id}>
              <FormLine form={form} onOpen={() => onOpen(form.id)} />
            </li>
          ))}
        </ul>
      )}
      {forms.data && (
        <ListPager
          page={forms.data.page}
          pageSize={forms.data.pageSize}
          total={forms.data.total}
          onPage={setPage}
          label={t(`forms.profile.${kind}`)}
        />
      )}
    </Card>
  );
}

const LINE =
  "flex min-h-16 w-full min-w-0 items-center gap-3 px-4 py-3 text-start tablet:gap-5 tablet:px-6";

/** A button only when the viewer may open the form, with a menu beside it on a desktop. */
function FormLine({ form, onOpen }: { form: ClientForm; onOpen: () => void }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const content = (
    <>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-[15px] font-bold" title={form.title}>
          <bdi>{form.title}</bdi>
        </span>
        <span className="truncate text-[13px] text-ink-muted">
          {t(form.submittedBy ? "forms.reader.answeredBy" : "forms.reader.by")}{" "}
          <bdi>{form.submittedBy ?? form.author.name}</bdi>
        </span>
      </span>
      <span className="shrink-0 text-[13px] text-ink-muted">{formatDate(form.since)}</span>
      <Badge variant={STATUS_PILL[form.status]}>{t(`forms.status.${form.status}`)}</Badge>
    </>
  );
  const isPhone = useIsPhone();
  const { can } = form;
  if (!can) return <div className={LINE}>{content}</div>;
  return (
    <div className="flex items-center hover:bg-nav-hover tablet:pe-3">
      <button type="button" onClick={onOpen} className={LINE}>
        {content}
      </button>
      {!isPhone && <FormRowMenu form={{ ...form, can }} onOpen={onOpen} />}
    </div>
  );
}
