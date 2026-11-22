import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { api } from "@/shared/lib/api";

export function ClientsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const canSee = can("clients.details");
  const clients = useQuery({ queryKey: ["clients"], queryFn: api.clients, enabled: canSee });

  if (!canSee) {
    return (
      <section>
        <h1 className="text-2xl font-semibold">{t("nav.clientsManagement")}</h1>
        <p className="mt-6 text-ink-muted">{t("errors.noAccess")}</p>
      </section>
    );
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t("nav.clientsManagement")}</h1>
      {clients.isPending && <p className="mt-6 text-ink-muted">{t("loading")}</p>}
      {clients.isError && (
        <p role="alert" className="mt-6 text-danger">
          {t("errors.loadFailed")}
        </p>
      )}
      {clients.data && <ClientList clients={clients.data} />}
    </section>
  );
}

function ClientList({ clients }: { clients: { id: string; name: string; createdAt: string }[] }) {
  const { t, i18n } = useTranslation();
  if (clients.length === 0) return <p className="mt-6 text-ink-muted">{t("clients.empty")}</p>;

  const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });
  return (
    <ul className="mt-6 divide-y divide-line rounded-panel border border-line bg-surface">
      {clients.map((client) => (
        <li
          key={client.id}
          className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3"
        >
          <span dir="auto" className="font-medium">
            {client.name}
          </span>
          <span className="text-sm text-ink-muted">
            {t("clients.since", { date: dateFormat.format(new Date(client.createdAt)) })}
          </span>
        </li>
      ))}
    </ul>
  );
}
