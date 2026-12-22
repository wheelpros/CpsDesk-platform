import { zodResolver } from "@hookform/resolvers/zod";
import type { Meeting } from "@cpsdesk/contracts";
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
import { MeetingAttendeeFields } from "./meeting-attendee-fields";
import { isClash, meetingError } from "../meeting-errors";
import {
  blankMeeting,
  meetingForm,
  meetingValuesOf,
  type MeetingFormValues,
} from "./meeting-form-schema";
import { MemberField } from "../pickers/member-field";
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
  /** The meeting being edited; a new one otherwise. */
  meeting?: Meeting | null;
  /** When a new one starts, if that was chosen already. */
  start?: MeetingStart | null;
}

/**
 * Staff book a meeting outright or send it to someone at a client to confirm.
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
  const editing = meeting !== null;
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
      const key = editing ? "saved" : input.mode === "direct" ? "booked" : "proposed";
      toast.success(t(`meetings.toast.${key}`, { topic: isolate(input.topic) }));
      onOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
    },
  });

  const errorOf = useFormError(values);
  const submit = (force: boolean) => values.handleSubmit((input) => save.mutate({ input, force }));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) save.reset();
      }}
    >
      <DialogContent closeLabel={t("shared.close")} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t(editing ? "meetings.form.titleEdit" : "meetings.form.titleNew")}
          </DialogTitle>
          <DialogDescription>{t("meetings.form.description")}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit(false)}>
          {!editing && <MeetingAttendeeFields values={values} />}
          {meeting?.attendee.kind === "client" && (
            <MemberField
              clientId={meeting.attendee.id}
              picked={values.watch("member")}
              onPick={(member) => values.setValue("member", member)}
            />
          )}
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
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {t(
                editing
                  ? "meetings.form.save"
                  : values.watch("mode") === "direct"
                    ? "meetings.form.book"
                    : "meetings.form.send",
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
