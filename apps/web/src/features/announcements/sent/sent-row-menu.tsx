import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { EllipsisVertical } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { ActionMenu } from "@/shared/ui/actions/action-menu";
import { Button } from "@/shared/ui/button";
import { DeleteAnnouncementDialog } from "./delete-announcement-dialog";
import { EditAnnouncementDialog } from "./edit/edit-announcement-dialog";
import { useSentActions, type SentTask } from "./use-sent-actions";

/** Edit, and Delete. */
export function SentRowMenu({ item }: { item: ManagedAnnouncement }) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const [task, setTask] = useState<SentTask | null>(null);
  const actions = useSentActions(setTask);
  const close = () => setTask(null);
  return (
    <>
      <ActionMenu
        title={item.title}
        actions={[actions.edit, actions.delete]}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            className={isPhone ? "size-11" : undefined}
            aria-label={t("announcements.sent.actionsFor", { title: item.title })}
          >
            <EllipsisVertical aria-hidden />
          </Button>
        }
      />
      {task === "edit" && <EditAnnouncementDialog id={item.id} onClose={close} />}
      {task === "delete" && <DeleteAnnouncementDialog announcement={item} onClose={close} />}
    </>
  );
}
