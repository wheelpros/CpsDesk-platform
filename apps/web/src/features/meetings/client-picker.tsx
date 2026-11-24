import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { clientPageQuery } from "@/features/clients/clients-queries";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { Combobox } from "@/shared/ui/combobox";

interface ClientPickerProps {
  id: string;
  picked: { id: string; name: string } | null;
  onPick: (client: { id: string; name: string }) => void;
}

/** The clients this staff member sees, searched on the server as they type. */
export function ClientPicker({ id, picked, onPick }: ClientPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const search = useDebouncedValue(typed.trim());
  const clients = useQuery({ ...clientPageQuery({ page: 1, search }), enabled: open });
  const items = clients.data?.items ?? [];
  return (
    <Combobox
      id={id}
      placeholder={picked?.name ?? t("meetings.form.chooseClient")}
      label={t("meetings.form.chooseClient")}
      searchPlaceholder={t("meetings.form.searchClients")}
      emptyText={t(clients.isFetching ? "loading" : "meetings.form.noClients")}
      options={items.map((c) => ({
        value: c.id,
        label: c.name,
        description: c.ownerEmail ?? undefined,
      }))}
      remoteSearch={{ value: typed, onChange: setTyped }}
      onOpenChange={setOpen}
      onSelect={(option) => onPick({ id: option.value, name: option.label })}
    />
  );
}
