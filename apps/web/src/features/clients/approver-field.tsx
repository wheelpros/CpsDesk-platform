import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { ClientMemberPicker, type PickedMember } from "./client-member-picker";

interface ApproverFieldProps {
  clientId: string;
  picked: PickedMember | null;
  onPick: (member: PickedMember) => void;
}

/** Who at the client is asked to approve: the owner until someone else is picked. */
export function ApproverField({ clientId, picked, onPick }: ApproverFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("clients.members.approver")} hint={t("clients.members.approverHint")}>
      {({ id, describedBy }) => (
        <ClientMemberPicker
          id={id}
          clientId={clientId}
          picked={picked}
          onPick={onPick}
          describedBy={describedBy}
          ownerByDefault
        />
      )}
    </FormField>
  );
}
