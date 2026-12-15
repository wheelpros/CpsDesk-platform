import type { ConnectionPolicy, StaffConnectionPage } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConnectionRow } from "@/features/connected-apps/connection-row";
import { Badge } from "@/shared/ui/badge";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { BulkActions } from "./bulk-actions";
import { ConnectionFilters, type Filters } from "./connection-filters";
import { teamConnectionsQuery } from "./director-api";
import { DisconnectOne } from "./disconnect-one";

type Connection = StaffConnectionPage["items"][number];

export function TeamConnections({ policy }: { policy: ConnectionPolicy }) {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [leaving, setLeaving] = useState<Connection>();
  const connections = useQuery(teamConnectionsQuery({ ...filters, page }));
  const data = connections.data;

  const filtered = Boolean(filters.userId || filters.applicationId);

  // A person disappears from the picker when their last connection ends.
  useEffect(() => {
    if (filters.userId && !policy.people.some((person) => person.id === filters.userId)) {
      setFilters((current) => ({ ...current, userId: undefined }));
      setPage(1);
    }
  }, [filters.userId, policy.people]);

  // Disconnecting the last row of a page leaves nothing on it.
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  const filter = (next: Filters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <Card aria-labelledby="connected-apps-team">
      <CardHeader className="items-center gap-2.5 py-4">
        <CardTitle id="connected-apps-team" className="me-auto">
          {t("connectedApps.director.listTitle")}
          <Badge variant="count">{data?.total ?? policy.connections}</Badge>
        </CardTitle>
        {policy.connections > 0 && (
          <ConnectionFilters policy={policy} filters={filters} onChange={filter} />
        )}
        <BulkActions policy={policy} filters={filters} />
      </CardHeader>
      <div aria-busy={connections.isFetching} aria-live="polite">
        {connections.isPending && <LoadingRows />}
        {connections.isError && <LoadFailure error={connections.error} />}
        {data && data.items.length === 0 && (
          <p className="px-6 py-7 text-center text-ink-muted">
            {t(
              filtered && policy.connections > 0
                ? "connectedApps.director.noMatch"
                : "connectedApps.director.noConnections",
            )}
          </p>
        )}
        {data && data.items.length > 0 && (
          <ul className="divide-y divide-line">
            {data.items.map((connection) => (
              <ConnectionRow
                key={connection.id}
                connection={connection}
                person={connection.person.name}
                onDisconnect={() => setLeaving(connection)}
              />
            ))}
          </ul>
        )}
      </div>
      {data && (
        <ListPager
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
          label={t("connectedApps.director.listTitle")}
        />
      )}
      {leaving && <DisconnectOne connection={leaving} onClose={() => setLeaving(undefined)} />}
    </Card>
  );
}
