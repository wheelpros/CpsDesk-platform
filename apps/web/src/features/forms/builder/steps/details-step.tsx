import {
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_TITLE_MAX_LENGTH,
  type FormClients,
} from "@cpsdesk/contracts";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Combobox } from "@/shared/ui/combobox";
import { LineInput, LineTextarea } from "@/features/forms/common/line-field";
import { useBuilderContext } from "../builder-context";
import { CheckedField } from "../checks/checked-field";
import { fieldId, fieldKey } from "../checks/checks";
import { PAPER } from "../paper";

interface DetailsStepProps {
  clients: FormClients["items"];
  /** Set once the client has been able to see the form: it stays theirs. */
  lockedClient?: string;
}

/** Who the form is for, what it is called, and why it is asked. */
export function DetailsStep({ clients, lockedClient }: DetailsStepProps) {
  const { t } = useTranslation();
  const { draft, update } = useBuilderContext();
  const messageId = useId();
  return (
    <article className={cn(PAPER, "grid gap-6 tablet:p-10")}>
      <Labelled label={t("forms.builder.client")} htmlFor={fieldId(fieldKey.client)}>
        {lockedClient ? (
          <p className="text-[17px] font-bold">
            <bdi>{lockedClient}</bdi>
          </p>
        ) : (
          <ClientField clients={clients} />
        )}
      </Labelled>
      <Labelled label={t("forms.builder.name")} htmlFor={fieldId(fieldKey.title)}>
        <CheckedField name={fieldKey.title}>
          {(control) => (
            <LineInput
              {...control}
              value={draft.title}
              maxLength={FORM_TITLE_MAX_LENGTH}
              placeholder={t("forms.builder.namePlaceholder")}
              onChange={(event) => update({ ...draft, title: event.target.value })}
              className="min-h-11.5 text-[17px] font-bold tablet:text-xl"
            />
          )}
        </CheckedField>
      </Labelled>
      <Labelled
        label={t("forms.builder.message")}
        htmlFor={messageId}
        hint={t("forms.question.optional")}
      >
        <LineTextarea
          id={messageId}
          rows={3}
          value={draft.description}
          maxLength={FORM_DESCRIPTION_MAX_LENGTH}
          placeholder={t("forms.builder.messagePlaceholder")}
          onChange={(event) => update({ ...draft, description: event.target.value })}
          className="min-h-27 text-base"
        />
      </Labelled>
    </article>
  );
}

function ClientField({ clients }: { clients: FormClients["items"] }) {
  const { t } = useTranslation();
  const { draft, update, visit } = useBuilderContext();
  const chosen = clients.find(({ id }) => id === draft.clientId);
  return (
    <CheckedField name={fieldKey.client}>
      {({ id, "aria-invalid": isInvalid }) => (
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
          className={cn(
            "h-12 text-base tablet:h-11 tablet:text-sm",
            chosen && "font-bold text-ink",
            isInvalid && "border-danger",
          )}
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
      <label htmlFor={htmlFor} className="flex items-baseline gap-2 text-sm font-bold">
        {label}
        {hint && <span className="text-[13px] font-normal text-ink-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
