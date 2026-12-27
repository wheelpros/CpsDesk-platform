import type { DemoLink } from "@cpsdesk/contracts";
import { CalendarPlus, CircleStop, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { EndDemoDialog } from "../change/end-demo-dialog";
import { ExtendDialog } from "../change/extend-dialog";

type Change = "extend" | "stop" | "remove";

const canStop = ({ state }: DemoLink) => state === "active" || state === "not_opened";

export function DemoRowMenu({ demo }: { demo: DemoLink }) {
  const { t } = useTranslation();
  const [change, setChange] = useState<Change>();
  const close = () => setChange(undefined);
  const action = (key: Change, icon: PopupAction["icon"], tone?: "danger"): PopupAction => ({
    key,
    icon,
    tone,
    label: t(`sales.demos.${key}.action`),
    onSelect: () => setChange(key),
  });
  const actions = [
    ...(demo.canExtend ? [action("extend", CalendarPlus)] : []),
    ...(canStop(demo) ? [action("stop", CircleStop)] : []),
    action("remove", Trash2, "danger"),
  ];
  return (
    <>
      <RowMenu
        label={t("sales.demos.actionsFor", { company: demo.company })}
        title={t("sales.demos.one")}
        actions={actions}
      />
      {change === "extend" && <ExtendDialog demo={demo} onClose={close} />}
      {(change === "stop" || change === "remove") && (
        <EndDemoDialog way={change} demo={demo} onClose={close} />
      )}
    </>
  );
}
