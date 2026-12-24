import type { Meeting } from "@cpsdesk/contracts";
import { MEETING_NOTES_MAX_LENGTH, MEETING_TOPIC_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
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
import { useCloseGuard } from "@/shared/ui/use-close-guard";
import { meetingError } from "../meeting-errors";
import { useMeetingRequest } from "./use-meeting-request";

interface RequestMeetingDialogProps {
  open: boolean;
  restoreFocus: () => void;
  onOpenChange: (open: boolean) => void;
  /** The client's own pending request, when editing it. */
  meeting?: Meeting | null;
}

/** A client asks the team to meet, or rewords a request still waiting. The team sets the time. */
export function RequestMeetingDialog({
  open,
  onOpenChange,
  restoreFocus,
  meeting = null,
}: RequestMeetingDialogProps) {
  const { t } = useTranslation();
  const { draft, isChanged, topicError, change, changeOpen, submit, pending, error } =
    useMeetingRequest(open, meeting, onOpenChange);
  const guard = useCloseGuard({ changed: isChanged, close: () => changeOpen(false) });

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? changeOpen(true) : guard.requestClose())}>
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
          <FormField label={t("meetings.topic")} error={topicError}>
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
            <Button type="button" variant="secondary" onClick={guard.requestClose}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {t(meeting ? "meetings.form.save" : "meetings.requestForm.send")}
            </Button>
          </DialogFooter>
        </form>
        {guard.question}
      </DialogContent>
    </Dialog>
  );
}
