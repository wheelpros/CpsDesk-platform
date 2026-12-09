import type { InquirySummary } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import {
  Copy,
  CopyPlus,
  EllipsisVertical,
  ExternalLink,
  Eye,
  Lock,
  LockOpen,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { DeleteInquiryDialog } from "../common/delete-inquiry-dialog";
import { publicLinkOf } from "../common/public-link";
import { useCopyLink } from "../common/use-copy-link";
import { useInquiryActions } from "../common/use-inquiry-actions";

/** View, the link, and for managers Edit, Duplicate, Close or Reopen, and Delete. */
export function InquiryRowMenu({ inquiry }: { inquiry: InquirySummary }) {
  const { t } = useTranslation();
  const manages = useCan()("inquiries.write");
  const copyLink = useCopyLink();
  const actions = useInquiryActions();
  const [deleting, setDeleting] = useState(false);
  const isOpen = inquiry.status === "open";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("inquiries.actionsFor", { name: inquiry.title })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem asChild>
            <Link to="/inquiries/$id" params={{ id: inquiry.id }}>
              <Eye aria-hidden />
              {t("inquiries.action.view")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void copyLink(inquiry.slug)}>
            <Copy aria-hidden />
            {t("inquiries.action.copyLink")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={publicLinkOf(inquiry.slug)} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden className="rtl:-scale-x-100" />
              {t("inquiries.action.openForm")}
            </a>
          </DropdownMenuItem>
          {manages && (
            <>
              <DropdownMenuItem asChild>
                <Link to="/inquiries/$id/edit" params={{ id: inquiry.id }}>
                  <Pencil aria-hidden />
                  {t("inquiries.action.edit")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => actions.duplicate(inquiry.id)}>
                <CopyPlus aria-hidden />
                {t("inquiries.action.duplicate")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => actions.toggle(inquiry)}>
                {isOpen ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
                {t(isOpen ? "inquiries.action.close" : "inquiries.action.reopen")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="danger" onSelect={() => setDeleting(true)}>
                <Trash2 aria-hidden />
                {t("inquiries.delete.action")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteInquiryDialog inquiry={inquiry} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}
