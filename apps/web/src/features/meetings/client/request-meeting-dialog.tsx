import type { Meeting } from "@cpsdesk/contracts";
import { MEETING_NOTES_MAX_LENGTH, MEETING_TOPIC_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { today } from "@/shared/calendar/calendar-grid";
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
import { Textarea } from "@/shared/ui/textarea";
import { DurationSelect } from "../pickers/duration-select";
import { meetingError } from "../meeting-errors";
import { useMeetingRequest } from "./use-meeting-request";
import { SlotPicker } from "../pickers/slot-picker";

interface RequestMeetingDialogProps {
  open: boolean;
  restoreFocus: () => void;
  onOpenChange: (open: boolean) => void;
  /** The client's own pending request, when editing it. */
  meeting?: Meeting | null;
}

/** A client asks for one of the team's open times, or changes a request still waiting. */
export function RequestMeetingDialog({
  open,
  onOpenChange,
  restoreFocus,
  meeting = null,
}: RequestMeetingDialogProps) {
  const { t } = useTranslation();
  const { draft, errors, times, change, changeOpen, submit, pending, error } = useMeetingRequest(
    open,
    meeting,
    onOpenChange,
  );

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent
        closeLabel={t("shared.close")}
        className="max-h-[90dvh] overflow-y-auto"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {t(meeting ? "meetings.requestForm.editTitle" : "meetings.requestForm.title")}
          </DialogTitle>
          <DialogDescription>{t("meetings.requestForm.description")}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit}>
          <FormField label={t("meetings.topic")} error={errors.topic}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={MEETING_TOPIC_MAX_LENGTH}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                value={draft.topic}
                onChange={(event) => change("topic", event.target.value)}
              />
            )}
          </FormField>
          <FormField label={t("meetings.duration")}>
            {({ id }) => (
              <DurationSelect
                id={id}
                value={draft.duration}
                onChange={(duration) => change("duration", duration)}
              />
            )}
          </FormField>
          <SlotPicker
            day={draft.day}
            onDay={(day) => change("day", day)}
            min={today()}
            times={times.data}
            loading={times.isFetching}
            value={draft.startsAt}
            onChange={(startsAt) => change("startsAt", startsAt)}
            invalid={Boolean(errors.startsAt)}
          />
          {errors.startsAt && <p className="-mt-2 text-[13px] text-danger">{errors.startsAt}</p>}
          <FormField label={t("meetings.notes")}>
            {({ id }) => (
              <Textarea
                id={id}
                dir="auto"
                rows={3}
                maxLength={MEETING_NOTES_MAX_LENGTH}
                value={draft.notes}
                onChange={(event) => change("notes", event.target.value)}
              />
            )}
          </FormField>
          {error && (
            <p role="alert" className="text-[13px] text-danger">
              {meetingError(error, t)}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => changeOpen(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {t(meeting ? "meetings.form.save" : "meetings.requestForm.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
