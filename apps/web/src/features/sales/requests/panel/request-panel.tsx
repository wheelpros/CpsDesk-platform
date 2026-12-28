import type { DemoRequest } from "@cpsdesk/contracts";
import { Mail, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";
import { useCloseGuard } from "@/shared/ui/use-close-guard";
import { useMomentLabel } from "../../common/moment-label";
import { CreateDemo } from "../../demos/create/create-demo";
import { NextStep } from "../next-step";
import { DeleteRequestDialog } from "./delete-request-dialog";
import { RequestFacts } from "./request-facts";
import { RequestNote } from "./request-note";
import { RequestStatusPicker } from "./request-status-picker";

interface RequestPanelProps {
  request: DemoRequest;
  /** With the request as the server now holds it. */
  onChange: (request: DemoRequest) => void;
  onClose: () => void;
}

/** One request over the list: what they wrote, how far the desk is, and a note about it. */
export function RequestPanel({ request, onChange, onClose }: RequestPanelProps) {
  const { t } = useTranslation();
  const received = useMomentLabel();
  const [note, setNote] = useState(request.note ?? "");
  const [isDeleting, setDeleting] = useState(false);
  const [isAnswering, setAnswering] = useState(false);
  const isNoteChanged = note.trim() !== (request.note ?? "");
  const { requestClose, question } = useCloseGuard({ changed: isNoteChanged, close: onClose });

  return (
    <Sheet open onOpenChange={(open) => !open && requestClose()}>
      <SheetContent
        side="end"
        aria-describedby={undefined}
        className="w-full overflow-y-auto tablet:inset-y-4 tablet:end-4 tablet:w-125 tablet:rounded-card"
      >
        <div className="grid flex-1 content-start gap-6 p-5 tablet:p-7">
          <header className="flex items-start justify-between gap-4">
            <div className="grid min-w-0 gap-1 wrap-anywhere">
              <SheetTitle className="text-2xl leading-tight font-semibold text-brand">
                <bdi>{request.name}</bdi>
              </SheetTitle>
              <p className="text-ink-muted">
                <bdi>{request.company}</bdi>
                {" · "}
                {received(request.receivedAt)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={requestClose}
              aria-label={t("shared.close")}
            >
              <X className="size-5!" aria-hidden />
            </Button>
          </header>
          <RequestStatusPicker request={request} onChange={onChange} />
          <RequestFacts request={request} />
          <RequestNote
            requestId={request.id}
            note={note}
            setNote={setNote}
            isChanged={isNoteChanged}
            onSaved={onChange}
          />
        </div>
        <footer className="flex flex-wrap items-center gap-2.5 px-5 pb-5 tablet:px-7 tablet:pb-7">
          <NextStep request={request} onCreate={() => setAnswering(true)} />
          <a href={`mailto:${request.email}`} className={buttonVariants({ variant: "secondary" })}>
            <Mail aria-hidden />
            {t("sales.requests.write")}
          </a>
          <Button variant="ghost" className="ms-auto text-danger" onClick={() => setDeleting(true)}>
            {t("sales.requests.delete.action")}
          </Button>
        </footer>
        {question}
        {isAnswering && (
          <CreateDemo request={request} onSent={onChange} onClose={() => setAnswering(false)} />
        )}
        {isDeleting && (
          <DeleteRequestDialog
            request={request}
            onClose={() => setDeleting(false)}
            onDeleted={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
