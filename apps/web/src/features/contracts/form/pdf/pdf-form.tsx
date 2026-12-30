import {
  CONTRACT_LINE_MAX_LENGTH,
  contractBlanks,
  type ContractDetail,
  type ContractFile,
} from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormBar } from "@/shared/ui/form-bar";
import { FormField } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Input } from "@/shared/ui/input";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { OptionalTag } from "@/shared/ui/optional-tag";
import { toast } from "@/shared/ui/sonner";
import { contractProblem } from "../../actions/contract-problem";
import { contractsApi } from "../../data/contracts-api";
import { useContractTitle } from "../../look/use-contract-title";
import { PdfField } from "../../upload/pdf-field";
import { CloseLink } from "../close-link";
import { DraftProblem, DraftStatus } from "../draft/draft-status";
import { writeField } from "../text/text-edits";
import { useContractDraft } from "../draft/use-contract-draft";
import { FormHeading } from "../form-heading";
import { DateFields } from "../parts/date-fields";
import { isMarkedIn } from "../parts/form-part";
import { TitleField } from "../parts/basics/title-field";
import { TypeField } from "../parts/basics/type-field";
import { DeliveryCard } from "../send/delivery-card";
import { useDelivery } from "../send/use-delivery";

interface PdfFormProps {
  contract: ContractDetail;
  file: ContractFile;
  /** Starts again from what is saved now. */
  onReload: () => void;
}

/** The PDF says everything, so only its name, value and dates are asked before it goes out. */
export function PdfForm({ contract, file, onReload }: PdfFormProps) {
  const { t } = useTranslation();
  const titleOf = useContractTitle();
  const work = useContractDraft(contract);
  const { draft, edit } = work;
  const delivery = useDelivery(contract, work);
  const [isChecked, setChecked] = useState(false);
  const details = useRef<HTMLDivElement>(null);
  const blanks = contractBlanks("pdf", draft);
  const marked = isChecked ? blanks : [];

  const replacing = useMutation({
    mutationFn: async (next: File) =>
      contractsApi.replaceFile(contract.id, { version: await work.settle() }, next),
    onSuccess: (saved) => {
      work.take(saved);
      toast.success(t("contracts.toast.replaced"));
    },
  });

  function send() {
    if (!blanks.length) return delivery.send();
    setChecked(true);
    details.current?.querySelector("input")?.focus();
  }

  return (
    <>
      <FormHeading
        title={t("contracts.form.editTitle")}
        description={
          <>
            <bdi>{titleOf(draft)}</bdi> · <span dir="ltr">{contract.reference}</span>
          </>
        }
      />
      <form
        noValidate
        className="grid max-w-205 gap-5 pb-32 tablet:pb-0"
        onSubmit={(event) => event.preventDefault()}
      >
        <DraftProblem work={work} onReload={onReload} />
        <div ref={details}>
          <FormCard id="contract-details" title={t("contracts.page.details")}>
            <TitleField
              value={draft.title}
              onChange={(title) => edit((current) => ({ ...current, title }))}
              isMissing={isMarkedIn(marked, "title")}
            />
            <div className="grid gap-4 tablet:grid-cols-2">
              <TypeField
                value={draft.type}
                onChange={(type) => edit((current) => ({ ...current, type }))}
              />
              <FormField label={t("contracts.value")} aside={<OptionalTag />}>
                {({ id }) => (
                  <Input
                    id={id}
                    dir="auto"
                    className="h-11"
                    maxLength={CONTRACT_LINE_MAX_LENGTH}
                    value={draft.text.fields.price ?? ""}
                    onChange={(event) => {
                      const write = writeField("price", event.target.value);
                      edit((current) => ({ ...current, text: write(current.text) }));
                    }}
                  />
                )}
              </FormField>
            </div>
            <DateFields
              startsOn={draft.startsOn}
              endsOn={draft.endsOn}
              onChange={(change) => edit((current) => ({ ...current, ...change }))}
              marked={{
                startsOn: isMarkedIn(marked, "startsOn"),
                endsOn: isMarkedIn(marked, "endsOn"),
              }}
            />
            <PdfField
              label={t("contracts.upload.pdf.file")}
              fileName={file.name}
              onPick={(next) => replacing.mutate(next)}
              disabled={replacing.isPending}
            />
            {replacing.isError && <FormAlert>{contractProblem(replacing.error, t)}</FormAlert>}
          </FormCard>
        </div>
        <DeliveryCard state={delivery} />
        <FormBar
          className="max-tablet:flex-wrap"
          start={
            <>
              <CloseLink />
              <DraftStatus work={work} />
            </>
          }
        >
          <Button
            type="button"
            onClick={send}
            disabled={delivery.isSending || replacing.isPending || !delivery.canSend}
            aria-busy={delivery.isSending}
          >
            <Send aria-hidden className="rtl:-scale-x-100" />
            {t("contracts.form.send.submit")}
          </Button>
        </FormBar>
      </form>
      <LeaveDialog when={() => work.state === "failed" && work.isPending()} />
    </>
  );
}
