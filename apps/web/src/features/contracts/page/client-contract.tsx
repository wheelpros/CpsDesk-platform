import type { MyContract } from "@cpsdesk/contracts";
import { Mail, Signature, Undo2 } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { Button } from "@/shared/ui/button";
import { PrintButton } from "../print/print-button";
import { SignCard } from "../sign/sign-card";
import { ContractDocument } from "./parts/contract-document";
import { ContractLayout } from "./parts/contract-layout";
import { DetailsCard } from "./parts/details-card";
import { Notice } from "./parts/notice";
import { clientReads } from "./readable-contract";
import { SignaturesCard } from "./parts/signatures-card";

/** A contract as its client sees it: read it through, then sign it at the end. */
export function ClientContract({ contract }: { contract: MyContract }) {
  const { t } = useTranslation();
  const agency = useAgencyName();
  const signTitle = useRef<HTMLHeadingElement>(null);
  const readable = clientReads(contract);
  const { status, toSign, message, source, text } = contract;

  function goToSignature() {
    signTitle.current?.focus({ preventScroll: true });
    signTitle.current?.scrollIntoView({ block: "start" });
  }

  return (
    <ContractLayout
      contract={readable}
      counterpart={agency}
      actions={text && <PrintButton contract={readable} />}
      notice={
        <>
          {toSign && (
            <Notice
              icon={Signature}
              tone="warn"
              title={t("contracts.toSign.title")}
              action={
                <Button size="sm" onClick={goToSignature}>
                  {t("contracts.page.goToSignature")}
                </Button>
              }
            >
              {t("contracts.page.readThenSign")}
            </Notice>
          )}
          {status === "changes" && (
            <Notice icon={Undo2}>{t("contracts.page.youAskedChanges")}</Notice>
          )}
          {status === "waiting" && message && (
            <Notice icon={Mail} title={t("contracts.page.message", { agency })}>
              <bdi>{message}</bdi>
            </Notice>
          )}
        </>
      }
      side={
        <>
          {source !== "paper" && <SignaturesCard contract={readable} />}
          <DetailsCard contract={readable} />
        </>
      }
    >
      <ContractDocument contract={readable} />
      {toSign && <SignCard contract={contract} titleRef={signTitle} />}
    </ContractLayout>
  );
}
