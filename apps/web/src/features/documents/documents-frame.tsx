import { useNavigate, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { HEADER_ROW } from "@/shared/ui/header-tabs";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import type { DocumentTab } from "./documents-search";
import { DocumentsTabs } from "./documents-tabs";

/** The tab in the address. Files, unless it says otherwise. */
export const useDocumentTab = (): DocumentTab =>
  useSearch({ from: "/app/documents" }).tab ?? "files";

interface DocumentsFrameProps {
  description: string;
  /** The open tab's buttons, beside the tabs. */
  actions?: ReactNode;
  tabs: Record<DocumentTab, ReactNode>;
}

/** The page's title, tabs and buttons, the same for staff and clients. */
export function DocumentsFrame({ description, actions, tabs }: DocumentsFrameProps) {
  const { t } = useTranslation();
  const tab = useDocumentTab();
  const navigate = useNavigate({ from: "/documents" });
  /** A tab starts fresh, without the other's page and filters. */
  const openTab = (next: string) =>
    void navigate({ search: { tab: next === "contracts" ? next : undefined } });
  return (
    <Tabs value={tab} onValueChange={openTab}>
      <PageHeader
        title={t("nav.documents")}
        description={description}
        actionsClassName={`${HEADER_ROW} items-center`}
        actions={
          <>
            <DocumentsTabs />
            {actions}
          </>
        }
      />
      <TabsContent value="files">{tabs.files}</TabsContent>
      <TabsContent value="contracts">{tabs.contracts}</TabsContent>
    </Tabs>
  );
}
