import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import type { MeetingFormValues } from "./meeting-form-schema";

interface MeetingModeFieldProps {
  values: UseFormReturn<MeetingFormValues>;
  /** Answering a client's request, where asking them back comes first. */
  answering?: boolean;
}

/** Whether a meeting is booked outright or sent to confirm; a guest can't be asked. */
export function MeetingModeField({ values, answering = false }: MeetingModeFieldProps) {
  const { t } = useTranslation();
  const direct = {
    value: "direct" as const,
    label: t(answering ? "meetings.form.bookNow" : "meetings.form.direct"),
    hint: t("meetings.form.directHint"),
  };
  const proposal = {
    value: "proposal" as const,
    label: t(answering ? "meetings.form.askClient" : "meetings.form.proposal"),
    hint: t("meetings.form.proposalHint"),
    disabled: values.watch("kind") === "guest",
  };
  return (
    <Controller
      control={values.control}
      name="mode"
      render={({ field }) => (
        <ChoiceCards
          legend={t("meetings.form.mode")}
          value={field.value}
          onChange={field.onChange}
          choices={answering ? [proposal, direct] : [direct, proposal]}
        />
      )}
    />
  );
}
