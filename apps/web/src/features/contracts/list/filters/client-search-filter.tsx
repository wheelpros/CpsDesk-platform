import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Combobox } from "@/shared/ui/combobox";
import { useClientSearch } from "../../data/use-client-search";
import { contractPageQuery } from "../../data/contracts-queries";

interface ClientSearchFilterProps {
  value: string | undefined;
  onChange: (clientId: string | undefined) => void;
}

/** Narrows the list to one client, found by name or email however many there are. */
export function ClientSearchFilter({ value, onChange }: ClientSearchFilterProps) {
  const { t } = useTranslation();
  const clients = useClientSearch();
  const chosen = useClientName(value);
  const any = { value: "", label: t("contracts.filters.anyClient") };
  return (
    <Combobox
      label={t("contracts.filters.client")}
      placeholder={chosen ?? t("contracts.filters.client")}
      searchPlaceholder={t("contracts.client.search")}
      emptyText={clients.emptyText}
      options={clients.search.value ? clients.options : [any, ...clients.options]}
      remoteSearch={clients.search}
      onOpenChange={clients.onOpenChange}
      onSelect={(option) => onChange(option.value || undefined)}
      className={cn(
        "font-bold text-ink tablet:w-auto tablet:max-w-56",
        value && "border-brand bg-brand-soft",
      )}
    />
  );
}

/** A filter kept in the address knows only the client's id, so a contract of theirs names them. */
function useClientName(clientId: string | undefined): string | undefined {
  const theirs = useQuery({
    ...contractPageQuery({ page: 1, sort: "newest", client: clientId }),
    enabled: Boolean(clientId),
  });
  return clientId && theirs.data?.items.find((item) => item.client.id === clientId)?.client.name;
}
