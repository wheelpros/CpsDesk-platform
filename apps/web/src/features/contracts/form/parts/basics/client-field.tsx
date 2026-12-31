import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";
import { useClientSearch } from "../../../data/use-client-search";
import type { ChosenClient } from "../../draft/contract-form-context";

interface ClientFieldProps {
  client: ChosenClient | null;
  onPick: (client: ChosenClient) => void;
  /** The client has had the contract, so it stays theirs. */
  locked?: boolean;
  isMissing?: boolean;
}

/** Any client this person may see, found by name or email however many there are. */
export function ClientField({ client, onPick, locked, isMissing }: ClientFieldProps) {
  const { t } = useTranslation();
  const clients = useClientSearch();
  return (
    <FormField
      label={t("contracts.client.label")}
      error={isMissing ? t("contracts.client.required") : undefined}
      hint={locked && t("contracts.client.locked")}
    >
      {({ id, describedBy, isInvalid }) => (
        <Combobox
          id={id}
          label={t("contracts.client.label")}
          placeholder={client?.name ?? t("contracts.client.choose")}
          searchPlaceholder={t("contracts.client.search")}
          emptyText={clients.emptyText}
          options={clients.options}
          remoteSearch={clients.search}
          onOpenChange={clients.onOpenChange}
          onSelect={({ value, label }) => onPick({ id: value, name: label })}
          disabled={locked}
          describedBy={describedBy}
          invalid={isInvalid}
          required
        />
      )}
    </FormField>
  );
}
