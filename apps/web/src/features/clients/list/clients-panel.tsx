import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { ListPager } from "@/shared/ui/list-pager";
import { Skeleton } from "@/shared/ui/skeleton";
import { clientPageQuery } from "../clients-queries";
import { ClientRows, type ClientRow } from "./client-rows";

interface ClientsPanelProps {
  search: string;
  onSearch: (search: string) => void;
  /** What the search box shows while the debounced search catches up. */
  typed: string;
  canDelete: boolean;
}

export function ClientsPanel({ search, onSearch, typed, canDelete }: ClientsPanelProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  // A new search starts from its first page.
  useEffect(() => setPage(1), [search]);
  const clients = useQuery(clientPageQuery({ page, search }));

  return (
    <Card aria-labelledby="clients-panel">
      <CardHeader>
        <div>
          <CardTitle id="clients-panel">{t("clients.list.title")}</CardTitle>
          <CardDescription>
            {t(canDelete ? "clients.list.subtitleDelete" : "clients.list.subtitle")}
          </CardDescription>
        </div>
      </CardHeader>
      <div className="border-b border-line px-4 py-3.5 tablet:px-6">
        <Input
          type="search"
          icon={Search}
          dir="auto"
          value={typed}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={t("clients.search")}
          aria-label={t("clients.search")}
        />
      </div>
      <div aria-busy={clients.isFetching} aria-live="polite">
        {clients.isPending && <LoadingRows />}
        {clients.isError && (
          <p role="alert" className="px-6 py-7 text-center text-danger">
            {t("errors.loadFailed")}
          </p>
        )}
        {clients.data && clients.data.items.length === 0 && (
          <p className="px-6 py-7 text-center text-ink-muted">
            {search ? t("clients.noMatch", { search }) : t("clients.empty")}
          </p>
        )}
        {clients.data && clients.data.items.length > 0 && (
          <ClientRows
            dateHeading={t("clients.columns.created")}
            rows={clients.data.items.map((client): ClientRow => ({
              id: client.id,
              company: client.name,
              email: client.ownerEmail,
              status: "approved",
              date: client.createdAt,
              link: { to: "/clients/$id", params: { id: client.id } },
            }))}
          />
        )}
      </div>
      {clients.data && (
        <ListPager
          page={clients.data.page}
          pageSize={clients.data.pageSize}
          total={clients.data.total}
          onPage={setPage}
          label={t("clients.list.title")}
        />
      )}
    </Card>
  );
}

function LoadingRows() {
  return (
    <div className="grid gap-3 px-6 py-5">
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} className="h-6" />
      ))}
    </div>
  );
}
