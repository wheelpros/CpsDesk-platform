import { zodResolver } from "@hookform/resolvers/zod";
import { hasTime, type Meeting } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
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
import { MeetingAttendeeFields } from "./meeting-attendee-fields";
import { isClash, meetingError } from "../meeting-errors";
import {
  blankMeeting,
  meetingForm,
  meetingValuesOf,
  type MeetingFormValues,
} from "./meeting-form-schema";
import { MemberField } from "../pickers/member-field";
import { MeetingModeField } from "./meeting-mode-field";
import { MeetingTimingFields } from "./meeting-timing-fields";
import { MEETINGS } from "../meetings-queries";
import { saveMeeting } from "./save-meeting";
import { useFormError } from "./use-form-error";

/** A day and time chosen on the calendar. */
export interface MeetingStart {
  date: string;
  time: string;
}

interface MeetingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The meeting being edited, or the request being given a time; a new one otherwise. */
  meeting?: Meeting | null;
  /** When a new one starts, if that was chosen already. */
  start?: MeetingStart | null;
}

const COPY = {
  new: { title: "meetings.form.titleNew", description: "meetings.form.description" },
  edit: { title: "meetings.form.titleEdit", description: "meetings.form.description" },
  time: { title: "meetings.form.titleTime", description: "meetings.form.timeDescription" },
} as const;

/**
 * Staff book a meeting outright or send it to someone at a client to confirm,
 * whether it's their own idea or a client's request waiting for a time.
 * When the time overlaps one of theirs, they're told and can book it anyway.
 */
export function MeetingFormDialog({
  open,
  onOpenChange,
  meeting = null,
  start = null,
}: MeetingFormDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const purpose = !meeting ? "new" : hasTime(meeting) ? "edit" : "time";
  const values = useForm<MeetingFormValues>({
    resolver: zodResolver(meetingForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: blankMeeting(),
  });
  useEffect(() => {
    if (open) values.reset(meeting ? meetingValuesOf(meeting) : { ...blankMeeting(), ...start });
  }, [open, meeting, start, values]);

  const save = useMutation({
    mutationFn: ({ input, force }: { input: MeetingFormValues; force: boolean }) =>
      saveMeeting(meeting, input, force),
    onSuccess: (_, { input }) => {
      const sent = input.mode === "direct" ? "booked" : "proposed";
      const key = purpose === "edit" ? "saved" : sent;
      toast.success(t(`meetings.toast.${key}`, { topic: isolate(input.topic) }));
      onOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
    },
  });

  const close = () => {
    onOpenChange(false);
    save.reset();
  };
  const guard = useCloseGuard({ changed: values.formState.isDirty, close });
  const errorOf = useFormError(values);
  const submit = (force: boolean) => values.handleSubmit((input) => save.mutate({ input, force }));

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : guard.requestClose())}>
      <DialogContent closeLabel={t("shared.close")} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t(COPY[purpose].title)}</DialogTitle>
          <DialogDescription>{t(COPY[purpose].description)}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit(false)}>
          {purpose === "new" && <MeetingAttendeeFields values={values} />}
          {purpose === "time" && (
            <p className="text-[13px]">
              <span className="font-bold text-ink-muted">{t("meetings.with")}: </span>
              <bdi>{meeting?.attendee.name}</bdi>
            </p>
          )}
          {meeting?.attendee.kind === "client" && (
            <MemberField
              clientId={meeting.attendee.id}
              picked={values.watch("member")}
              onPick={(member) => values.setValue("member", member)}
              ownerByDefault={purpose === "time"}
            />
          )}
          {purpose === "time" && <MeetingModeField values={values} answering />}
          <FormField label={t("meetings.topic")} error={errorOf("topic")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...values.register("topic")}
              />
            )}
          </FormField>
          <MeetingTimingFields values={values} />
          <FormField label={t("meetings.notes")} error={errorOf("notes")}>
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                dir="auto"
                rows={3}
                aria-describedby={describedBy}
                {...values.register("notes")}
              />
            )}
          </FormField>
          {save.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-[13px] text-danger">
              <span className="flex-1">{meetingError(save.error, t)}</span>
              {isClash(save.error) && (
                <Button type="button" variant="secondary" size="sm" onClick={submit(true)}>
                  {t("meetings.form.bookAnyway")}
                </Button>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={guard.requestClose}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {t(
                purpose === "edit"
                  ? "meetings.form.save"
                  : values.watch("mode") === "direct"
                    ? "meetings.form.book"
                    : "meetings.form.send",
              )}
            </Button>
          </DialogFooter>
        </form>
        {guard.question}
      </DialogContent>
    </Dialog>
  );
}
