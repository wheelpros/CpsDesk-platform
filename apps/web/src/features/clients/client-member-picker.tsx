import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { clientMembersQuery } from "./clients-queries";

export interface PickedMember {
  id: string;
  name: string;
}

interface ClientMemberPickerProps {
  id: string;
  clientId: string;
  picked: PickedMember | null;
  onPick: (member: PickedMember) => void;
  /** Shows the account's owner while nobody is picked, when that is who it goes to. */
  ownerByDefault?: boolean;
  describedBy?: string;
}

/** One of the people who have joined a client's account, the owner first. */
export function ClientMemberPicker({
  id,
  clientId,
  picked,
  onPick,
  ownerByDefault = false,
  describedBy,
}: ClientMemberPickerProps) {
  const { t } = useTranslation();
  const members = useQuery(clientMembersQuery(clientId));
  const people = members.data ?? [];
  const shown = picked ?? (ownerByDefault ? people.find((person) => person.isOwner) : null);
  return (
    <Combobox
      id={id}
      describedBy={describedBy}
      label={t("clients.members.label")}
      placeholder={shown?.name ?? t("clients.members.choose")}
      searchPlaceholder={t("clients.members.search")}
      emptyText={t(
        members.isPending
          ? "loading"
          : members.isError
            ? "clients.members.failed"
            : "clients.members.none",
      )}
      options={people.map((person) => ({
        value: person.id,
        label: person.name,
        description: person.jobTitle ?? undefined,
        hint: person.isOwner ? t("clients.members.owner") : undefined,
      }))}
      onSelect={(option) => onPick({ id: option.value, name: option.label })}
    />
  );
}
