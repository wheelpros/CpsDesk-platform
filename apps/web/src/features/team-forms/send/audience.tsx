import type { SendTeamForm, teamAudienceOptions } from "@cpsdesk/contracts";
import { ROLES } from "@cpsdesk/permissions";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { Switch } from "@/shared/ui/switch";
import { FormCard } from "@/shared/ui/form-steps/form-card";

type Audience = SendTeamForm["audience"];
type People = z.infer<typeof teamAudienceOptions>["items"];
export function recipients(people: People, { everyone, roles, userIds }: Audience) {
  return people.filter((p) => everyone || roles.includes(p.role) || userIds.includes(p.id));
}

export function AudiencePicker({
  people,
  value,
  change,
}: {
  people: People;
  value: Audience;
  change: (a: Audience) => void;
}) {
  const { t } = useTranslation();
  const { everyone, roles, userIds } = value;
  const selected = people.filter((p) => userIds.includes(p.id));
  const options = people.filter((p) => !userIds.includes(p.id) && !roles.includes(p.role));
  return (
    <FormCard title={t("teamForms.recipients")} id="team-recipients">
      <label className="flex items-center justify-between gap-3 font-bold">
        {t("teamForms.everyone")}
        <Switch
          checked={everyone}
          onCheckedChange={(all) => change({ everyone: all, roles: [], userIds: [] })}
        />
      </label>
      {!everyone && (
        <>
          <div className="flex flex-wrap gap-2">
            {ROLES.filter((role) => people.some((p) => p.role === role)).map((role) => (
              <Button
                key={role}
                aria-pressed={roles.includes(role)}
                variant={roles.includes(role) ? "primary" : "secondary"}
                onClick={() =>
                  change({
                    ...value,
                    roles: roles.includes(role)
                      ? roles.filter((r) => r !== role)
                      : [...roles, role],
                  })
                }
              >
                {t(`roles.${role}`)}
              </Button>
            ))}
          </div>
          <Combobox
            label={t("teamForms.add")}
            placeholder={t("teamForms.add")}
            searchPlaceholder={t("teamForms.search")}
            emptyText={t("teamForms.noPeople")}
            options={options.map((p) => ({
              value: p.id,
              label: p.name,
              hint: t(`roles.${p.role}`),
            }))}
            onSelect={(p) => change({ ...value, userIds: [...userIds, p.value] })}
          />
          {!!selected.length && (
            <div className="flex flex-wrap gap-2">
              {selected.map((person) => (
                <Button
                  key={person.id}
                  className="max-w-full"
                  variant="soft"
                  onClick={() =>
                    change({ ...value, userIds: userIds.filter((id) => id !== person.id) })
                  }
                >
                  <bdi className="truncate">{person.name}</bdi>
                  <X aria-hidden />
                </Button>
              ))}
            </div>
          )}
        </>
      )}
      <p className="text-sm text-ink-muted" aria-live="polite">
        {t("teamForms.selected", { number: recipients(people, value).length })}
      </p>
    </FormCard>
  );
}
