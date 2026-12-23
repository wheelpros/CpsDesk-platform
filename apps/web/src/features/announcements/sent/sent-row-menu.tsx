import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { DeleteAnnouncementDialog } from "./delete-announcement-dialog";
import { EditAnnouncementDialog } from "./edit/edit-announcement-dialog";
import { useSentActions, type SentTask } from "./use-sent-actions";

/** Edit, and Delete. */
export function SentRowMenu({ item }: { item: ManagedAnnouncement }) {
  const { t } = useTranslation();
  const [task, setTask] = useState<SentTask | null>(null);
  const actions = useSentActions(setTask);
  const close = () => setTask(null);
  return (
    <>
      <RowMenu
        label={t("announcements.sent.actionsFor", { title: item.title })}
        title={item.title}
        actions={[actions.edit, actions.delete]}
      />
      {task === "edit" && <EditAnnouncementDialog id={item.id} onClose={close} />}
      {task === "delete" && <DeleteAnnouncementDialog announcement={item} onClose={close} />}
    </>
  );
}
