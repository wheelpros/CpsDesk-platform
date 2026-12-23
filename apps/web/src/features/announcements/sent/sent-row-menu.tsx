import type { ManagedAnnouncement } from "@cpsdesk/contracts";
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
import { DeleteAnnouncementDialog } from "./delete-announcement-dialog";
import { EditAnnouncementDialog } from "./edit-announcement-dialog";

/** Edit, and Delete. */
export function SentRowMenu({ item }: { item: ManagedAnnouncement }) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const close = () => setDialog(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("announcements.sent.actionsFor", { title: item.title })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuItem onSelect={() => setDialog("edit")}>
            <Pencil aria-hidden />
            {t("announcements.sent.edit.action")}
          </DropdownMenuItem>
          <DropdownMenuItem variant="danger" onSelect={() => setDialog("delete")}>
            <Trash2 aria-hidden />
            {t("announcements.sent.delete.action")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === "edit" && <EditAnnouncementDialog announcement={item} onClose={close} />}
      {dialog === "delete" && <DeleteAnnouncementDialog announcement={item} onClose={close} />}
    </>
  );
}
