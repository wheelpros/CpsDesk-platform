import {
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_TITLE_MAX_LENGTH,
  type FormClients,
} from "@cpsdesk/contracts";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FIELD_LABEL } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useBuilderContext } from "../builder-context";
import { CheckedField } from "../checks/checked-field";
import { fieldId, fieldKey } from "../checks/checks";
import { BuilderStepHeading } from "./builder-step-heading";

interface DetailsStepProps {
  clients: FormClients["items"];
  /** Set once the client has been able to see the form: it stays theirs. */
  lockedClient?: string;
}

/** Step one: who the form is for, what it is called, and why it is asked. */
export function DetailsStep({ clients, lockedClient }: DetailsStepProps) {
  const { t } = useTranslation();
  const { draft, update } = useBuilderContext();
  const messageId = useId();
  return (
    <div className="grid gap-4.5">
      <BuilderStepHeading step="details" />
      <FormCard>
        <Labelled label={t("forms.builder.client")} htmlFor={fieldId(fieldKey.client)}>
          {lockedClient ? (
            <p className="font-bold">
              <bdi>{lockedClient}</bdi>
            </p>
          ) : (
            <ClientField clients={clients} />
          )}
        </Labelled>
        <Labelled label={t("forms.builder.name")} htmlFor={fieldId(fieldKey.title)}>
          <CheckedField name={fieldKey.title}>
            {(control) => (
              <Input
                {...control}
                dir="auto"
                aria-required
                value={draft.title}
                maxLength={FORM_TITLE_MAX_LENGTH}
                placeholder={t("forms.builder.namePlaceholder")}
                onChange={(event) => update({ ...draft, title: event.target.value })}
              />
            )}
          </CheckedField>
        </Labelled>
        <Labelled
          label={t("forms.builder.message")}
          htmlFor={messageId}
          hint={t("forms.question.optional")}
        >
          <Textarea
            id={messageId}
            dir="auto"
            rows={3}
            value={draft.description}
            maxLength={FORM_DESCRIPTION_MAX_LENGTH}
            placeholder={t("forms.builder.messagePlaceholder")}
            onChange={(event) => update({ ...draft, description: event.target.value })}
          />
        </Labelled>
      </FormCard>
    </div>
  );
}

function ClientField({ clients }: { clients: FormClients["items"] }) {
  const { t } = useTranslation();
  const { draft, update, visit } = useBuilderContext();
  const chosen = clients.find(({ id }) => id === draft.clientId);
  return (
    <CheckedField name={fieldKey.client}>
      {({ id, "aria-invalid": isInvalid, "aria-describedby": describedBy }) => (
        <Combobox
          id={id}
          options={clients.map((client) => ({ value: client.id, label: client.name }))}
          placeholder={chosen?.name ?? t("forms.builder.chooseClient")}
          label={
            chosen
              ? t("forms.builder.clientChosen", { name: chosen.name })
              : t("forms.builder.chooseClient")
          }
          searchPlaceholder={t("forms.builder.searchClients")}
          emptyText={t("forms.builder.noClients")}
          onOpenChange={(open) => !open && visit(fieldKey.client)}
          onSelect={({ value }) => update({ ...draft, clientId: value })}
          describedBy={describedBy}
          invalid={isInvalid}
          required
          className={chosen ? "font-bold text-ink" : undefined}
        />
      )}
    </CheckedField>
  );
}

interface LabelledProps {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}

function Labelled({ label, htmlFor, hint, children }: LabelledProps) {
  return (
    <div className="grid gap-2">
      <label htmlFor={htmlFor} className={`flex items-baseline gap-2 ${FIELD_LABEL}`}>
        {label}
        {hint && <span className="text-xs font-normal text-ink-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
