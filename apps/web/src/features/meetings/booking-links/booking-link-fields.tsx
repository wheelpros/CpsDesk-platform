import { BOOKING_WINDOW_DAYS } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { ClientPicker } from "../pickers/client-picker";
import { MemberField } from "../pickers/member-field";
import { DurationSelect } from "../pickers/duration-select";
import type { BookingLinkDraft, WindowDays } from "./booking-link-draft";

export type SetDraftField = <K extends keyof BookingLinkDraft>(
  key: K,
  value: BookingLinkDraft[K],
) => void;

interface FieldsProps {
  draft: BookingLinkDraft;
  set: SetDraftField;
}

/** Who gets the link: one of the agency's clients, or a guest by name and email. */
export function BookingLinkAttendeeFields({
  draft,
  set,
  errorOf,
}: FieldsProps & { errorOf: (key: keyof BookingLinkDraft) => string | undefined }) {
  const { t } = useTranslation();
  return (
    <>
      <ChoiceCards
        legend={t("meetings.form.attendee")}
        value={draft.kind}
        onChange={(kind) => set("kind", kind)}
        choices={[
          { value: "client", label: t("meetings.form.client") },
          { value: "guest", label: t("meetings.form.guest") },
        ]}
      />
      {draft.kind === "client" ? (
        <>
          <FormField label={t("meetings.form.client")} error={errorOf("client")}>
            {({ id }) => (
              <ClientPicker
                id={id}
                picked={draft.client}
                onPick={(client) => {
                  set("client", client);
                  set("member", null);
                }}
              />
            )}
          </FormField>
          {draft.client && (
            <MemberField
              clientId={draft.client.id}
              picked={draft.member}
              onPick={(member) => set("member", member)}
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
                maxLength={150}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                value={draft.guestName}
                onChange={(event) => set("guestName", event.target.value)}
              />
            )}
          </FormField>
          <FormField label={t("meetings.form.guestEmail")} error={errorOf("guestEmail")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                type="email"
                dir="ltr"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                value={draft.guestEmail}
                onChange={(event) => set("guestEmail", event.target.value)}
              />
            )}
          </FormField>
        </div>
      )}
    </>
  );
}

/** How long the meeting runs, and how many days ahead the guest may pick from. */
export function BookingLinkTimingFields({ draft, set }: FieldsProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 tablet:grid-cols-2">
      <FormField label={t("meetings.duration")}>
        {({ id }) => (
          <DurationSelect id={id} value={draft.duration} onChange={(d) => set("duration", d)} />
        )}
      </FormField>
      <FormField label={t("meetings.link.window")}>
        {({ id }) => (
          <Select
            value={String(draft.windowDays)}
            onValueChange={(next) => set("windowDays", Number(next) as WindowDays)}
          >
            <SelectTrigger id={id}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BOOKING_WINDOW_DAYS.map((days) => (
                <SelectItem key={days} value={String(days)}>
                  {t("meetings.daysN", { count: days })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </FormField>
    </div>
  );
}
