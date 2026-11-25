import { Link } from "@tanstack/react-router";
import type { StaffProjectRow } from "@cpsdesk/contracts";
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
import { DeleteProjectDialog } from "../dialogs/delete-project-dialog";

/** Edit and Delete, each only when the viewer may. No menu at all when they may neither. */
export function ProjectRowMenu({ row }: { row: StaffProjectRow }) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  if (!row.canEdit && !row.canDelete) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("projects.actionsFor", { name: row.title })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {row.canEdit && (
            <DropdownMenuItem asChild>
              <Link to="/projects/$id/edit" params={{ id: row.id }}>
                <Pencil aria-hidden />
                {t("projects.edit")}
              </Link>
            </DropdownMenuItem>
          )}
          {row.canDelete && (
            <DropdownMenuItem variant="danger" onSelect={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              {t("projects.delete")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteProjectDialog project={row} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}
