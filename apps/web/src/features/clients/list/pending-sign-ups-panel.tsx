import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { signUpPageQuery } from "../clients-queries";
import { ClientRows, type ClientRow } from "./client-rows";

interface PendingSignUpsPanelProps {
  search: string;
  /** Whether the viewer decides on sign-ups, or only sees them coming. */
  decides: boolean;
}

/** New clients waiting on a decision. Hidden while nothing is waiting. */
export function PendingSignUpsPanel({ search, decides }: PendingSignUpsPanelProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const signUps = useQuery(signUpPageQuery({ page, search }));
  const data = signUps.data;
  if (!data || data.total === 0) return null;

  const rows: ClientRow[] = data.items.map((request) => ({
    id: request.id,
    company: request.company,
    email: request.email,
    status: "pending",
    date: request.createdAt,
    link: { to: "/clients/sign-ups/$id", params: { id: request.id } },
  }));
  return (
    <Card aria-labelledby="pending-sign-ups" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="pending-sign-ups">
            {t("clients.pending.title")}
            <Badge variant="count">{data.total}</Badge>
          </CardTitle>
          <CardDescription>
            {t(decides ? "clients.pending.decide" : "clients.pending.wait")}
          </CardDescription>
        </div>
      </CardHeader>
      <ClientRows rows={rows} dateHeading={t("clients.columns.registered")} />
      <ListPager
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        onPage={setPage}
        label={t("clients.pending.title")}
      />
    </Card>
  );
}
