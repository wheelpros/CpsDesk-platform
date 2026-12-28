import type { StaffPost } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { mayOpenForm } from "@/features/work-form/own-part/may-open-form";
import { Button, buttonVariants } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export function EditPostLink({ post, className }: { post: StaffPost; className?: string }) {
  const { t } = useTranslation();
  return (
    <Link to="/content/$id/edit" params={{ id: post.id }} className={buttonVariants({ className })}>
      <Pencil aria-hidden />
      {t("content.details.edit")}
    </Link>
  );
}

interface PostMenuProps {
  post: StaffPost;
  onDelete: () => void;
  /** Edit is in the menu where there's no room for its own button. */
  withEdit: boolean;
}

/** Rarer actions behind ⋮: Delete, and Edit too on a phone. Nothing when the viewer may do neither. */
export function PostMenu({ post, onDelete, withEdit }: PostMenuProps) {
  const { t } = useTranslation();
  const canEdit = withEdit && mayOpenForm(post.can);
  if (!post.can.manage && !canEdit) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className="size-11"
          aria-label={t("content.actionsFor", { name: post.title })}
        >
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {canEdit && (
          <DropdownMenuItem asChild>
            <Link to="/content/$id/edit" params={{ id: post.id }}>
              <Pencil aria-hidden />
              {t("content.details.edit")}
            </Link>
          </DropdownMenuItem>
        )}
        {post.can.manage && (
          <DropdownMenuItem variant="danger" onSelect={onDelete}>
            <Trash2 aria-hidden />
            {t("content.delete.action")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A phone's Edit button, held at the bottom of the screen like the phase page's. */
export function PhoneEditBar({ post }: { post: StaffPost }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-dialog">
      <EditPostLink post={post} className="h-11 w-full" />
    </div>
  );
}
