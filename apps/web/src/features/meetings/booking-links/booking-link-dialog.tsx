import { MEETING_NOTES_MAX_LENGTH, MEETING_TOPIC_MAX_LENGTH } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { useCloseGuard } from "@/shared/ui/use-close-guard";
import { meetingError } from "../meeting-errors";
import { staffMeetingsApi } from "../meetings-api";
import { bookingRequestsQuery, MEETINGS } from "../meetings-queries";
import {
  blankDraft,
  checkDraft,
  type BookingLinkDraft,
  type BookingLinkErrors,
} from "./booking-link-draft";
import {
  BookingLinkAttendeeFields,
  BookingLinkTimingFields,
  type SetDraftField,
} from "./booking-link-fields";

/** Staff send someone at a client or a guest a link to pick one of their open times. */
export function BookingLinkDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<BookingLinkDraft>(blankDraft);
  const [errors, setErrors] = useState<BookingLinkErrors>({});
  useEffect(() => {
    if (open) {
      setDraft(blankDraft);
      setErrors({});
    }
  }, [open]);
  const set: SetDraftField = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const send = useMutation({
    mutationFn: () =>
      staffMeetingsApi.sendBookingRequest({
        attendee:
          draft.kind === "client"
            ? {
                kind: "client",
                clientAccountId: draft.client!.id,
                memberId: draft.member?.id ?? null,
              }
            : { kind: "guest", name: draft.guestName.trim(), email: draft.guestEmail.trim() },
        topic: draft.topic.trim(),
        notes: draft.notes.trim() || null,
        durationMinutes: draft.duration,
        windowDays: draft.windowDays,
      }),
    onSuccess: (requests) => {
      queryClient.setQueryData(bookingRequestsQuery.queryKey, requests);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
      const to =
        draft.kind === "client" ? (draft.member ?? draft.client!).name : draft.guestEmail.trim();
      toast.success(t("meetings.toast.linkSent", { email: isolate(to) }));
      onOpenChange(false);
    },
  });
  const close = () => {
    onOpenChange(false);
    send.reset();
  };
  const guard = useCloseGuard({ changed: draft !== blankDraft, close });
  const errorOf = (key: keyof BookingLinkDraft) => (errors[key] ? t(errors[key]) : undefined);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = checkDraft(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) send.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : guard.requestClose())}>
      <DialogContent closeLabel={t("shared.close")} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("meetings.link.title")}</DialogTitle>
          <DialogDescription>{t("meetings.link.description")}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit}>
          <BookingLinkAttendeeFields draft={draft} set={set} errorOf={errorOf} />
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
          <BookingLinkTimingFields draft={draft} set={set} />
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
            <Button type="button" variant="secondary" onClick={guard.requestClose}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={send.isPending} aria-busy={send.isPending}>
              {t("meetings.link.send")}
            </Button>
          </DialogFooter>
        </form>
        {guard.question}
      </DialogContent>
    </Dialog>
  );
}
