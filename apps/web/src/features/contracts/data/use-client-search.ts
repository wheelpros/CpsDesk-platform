import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import type { ComboboxOption } from "@/shared/ui/combobox";
import { contractClientsQuery } from "./contracts-queries";

/** Clients found on the server while someone types, so a long list never has to be loaded. */
export function useClientSearch() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const found = useQuery({
    ...contractClientsQuery(useDebouncedValue(typed.trim())),
    enabled: open,
  });
  const options: ComboboxOption[] = (found.data?.items ?? []).map((client) => ({
    value: client.id,
    label: client.name,
    description: client.email ?? undefined,
  }));
  return {
    options,
    search: { value: typed, onChange: setTyped },
    onOpenChange: (next: boolean) => {
      setOpen(next);
      if (!next) setTyped("");
    },
    emptyText: found.isPending ? t("loading") : t("contracts.client.none"),
  };
}
