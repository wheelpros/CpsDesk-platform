import type { ContractDetail } from "@cpsdesk/contracts";
import { Link, useNavigate } from "@tanstack/react-router";
import { Copy, History, Pencil, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";
import { CorrectContractDialog } from "../../actions/correct-contract-dialog";
import { DeleteContractDialog } from "../../actions/delete-contract-dialog";
import { TakeBackDialog } from "../../actions/take-back-dialog";
import { useNewFrom } from "../../actions/use-new-from";
import { PrintButton } from "../../print/print-button";
import { staffReads } from "../readable-contract";

/** What this person can do with the contract as it stands. */
export function StaffContractActions({ contract }: { contract: ContractDetail }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { copy, renew } = useNewFrom();
  const [asking, setAsking] = useState<"correct" | "delete" | "takeBack" | null>(null);
  const { id, can, status } = contract;
  const close = () => setAsking(null);
  return (
    <>
      <PrintButton contract={staffReads(contract)} />
      {can.copy && (
        <Button variant="secondary" disabled={copy.isPending} onClick={() => copy.mutate(id)}>
          <Copy aria-hidden />
          {t("contracts.menu.copy")}
        </Button>
      )}
      {can.correct && (
        <Button variant="secondary" onClick={() => setAsking("correct")}>
          <Pencil aria-hidden />
          {t("contracts.correct.action")}
        </Button>
      )}
      {can.delete && (
        <Button variant="secondary" onClick={() => setAsking("delete")}>
          <Trash2 aria-hidden />
          {t(`contracts.delete.${status === "draft" ? "draft" : "paper"}.action`)}
        </Button>
      )}
      {can.takeBack && (
        <Button variant="secondary" onClick={() => setAsking("takeBack")}>
          <Undo2 aria-hidden className="rtl:-scale-x-100" />
          {t("contracts.takeBack.action")}
        </Button>
      )}
      {can.edit && (
        <Link to="/documents/contracts/$id/edit" params={{ id }} className={buttonVariants()}>
          <Pencil aria-hidden />
          {t("contracts.menu.edit")}
        </Link>
      )}
      {can.renew && (
        <Button disabled={renew.isPending} onClick={() => renew.mutate(id)}>
          <History aria-hidden />
          {t("contracts.menu.renew")}
        </Button>
      )}
      {asking === "correct" && <CorrectContractDialog contract={contract} onClose={close} />}
      <DeleteContractDialog
        contract={contract}
        open={asking === "delete"}
        onClose={close}
        onDeleted={() => void navigate({ to: "/documents", search: { tab: "contracts" } })}
      />
      <TakeBackDialog contract={contract} open={asking === "takeBack"} onClose={close} />
    </>
  );
}
