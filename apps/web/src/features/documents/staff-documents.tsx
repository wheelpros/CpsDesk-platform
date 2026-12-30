import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { ContractsActions } from "@/features/contracts/list/contracts-actions";
import { StaffContractsTab } from "@/features/contracts/list/staff-contracts-tab";
import { FilesActions } from "@/features/files/staff/files-actions";
import { StaffFilesTab } from "@/features/files/staff/staff-files-tab";
import { useFilesDesk } from "@/features/files/staff/use-files-desk";
import { DocumentsFrame, useDocumentTab } from "./documents-frame";

/** The team's side. Files can be dropped anywhere on the page while their tab is open. */
export function StaffDocuments() {
  const { t } = useTranslation();
  const creates = useCan()("contracts.create");
  const showsFiles = useDocumentTab() === "files";
  const desk = useFilesDesk(showsFiles);
  return (
    <section {...desk.drop.getRootProps({ className: "relative min-h-[70dvh]" })}>
      <DocumentsFrame
        description={t("documents.subtitle.staff")}
        actions={showsFiles ? <FilesActions desk={desk} /> : creates && <ContractsActions />}
        tabs={{ files: <StaffFilesTab desk={desk} />, contracts: <StaffContractsTab /> }}
      />
    </section>
  );
}
