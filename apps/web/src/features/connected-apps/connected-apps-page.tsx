import { ActivityPanel } from "@/features/connected-apps/activity/activity-panel";
import type { ConnectionPage } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Cable } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Card } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PageHeader } from "@/shared/ui/page-header";
import { ConnectionRow } from "./connection-row";
import { myConnectionsQuery } from "./connections-api";

import { DisconnectDialog } from "./disconnect-dialog";

type Connection = ConnectionPage["items"][number];

/** A staff member's own connected apps, reached from the account menu. */
export function ConnectedAppsPage() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const [page, setPage] = useState(1);
  const [leaving, setLeaving] = useState<Connection>();
  const connections = useQuery(myConnectionsQuery(user.id, page));
  const data = connections.data;

  // Disconnecting the last row of a page leaves nothing on it.
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  return (
    <section>
      <PageHeader title={t("connectedApps.title")} description={t("connectedApps.subtitle")} />
      <Card aria-label={t("connectedApps.title")}>
        {connections.isPending && <LoadingRows />}
        {connections.isError && <LoadFailure error={connections.error} />}
        {data && data.items.length === 0 && (
          <EmptyState
            icon={Cable}
            title={t(data.enabled ? "connectedApps.emptyTitle" : "connectedApps.offTitle")}
            body={t(data.enabled ? "connectedApps.emptyBody" : "connectedApps.offBody")}
          />
        )}
        {data && data.items.length > 0 && (
          <ul className="divide-y divide-line">
            {data.items.map((connection) => (
              <ConnectionRow
                key={connection.id}
                connection={connection}
                onDisconnect={() => setLeaving(connection)}
              />
            ))}
          </ul>
        )}
        {data && (
          <ListPager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
            label={t("connectedApps.title")}
          />
        )}
      </Card>
      <ActivityPanel personal />
      {leaving && <DisconnectDialog connection={leaving} onClose={() => setLeaving(undefined)} />}
    </section>
  );
}
