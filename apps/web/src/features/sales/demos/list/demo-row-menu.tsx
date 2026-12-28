import type { DemoLink } from "@cpsdesk/contracts";
import { CalendarPlus, CircleStop, Link, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { EndDemoDialog } from "../change/end-demo-dialog";
import { ExtendDialog } from "../change/extend-dialog";
import { ShowLink } from "../link/show-link";

type Choice = "show" | "extend" | "stop" | "remove";

const canStop = ({ state }: DemoLink) => state === "active" || state === "not_opened";

export function DemoRowMenu({ demo }: { demo: DemoLink }) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<Choice>();
  const close = () => setChoice(undefined);
  const action = (key: Choice, icon: PopupAction["icon"], tone?: "danger"): PopupAction => ({
    key,
    icon,
    tone,
    label: t(`sales.demos.${key}.action`),
    onSelect: () => setChoice(key),
  });
  const actions = [
    ...(demo.state === "failed" ? [] : [action("show", Link)]),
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
      {choice === "show" && <ShowLink linkId={demo.id} onClose={close} />}
      {choice === "extend" && <ExtendDialog demo={demo} onClose={close} />}
      {(choice === "stop" || choice === "remove") && (
        <EndDemoDialog way={choice} demo={demo} onClose={close} />
      )}
    </>
  );
}
