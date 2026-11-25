import {
  BOOKING_WINDOW_DAYS,
  MEETING_NOTES_MAX_LENGTH,
  MEETING_TOPIC_MAX_LENGTH,
} from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { emailField } from "@/features/auth/fields";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { ClientPicker } from "../pickers/client-picker";
import { DurationSelect, type Duration } from "../pickers/duration-select";
import { meetingError } from "../meeting-errors";
import { staffMeetingsApi } from "../meetings-api";
import { bookingRequestsQuery, MEETINGS } from "../meetings-queries";

type WindowDays = (typeof BOOKING_WINDOW_DAYS)[number];

interface Draft {
  kind: "client" | "guest";
  client: { id: string; name: string } | null;
  guestName: string;
  guestEmail: string;
  topic: string;
  notes: string;
  duration: Duration;
  windowDays: WindowDays;
}

const blank: Draft = {
  kind: "client",
  client: null,
  guestName: "",
  guestEmail: "",
  topic: "",
  notes: "",
  duration: 30,
  windowDays: 14,
};

type Errors = Partial<Record<keyof Draft, string>>;

function check(draft: Draft): Errors {
  const errors: Errors = {};
  if (draft.kind === "client" && !draft.client) errors.client = "meetings.form.clientRequired";
  if (draft.kind === "guest") {
    if (!draft.guestName.trim()) errors.guestName = "meetings.form.nameRequired";
    const email = emailField.safeParse(draft.guestEmail);
    if (!email.success) errors.guestEmail = email.error.issues[0]!.message;
  }
  if (!draft.topic.trim()) errors.topic = "meetings.form.topicRequired";
  return errors;
}

/** Staff send a client's owner or a guest a link to pick one of their open times. */
export function BookingLinkDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft>(blank);
  const [errors, setErrors] = useState<Errors>({});
  useEffect(() => {
    if (open) {
      setDraft(blank);
      setErrors({});
    }
  }, [open]);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const send = useMutation({
    mutationFn: () =>
      staffMeetingsApi.sendBookingRequest({
        attendee:
          draft.kind === "client"
            ? { kind: "client", clientAccountId: draft.client!.id }
            : { kind: "guest", name: draft.guestName.trim(), email: draft.guestEmail.trim() },
        topic: draft.topic.trim(),
        notes: draft.notes.trim() || null,
        durationMinutes: draft.duration,
        windowDays: draft.windowDays,
      }),
    onSuccess: (requests) => {
      queryClient.setQueryData(bookingRequestsQuery.queryKey, requests);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
      const to = draft.kind === "client" ? draft.client!.name : draft.guestEmail.trim();
      toast.success(t("meetings.toast.linkSent", { email: isolate(to) }));
      onOpenChange(false);
    },
  });
  const errorOf = (key: keyof Draft) => (errors[key] ? t(errors[key]) : undefined);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = check(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) send.mutate();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) send.reset();
      }}
    >
      <DialogContent closeLabel={t("shared.close")} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("meetings.link.title")}</DialogTitle>
          <DialogDescription>{t("meetings.link.description")}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit}>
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
            <FormField label={t("meetings.form.client")} error={errorOf("client")}>
              {({ id }) => (
                <ClientPicker
                  id={id}
                  picked={draft.client}
                  onPick={(client) => set("client", client)}
                />
              )}
            </FormField>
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
          <FormField label={t("meetings.topic")} error={errorOf("topic")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={MEETING_TOPIC_MAX_LENGTH}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                value={draft.topic}
                onChange={(event) => set("topic", event.target.value)}
              />
            )}
          </FormField>
          <div className="grid gap-4 tablet:grid-cols-2">
            <FormField label={t("meetings.duration")}>
              {({ id }) => (
                <DurationSelect
                  id={id}
                  value={draft.duration}
                  onChange={(d) => set("duration", d)}
                />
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
          <FormField label={t("meetings.notes")}>
            {({ id }) => (
              <Textarea
                id={id}
                dir="auto"
                rows={3}
                maxLength={MEETING_NOTES_MAX_LENGTH}
                value={draft.notes}
                onChange={(event) => set("notes", event.target.value)}
              />
            )}
          </FormField>
          {send.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {meetingError(send.error, t)}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={send.isPending} aria-busy={send.isPending}>
              {t("meetings.link.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
