import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { contractQuery, myContractQuery } from "../data/contracts-queries";
import { ClientContract } from "./client-contract";
import { StaffContract } from "./staff/staff-contract";

/** One address for both sides, so a link in an email works for whoever gets it. */
export function ContractPage() {
  const { id } = useParams({ from: "/app/documents/contracts/$id" });
  const { kind } = useSignedInUser();
  return kind === "client" ? <ForClient key={id} id={id} /> : <ForStaff key={id} id={id} />;
}

function ForStaff({ id }: { id: string }) {
  const { t } = useTranslation();
  const contract = useQuery(contractQuery(id));
  if (contract.data) return <StaffContract contract={contract.data} />;
  if (contract.isError) {
    return <LoadFailure error={contract.error} notFoundMessage={t("contracts.notFound")} />;
  }
  return <Skeleton className="h-96 rounded-panel" />;
}

/** A contract that was taken back is gone for its client until it is sent again. */
function ForClient({ id }: { id: string }) {
  const { t } = useTranslation();
  const contract = useQuery(myContractQuery(id));
  if (contract.data && !contract.isError) return <ClientContract contract={contract.data} />;
  if (contract.isError) {
    return <LoadFailure error={contract.error} notFoundMessage={t("contracts.page.gone")} />;
  }
  return <Skeleton className="h-96 rounded-panel" />;
}
