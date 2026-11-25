import type { LibraryName } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { MultiCombobox } from "@/shared/ui/multi-combobox";
import { audienceOptionsQuery } from "../files-queries";
import type { AudienceDraft } from "./audience-draft";

interface AudienceFieldsProps {
  value: AudienceDraft;
  onChange: (value: AudienceDraft) => void;
  /** Already in the audience, though the reader may no longer be able to choose them. */
  current?: { people: readonly LibraryName[]; clients: readonly LibraryName[] };
}

/** Those offered, plus those already chosen, so nobody disappears from the list unseen. */
function withCurrent<T extends LibraryName>(
  offered: readonly T[],
  current: readonly LibraryName[],
): (T | LibraryName)[] {
  const known = new Set(offered.map((option) => option.id));
  return [...offered, ...current.filter((option) => !known.has(option.id))];
}

/** Who on the team sees a file, and which clients. Two separate choices. */
export function AudienceFields({ value, onChange, current }: AudienceFieldsProps) {
  const { t } = useTranslation();
  const peopleId = useId();
  const clientsId = useId();
  const options = useQuery(audienceOptionsQuery);
  const people = withCurrent(options.data?.people ?? [], current?.people ?? []);
  const clients = withCurrent(options.data?.clients ?? [], current?.clients ?? []);
  return (
    <div className="grid gap-5">
      <div className="grid gap-3">
        <ChoiceCards
          legend={t("files.audience.team")}
          value={value.access}
          onChange={(access) => onChange({ ...value, access })}
          columns={1}
          choices={[
            {
              value: "none",
              label: t("files.audience.none"),
              hint: t("files.audience.noneHint"),
            },
            {
              value: "everyone",
              label: t("files.audience.everyone"),
              hint: t("files.audience.everyoneHint"),
            },
            {
              value: "people",
              label: t("files.audience.people"),
              hint: t("files.audience.peopleHint"),
            },
          ]}
        />
        {value.access === "people" && (
          <MultiCombobox
            id={peopleId}
            label={t("files.audience.choosePeople")}
            placeholder={t("files.audience.choosePeople")}
            searchPlaceholder={t("files.audience.searchPeople")}
            emptyText={t("files.audience.noPeople")}
            removeLabel={(name) => t("files.audience.remove", { name })}
            options={people.map((person) => ({
              value: person.id,
              label: person.name,
              description: "role" in person && person.role ? t(`roles.${person.role}`) : undefined,
            }))}
            value={value.userIds}
            onChange={(userIds) => onChange({ ...value, userIds })}
          />
        )}
        <p className="text-xs text-ink-muted">{t("files.audience.teamNote")}</p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={clientsId} className="text-[13px] font-bold">
          {t("files.audience.clients")}
        </label>
        <MultiCombobox
          id={clientsId}
          label={t("files.audience.clients")}
          placeholder={t("files.audience.chooseClients")}
          searchPlaceholder={t("files.audience.searchClients")}
          emptyText={t("files.audience.noClients")}
          removeLabel={(name) => t("files.audience.remove", { name })}
          options={clients.map((client) => ({ value: client.id, label: client.name }))}
          value={value.clientIds}
          onChange={(clientIds) => onChange({ ...value, clientIds })}
        />
        <p className="text-xs text-ink-muted">{t("files.audience.clientsNote")}</p>
      </div>
    </div>
  );
}
