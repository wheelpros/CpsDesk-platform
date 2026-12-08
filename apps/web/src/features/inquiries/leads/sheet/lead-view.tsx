import type { LeadDetail } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SheetTitle } from "@/shared/ui/sheet";
import { LeadAnswers } from "./lead-answers";
import { LeadContact } from "./lead-contact";
import { LeadFooter } from "./lead-footer";
import { LeadNotes } from "./lead-notes";
import { LeadStatusSection } from "./lead-status-section";

/** The lead's contact, status, answers and notes, with what the viewer may do about it. */
export function LeadView({ lead, onClose }: { lead: LeadDetail; onClose: () => void }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <>
      <header className="flex items-start gap-3 border-b border-line px-5 py-4">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <SheetTitle className="text-lg font-extrabold">
            <bdi>{lead.name}</bdi>
          </SheetTitle>
          <p className="text-[13px] text-ink-muted">
            <bdi>{lead.inquiry.title}</bdi>
            {" · "}
            {t("inquiries.lead.submitted", { date: formatDate(lead.submittedAt) })}
          </p>
          {lead.source === "ai" && (
            <Badge variant="neutral" size="sm" className="justify-self-start">
              {t("inquiries.lead.viaAi")}
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("shared.close")}>
          <X aria-hidden />
        </Button>
      </header>
      <div className="grid flex-1 content-start gap-6 overflow-y-auto px-5 py-5">
        <LeadContact lead={lead} />
        <LeadStatusSection lead={lead} />
        <LeadAnswers lead={lead} />
        <LeadNotes lead={lead} />
      </div>
      <LeadFooter lead={lead} onDeleted={onClose} />
    </>
  );
}
