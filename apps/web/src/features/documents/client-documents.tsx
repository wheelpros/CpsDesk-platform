import { useTranslation } from "react-i18next";
import { ClientContractsTab } from "@/features/contracts/list/client-contracts-tab";
import { ClientFilesTab } from "@/features/files/client/client-files-tab";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { DocumentsFrame } from "./documents-frame";

/** What the agency shared with this client, and the contracts between them. */
export function ClientDocuments() {
  const { t } = useTranslation();
  const agency = useAgencyName();
  return (
    <section>
      <DocumentsFrame
        description={t("documents.subtitle.client", { agency: isolate(agency) })}
        tabs={{ files: <ClientFilesTab />, contracts: <ClientContractsTab /> }}
      />
    </section>
  );
}
