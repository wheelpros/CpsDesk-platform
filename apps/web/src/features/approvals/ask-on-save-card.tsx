import { APPROVAL_TEXT_MAX_LENGTH, type ApprovalState } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ApproverField } from "@/features/clients/approver-field";
import { Card } from "@/shared/ui/card";
import { FormField } from "@/shared/ui/form-field";
import { SwitchRow } from "@/shared/ui/switch-row";
import { Textarea } from "@/shared/ui/textarea";
import type { AskOnSave } from "./ask-on-save";

interface AskOnSaveCardProps {
  clientId: string;
  /** Where approval stands now; one that is already asked for can't be asked again. */
  approval: ApprovalState | null;
  /** What asking does, and doesn't, hold back. */
  hint: string;
  value: AskOnSave;
  onChange: (value: AskOnSave) => void;
}

/** In a form: whether to ask the client to approve once it is saved, whom, and a note to them. */
export function AskOnSaveCard(props: AskOnSaveCardProps) {
  const { clientId, approval, hint, value, onChange } = props;
  const { t } = useTranslation();
  return (
    <Card className="grid gap-4 px-4 py-5 tablet:px-6">
      <h3 className="text-[15px] font-bold">{t("approvals.title")}</h3>
      {approval === "pending" ? (
        <p className="rounded-control bg-warn-soft px-3 py-2.5 text-[13px]">
          {t("approvals.alreadyAsked")}
        </p>
      ) : (
        <SwitchRow
          label={t("approvals.askOnSave")}
          hint={hint}
          checked={value.wanted}
          onChange={(wanted) => onChange({ ...value, wanted })}
        />
      )}
      {approval !== "pending" && value.wanted && (
        <>
          <ApproverField
            clientId={clientId}
            picked={value.approver}
            onPick={(approver) => onChange({ ...value, approver })}
          />
          <FormField label={t("approvals.note")}>
            {({ id }) => (
              <Textarea
                id={id}
                dir="auto"
                className="min-h-16"
                maxLength={APPROVAL_TEXT_MAX_LENGTH}
                placeholder={t("approvals.notePlaceholder")}
                value={value.note}
                onChange={(event) => onChange({ ...value, note: event.target.value })}
              />
            )}
          </FormField>
        </>
      )}
    </Card>
  );
}
