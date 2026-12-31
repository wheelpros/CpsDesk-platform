import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { contractQuery } from "../../data/contracts-queries";
import { ContractForm } from "../contract-form";
import { PdfForm } from "../pdf/pdf-form";

/** A draft, or a contract the client sent back. The agency's own PDF has a short form of its own. */
export function EditContractPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/documents/contracts/$id/edit" });
  const { step } = useSearch({ from: "/app/documents/contracts/$id/edit" });
  const navigate = useNavigate({ from: "/documents/contracts/$id/edit" });
  const contract = useQuery({ ...contractQuery(id), ...TO_EDIT });
  /** Counts the times the form started over from what is saved. */
  const [round, setRound] = useState(0);
  const reload = () => void contract.refetch().then(() => setRound((count) => count + 1));

  if (contract.error && !contract.data) {
    return <LoadFailure error={contract.error} notFoundMessage={t("contracts.notFound")} />;
  }
  if (!contract.data || !contract.isFetchedAfterMount) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  if (!contract.data.can.edit) return <LoadFailure status={403} />;
  const key = `${id}-${round}`;
  return (
    <section>
      {contract.data.file ? (
        <PdfForm key={key} contract={contract.data} file={contract.data.file} onReload={reload} />
      ) : (
        <ContractForm
          key={key}
          contract={contract.data}
          step={step ?? "client"}
          onStep={(next) =>
            // The form scrolls to the question or the field itself, and the router would undo it.
            void navigate({ search: { step: next }, replace: true, resetScroll: false })
          }
          onReload={reload}
        />
      )}
    </section>
  );
}
