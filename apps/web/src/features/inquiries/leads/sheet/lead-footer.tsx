import type { LeadDetail } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { Button, buttonVariants } from "@/shared/ui/button";
import { DeleteLeadDialog } from "./delete-lead-dialog";
import { MakeClientDialog } from "./make-client-dialog";

/** Delete for managers; Make client for who works the lead and may add clients, or the client it became. */
export function LeadFooter({ lead, onDeleted }: { lead: LeadDetail; onDeleted: () => void }) {
  const { t } = useTranslation();
  const can = useCan();
  const [deleting, setDeleting] = useState(false);
  const [inviting, setInviting] = useState(false);
  const makesClients = lead.can.work && can("clients.approve");
  if (!lead.can.delete && !lead.client && !makesClients) return null;
  return (
    <footer className="flex items-center justify-between gap-2 border-t border-line px-5 py-3.5">
      {lead.can.delete ? (
        <Button variant="ghost" className="text-danger" onClick={() => setDeleting(true)}>
          <Trash2 aria-hidden />
          {t("inquiries.lead.delete")}
        </Button>
      ) : (
        <span />
      )}
      {lead.client ? (
        <Link
          to="/clients/$id"
          params={{ id: lead.client.id }}
          className={buttonVariants({ variant: "secondary" })}
        >
          <ExternalLink aria-hidden className="rtl:-scale-x-100" />
          {t("inquiries.lead.openClient")}
        </Link>
      ) : (
        makesClients && (
          <Button onClick={() => setInviting(true)}>
            <UserPlus aria-hidden />
            {t("inquiries.lead.makeClient")}
          </Button>
        )
      )}
      <DeleteLeadDialog
        lead={lead}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={onDeleted}
      />
      <MakeClientDialog lead={lead} open={inviting} onOpenChange={setInviting} />
    </footer>
  );
}
