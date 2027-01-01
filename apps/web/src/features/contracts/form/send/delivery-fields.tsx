import {
  CONTRACT_MESSAGE_MAX_LENGTH,
  CONTRACT_REMINDERS,
  CONTRACT_SIGNER_NAME_MAX_LENGTH,
  type ContractSigners,
  type SendContract,
} from "@cpsdesk/contracts";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { OptionalTag } from "@/shared/ui/optional-tag";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { signersFor } from "./delivery";
import { PersonSelect } from "./person-select";
import type { DeliveryState } from "./use-delivery";

const NO_REMINDER = "none";

interface DeliveryFieldsProps {
  state: DeliveryState;
  signers: ContractSigners;
}

/** Who signs for each side, a word to go with it, and when to be reminded. */
export function DeliveryFields({ state, signers }: DeliveryFieldsProps) {
  const { t } = useTranslation();
  const { delivery, change, senderId, jobTitle, jobTitleField, isJobTitleMissing } = state;
  const { staff, client } = signersFor(delivery, signers, senderId);
  const signsNow = jobTitle !== null;
  return (
    <>
      <div className="grid gap-4 tablet:grid-cols-2">
        <PersonSelect
          label={t("contracts.form.send.staffSigner")}
          people={signers.staff}
          value={staff?.id}
          onChange={(staffSignerId) => change({ staffSignerId })}
          viewerId={senderId}
        />
        <PersonSelect
          label={t("contracts.form.send.clientSigner")}
          people={signers.client}
          value={client?.id}
          onChange={(clientSignerId) => change({ clientSignerId })}
          viewerId={senderId}
        />
      </div>
      {signsNow && (
        <FormField
          label={t("contracts.sign.jobTitle")}
          error={isJobTitleMissing ? t("contracts.form.writeThis") : undefined}
        >
          {({ id, describedBy, isInvalid }) => (
            <Input
              ref={jobTitleField}
              id={id}
              dir="auto"
              className="h-11"
              maxLength={CONTRACT_SIGNER_NAME_MAX_LENGTH}
              aria-required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              value={jobTitle}
              onChange={(event) => change({ jobTitle: event.target.value })}
            />
          )}
        </FormField>
      )}
      <FormField
        label={t("contracts.form.send.message")}
        help={t("contracts.form.send.messageHint")}
        aside={<OptionalTag />}
      >
        {({ id, describedBy, placeholder }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={3}
            maxLength={CONTRACT_MESSAGE_MAX_LENGTH}
            placeholder={placeholder}
            aria-describedby={describedBy}
            value={delivery.message}
            onChange={(event) => change({ message: event.target.value })}
          />
        )}
      </FormField>
      <ReminderSelect
        value={delivery.reminderDays}
        onChange={(reminderDays) => change({ reminderDays })}
      />
      <p className="flex items-start gap-2.5 rounded-control bg-field px-4 py-3 text-[13px]">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
        {t(signsNow ? "contracts.form.send.signsNow" : "contracts.form.send.signsLater")}
      </p>
    </>
  );
}

interface ReminderSelectProps {
  value: SendContract["reminderDays"];
  onChange: (days: SendContract["reminderDays"]) => void;
}

function ReminderSelect({ value, onChange }: ReminderSelectProps) {
  const { t } = useTranslation();
  return (
    <div className="max-w-85">
      <FormField label={t("contracts.form.send.reminder")}>
        {({ id }) => (
          <Select
            value={value === null ? NO_REMINDER : String(value)}
            onValueChange={(next) =>
              onChange(CONTRACT_REMINDERS.find((days) => String(days) === next) ?? null)
            }
          >
            <SelectTrigger id={id} className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONTRACT_REMINDERS.map((days) => (
                <SelectItem key={days} value={String(days)}>
                  {t("contracts.reminder.days", { count: days })}
                </SelectItem>
              ))}
              <SelectItem value={NO_REMINDER}>{t("contracts.reminder.none")}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </FormField>
    </div>
  );
}
