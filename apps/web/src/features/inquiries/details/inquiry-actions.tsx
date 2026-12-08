import type { InquiryDetail } from "@cpsdesk/contracts";
import { Link, useNavigate } from "@tanstack/react-router";
import { Copy, CopyPlus, Lock, LockOpen, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";
import { DeleteInquiryDialog } from "../common/delete-inquiry-dialog";
import { useCopyLink } from "../common/use-copy-link";
import { useInquiryActions } from "../common/use-inquiry-actions";

/** Copy link for everyone; Close or Reopen, Duplicate, Delete and Edit for managers. */
export function InquiryActions({ inquiry }: { inquiry: InquiryDetail }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const copyLink = useCopyLink();
  const actions = useInquiryActions();
  const [deleting, setDeleting] = useState(false);
  const isOpen = inquiry.status === "open";
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => void copyLink(inquiry.slug)}>
        <Copy aria-hidden />
        {t("inquiries.action.copyLink")}
      </Button>
      {inquiry.canManage && (
        <>
          <Button
            variant="secondary"
            disabled={actions.pending}
            onClick={() => actions.toggle(inquiry)}
          >
            {isOpen ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
            {t(isOpen ? "inquiries.action.close" : "inquiries.action.reopen")}
          </Button>
          <Button
            variant="secondary"
            disabled={actions.pending}
            onClick={() => actions.duplicate(inquiry.id)}
          >
            <CopyPlus aria-hidden />
            {t("inquiries.action.duplicate")}
          </Button>
          <Button variant="ghost" className="text-danger" onClick={() => setDeleting(true)}>
            <Trash2 aria-hidden />
            {t("inquiries.delete.action")}
          </Button>
          <Link to="/inquiries/$id/edit" params={{ id: inquiry.id }} className={buttonVariants()}>
            <Pencil aria-hidden />
            {t("inquiries.action.edit")}
          </Link>
          <DeleteInquiryDialog
            inquiry={inquiry}
            open={deleting}
            onOpenChange={setDeleting}
            onDeleted={() => void navigate({ to: "/inquiries" })}
          />
        </>
      )}
    </div>
  );
}
