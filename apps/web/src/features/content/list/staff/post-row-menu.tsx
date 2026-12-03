import type { ContentCard } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { DeletePostDialog } from "../../details/delete-post-dialog";

/** Edit and Delete, each only when the viewer may. No menu at all when they may neither. */
export function PostRowMenu({ post }: { post: ContentCard }) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  const can = post.can;
  if (!can || (!can.edit && !can.manage)) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("content.actionsFor", { name: post.title })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {can.edit && (
            <DropdownMenuItem asChild>
              <Link to="/content/$id/edit" params={{ id: post.id }}>
                <Pencil aria-hidden />
                {t("content.details.edit")}
              </Link>
            </DropdownMenuItem>
          )}
          {can.manage && (
            <DropdownMenuItem variant="danger" onSelect={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              {t("content.delete.action")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <DeletePostDialog post={post} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}
