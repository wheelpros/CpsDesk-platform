import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { createClientAccountSchema } from "@cpsdesk/contracts";
import { useCan } from "@/features/auth/use-session";
import { api } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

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
      {can("clients.edit") && <AddClientForm />}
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

function AddClientForm() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const inputId = useId();
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: api.createClient,
    onSuccess: async () => {
      setName("");
      await queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = createClientAccountSchema.safeParse({ name });
    if (!parsed.success) return setProblem(t("clients.nameRequired"));
    setProblem(null);
    if (!create.isPending) create.mutate(parsed.data);
  }

  const message = problem ?? (create.isError ? t("errors.saveFailed") : null);
  return (
    <form onSubmit={submit} className="mt-6" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor={inputId} className="mb-1 block text-sm font-medium">
            {t("clients.nameLabel")}
          </label>
          <Input
            id={inputId}
            value={name}
            dir="auto"
            placeholder={t("clients.namePlaceholder")}
            aria-invalid={problem ? true : undefined}
            aria-describedby={message ? `${inputId}-message` : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <Button type="submit" aria-busy={create.isPending}>
          {create.isPending ? t("clients.adding") : t("clients.add")}
        </Button>
      </div>
      <p
        id={`${inputId}-message`}
        role={message ? "alert" : "status"}
        className="mt-2 min-h-5 text-sm text-danger"
      >
        {message ??
          (create.isSuccess ? <span className="text-ink-muted">{t("clients.added")}</span> : null)}
      </p>
    </form>
  );
}
