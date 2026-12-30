import type { ContractDetail } from "@cpsdesk/contracts";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Signature } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { DetailFact } from "@/shared/ui/detail-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { SignDialog } from "../../sign/sign-dialog";
import { ContractDocument } from "../parts/contract-document";
import { ContractHistory } from "./contract-history";
import { ContractLayout } from "../parts/contract-layout";
import { CONTRACT_PAGE_TABS } from "../contract-page-tabs";
import { DetailsCard } from "../parts/details-card";
import { staffReads } from "../readable-contract";
import { SignaturesCard } from "../parts/signatures-card";
import { StaffContractActions } from "./staff-contract-actions";
import { StaffNotice } from "./staff-notice";

/** A contract as the team sees it, with its history and what they can do with it. */
export function StaffContract({ contract }: { contract: ContractDetail }) {
  const { t } = useTranslation();
  const { tab = "contract" } = useSearch({ from: "/app/documents/contracts/$id" });
  const navigate = useNavigate({ from: "/documents/contracts/$id" });
  const readable = staffReads(contract);
  const { client, author, reminderDays, source } = contract;
  return (
    <ContractLayout
      contract={readable}
      counterpart={client.name}
      actions={<StaffContractActions contract={contract} />}
      notice={<StaffNotice contract={contract} />}
      side={
        <>
          {source !== "paper" && (
            <SignaturesCard contract={readable}>
              {contract.can.sign && <SignButton contract={contract} />}
            </SignaturesCard>
          )}
          <DetailsCard contract={readable}>
            <DetailFact label={t("contracts.page.createdBy")}>
              <bdi>{author.name}</bdi>
            </DetailFact>
            <DetailFact label={t("contracts.page.reminder")}>
              {reminderDays
                ? t("contracts.reminder.days", { count: reminderDays })
                : t("contracts.reminder.none")}
            </DetailFact>
          </DetailsCard>
        </>
      }
    >
      <Tabs
        value={tab}
        onValueChange={(next) =>
          void navigate({
            search: { tab: next === "history" ? next : undefined },
            replace: true,
          })
        }
      >
        <TabsList aria-label={t("contracts.page.tabs")} className="mb-4">
          {CONTRACT_PAGE_TABS.map((each) => (
            <TabsTrigger key={each} value={each}>
              {t(`contracts.page.${each}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="contract">
          <ContractDocument contract={readable} />
        </TabsContent>
        <TabsContent value="history">
          <ContractHistory history={contract.history} />
        </TabsContent>
      </Tabs>
    </ContractLayout>
  );
}

function SignButton({ contract }: { contract: ContractDetail }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="w-full" onClick={() => setOpen(true)}>
        <Signature aria-hidden />
        {t("contracts.sign.submit")}
      </Button>
      {open && <SignDialog contract={contract} onClose={() => setOpen(false)} />}
    </>
  );
}
