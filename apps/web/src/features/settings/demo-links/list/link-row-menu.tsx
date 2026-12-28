import type { DemoLink } from "@cpsdesk/contracts";
import { CalendarPlus, CircleStop, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { EndDemoDialog } from "../changes/end-demo-dialog";
import { ExtendDialog } from "../changes/extend-dialog";

type Change = "extend" | "stop" | "remove";

const canStop = ({ state }: DemoLink) => state === "active" || state === "not_opened";

interface LinkRowMenuProps {
  link: DemoLink;
  usualDays: number;
}

export function LinkRowMenu({ link, usualDays }: LinkRowMenuProps) {
  const { t } = useTranslation();
  const [change, setChange] = useState<Change>();
  const close = () => setChange(undefined);
  const action = (key: Change, icon: PopupAction["icon"], tone?: "danger"): PopupAction => ({
    key,
    icon,
    tone,
    label: t(`settings.demoLinks.${key}.action`),
    onSelect: () => setChange(key),
  });
  const actions = [
    ...(link.canExtend ? [action("extend", CalendarPlus)] : []),
    ...(canStop(link) ? [action("stop", CircleStop)] : []),
    action("remove", Trash2, "danger"),
  ];
  return (
    <>
      <RowMenu
        label={t("settings.demoLinks.actionsFor", { company: link.company })}
        title={t("settings.demoLinks.one")}
        actions={actions}
      />
      {change === "extend" && <ExtendDialog link={link} usualDays={usualDays} onClose={close} />}
      {(change === "stop" || change === "remove") && (
        <EndDemoDialog way={change} link={link} onClose={close} />
      )}
    </>
  );
}
