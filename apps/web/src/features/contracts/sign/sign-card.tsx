import type { MyContract } from "@cpsdesk/contracts";
import { MessageCircle, Signature } from "lucide-react";
import { useState, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { FormAlert } from "@/shared/ui/form-alert";
import { contractProblem } from "../actions/contract-problem";
import { AskChanges } from "./ask-changes";
import { SignatureFields } from "./signature-fields";
import { useSignContract } from "./use-sign-contract";
import { useSignatureForm } from "./use-signature-form";

interface SignCardProps {
  contract: MyContract;
  /** So the notice at the top of the page can bring the reader here. */
  titleRef: Ref<HTMLHeadingElement>;
}

/** At the end of the contract, after it was read: sign it, or say what should change. */
export function SignCard({ contract, titleRef }: SignCardProps) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const signing = useSignContract({ side: "client", contract });
  const form = useSignatureForm(signing.mutate);
  return (
    <Card aria-labelledby="sign-contract">
      <CardHeader className="py-4">
        <CardTitle
          id="sign-contract"
          ref={titleRef}
          tabIndex={-1}
          className="scroll-mt-6 outline-none"
        >
          {t("contracts.sign.title")}
        </CardTitle>
      </CardHeader>
      <div className="px-4 py-5 tablet:px-6">
        {asking ? (
          <AskChanges contract={contract} onClose={() => setAsking(false)} />
        ) : (
          <form
            noValidate
            className="grid gap-4.5"
            onSubmit={(event) => {
              event.preventDefault();
              form.submit();
            }}
          >
            <p className="text-[13px] text-ink-muted">{t("contracts.sign.help")}</p>
            <SignatureFields form={form} party={contract.secondParty.name} />
            {signing.isError && <FormAlert>{contractProblem(signing.error, t)}</FormAlert>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={signing.isPending} aria-busy={signing.isPending}>
                <Signature aria-hidden />
                {t("contracts.sign.submit")}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setAsking(true)}>
                <MessageCircle aria-hidden />
                {t("contracts.askChanges.open")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
