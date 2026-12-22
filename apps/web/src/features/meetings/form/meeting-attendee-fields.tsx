import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { ClientPicker } from "../pickers/client-picker";
import { MemberField } from "../pickers/member-field";
import type { MeetingFormValues } from "./meeting-form-schema";
import { useFormError } from "./use-form-error";

/** Who the meeting is with, and whether it's booked outright or sent to confirm. */
export function MeetingAttendeeFields({ values }: { values: UseFormReturn<MeetingFormValues> }) {
  const { t } = useTranslation();
  const errorOf = useFormError(values);
  const kind = values.watch("kind");
  const client = values.watch("client");
  const member = values.watch("member");
  return (
    <>
      <Controller
        control={values.control}
        name="kind"
        render={({ field }) => (
          <ChoiceCards
            legend={t("meetings.form.attendee")}
            value={field.value}
            onChange={(next) => {
              field.onChange(next);
              if (next === "guest") values.setValue("mode", "direct");
            }}
            choices={[
              { value: "client", label: t("meetings.form.client") },
              { value: "guest", label: t("meetings.form.guest") },
            ]}
          />
        )}
      />
      {kind === "client" ? (
        <>
          <Controller
            control={values.control}
            name="client"
            render={({ field }) => (
              <FormField label={t("meetings.form.client")} error={errorOf("client")}>
                {({ id }) => (
                  <ClientPicker
                    id={id}
                    picked={field.value}
                    onPick={(client) => {
                      field.onChange(client);
                      values.setValue("member", null);
                      values.clearErrors("client");
                    }}
                  />
                )}
              </FormField>
            )}
          />
          {client && (
            <MemberField
              clientId={client.id}
              picked={member}
              onPick={(next) => values.setValue("member", next)}
              ownerByDefault
            />
          )}
        </>
      ) : (
        <div className="grid gap-4 tablet:grid-cols-2">
          <FormField label={t("meetings.form.guestName")} error={errorOf("guestName")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                autoComplete="off"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...values.register("guestName")}
              />
            )}
          </FormField>
          <FormField label={t("meetings.form.guestEmail")} error={errorOf("guestEmail")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="email"
                dir="ltr"
                autoComplete="off"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...values.register("guestEmail")}
              />
            )}
          </FormField>
        </div>
      )}
      <Controller
        control={values.control}
        name="mode"
        render={({ field }) => (
          <ChoiceCards
            legend={t("meetings.form.mode")}
            value={field.value}
            onChange={field.onChange}
            choices={[
              {
                value: "direct",
                label: t("meetings.form.direct"),
                hint: t("meetings.form.directHint"),
              },
              {
                value: "proposal",
                label: t("meetings.form.proposal"),
                hint: t("meetings.form.proposalHint"),
                disabled: kind === "guest",
              },
            ]}
          />
        )}
      />
    </>
  );
}
