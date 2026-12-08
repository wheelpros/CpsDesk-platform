import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";

interface ClientFilterProps {
  clients: readonly { id: string; name: string }[];
  value: string | null;
  onChange: (clientId: string | null) => void;
}

/** Narrows the library to what was shared with one client. */
export function ClientFilter({ clients, value, onChange }: ClientFilterProps) {
  const { t } = useTranslation();
  return (
    <Combobox
      label={t("files.filters.client")}
      placeholder={clients.find((item) => item.id === value)?.name ?? t("files.filters.client")}
      searchPlaceholder={t("files.audience.searchClients")}
      emptyText={t("files.audience.noClients")}
      options={[
        { value: "", label: t("files.filters.anyClient") },
        ...clients.map((item) => ({ value: item.id, label: item.name })),
      ]}
      onSelect={(option) => onChange(option.value || null)}
      className="font-bold text-ink tablet:w-auto tablet:max-w-56"
    />
  );
}
