import { LEAD_NOTE_MAX_LENGTH, type LeadDetail } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { inquiriesApi } from "../../inquiries-api";
import { LeadSection } from "./lead-section";
import { useLeadUpdate } from "./use-lead-update";

/** What was said and done with the lead, oldest first; who works it adds to it. */
export function LeadNotes({ lead }: { lead: LeadDetail }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <LeadSection title={t("inquiries.lead.notes")}>
      {lead.notes.length === 0 && !lead.can.work && (
        <p className="text-ink-muted">{t("inquiries.lead.noNotes")}</p>
      )}
      <ol className="grid gap-2.5">
        {lead.notes.map((note) => (
          <li key={note.id} className="grid gap-1 rounded-control bg-canvas px-3.5 py-2.5">
            <span className="text-xs text-ink-muted">
              <bdi>{note.authorName}</bdi> · {formatDate(note.createdAt)}
            </span>
            <p className="whitespace-pre-line">
              <bdi>{note.body}</bdi>
            </p>
          </li>
        ))}
      </ol>
      {lead.can.work && <NoteForm leadId={lead.id} />}
    </LeadSection>
  );
}

function NoteForm({ leadId }: { leadId: string }) {
  const { t } = useTranslation();
  const [body, setBody] = useState("");
  const updated = useLeadUpdate();
  const add = useMutation({
    mutationFn: () => inquiriesApi.addNote(leadId, body.trim()),
    onSuccess: async (lead) => {
      setBody("");
      toast.success(t("inquiries.lead.noteAdded"));
      await updated(lead);
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (body.trim()) add.mutate();
      }}
    >
      <Textarea
        dir="auto"
        rows={2}
        value={body}
        maxLength={LEAD_NOTE_MAX_LENGTH}
        onChange={(event) => setBody(event.target.value)}
        placeholder={t("inquiries.lead.notePlaceholder")}
        aria-label={t("inquiries.lead.newNote")}
        className="min-h-18"
      />
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        disabled={!body.trim() || add.isPending}
        aria-busy={add.isPending}
        className="justify-self-start"
      >
        {t("inquiries.lead.addNote")}
      </Button>
    </form>
  );
}
