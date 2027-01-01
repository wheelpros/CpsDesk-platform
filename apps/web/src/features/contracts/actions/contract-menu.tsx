import type { ContractSummary } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Eye, History, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";
import { useContractTitle } from "../look/use-contract-title";
import { CorrectContractDialog } from "./correct-contract-dialog";
import { DeleteContractDialog } from "./delete-contract-dialog";
import { useNewFrom } from "./use-new-from";

/** The three dots of a contract in a list: only what the viewer may do with it. */
export function ContractMenu({ contract }: { contract: ContractSummary }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { copy, renew } = useNewFrom();
  const [asking, setAsking] = useState<"correct" | "delete" | null>(null);
  const close = () => setAsking(null);
  const title = useContractTitle()(contract);
  const { id, can, status } = contract;
  const params = { id };
  const deleteWords = status === "draft" ? "draft" : "paper";
  const actions: (PopupAction | false)[] = [
    {
      key: "open",
      label: t("contracts.menu.open"),
      icon: Eye,
      onSelect: () => void navigate({ to: "/documents/contracts/$id", params }),
    },
    can.edit && {
      key: "edit",
      label: t("contracts.menu.edit"),
      icon: Pencil,
      onSelect: () => void navigate({ to: "/documents/contracts/$id/edit", params }),
    },
    can.correct && {
      key: "correct",
      label: t("contracts.correct.action"),
      icon: Pencil,
      onSelect: () => setAsking("correct"),
    },
    can.renew && {
      key: "renew",
      label: t("contracts.menu.renew"),
      icon: History,
      pending: renew.isPending,
      onSelect: () => renew.mutate(id),
    },
    can.copy && {
      key: "copy",
      label: t("contracts.menu.copy"),
      icon: Copy,
      pending: copy.isPending,
      onSelect: () => copy.mutate(id),
    },
    can.delete && {
      key: "delete",
      label: t(`contracts.delete.${deleteWords}.action`),
      icon: Trash2,
      tone: "danger",
      onSelect: () => setAsking("delete"),
    },
  ];
  return (
    <>
      <RowMenu
        label={t("contracts.menu.label", { title: isolate(title) })}
        title={title}
        actions={actions.filter((action) => action !== false)}
      />
      {asking === "correct" && <CorrectContractDialog contract={contract} onClose={close} />}
      <DeleteContractDialog contract={contract} open={asking === "delete"} onClose={close} />
    </>
  );
}
