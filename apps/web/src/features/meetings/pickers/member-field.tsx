import { useTranslation } from "react-i18next";
import { ClientMemberPicker, type PickedMember } from "@/features/clients/client-member-picker";
import { FormField } from "@/shared/ui/form-field";

interface MemberFieldProps {
  clientId: string;
  picked: PickedMember | null;
  onPick: (member: PickedMember) => void;
  ownerByDefault?: boolean;
}

/** Who on the client's team a meeting is with: the only one who is notified and answers. */
export function MemberField({ clientId, ...picker }: MemberFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("clients.members.label")} hint={t("meetings.form.memberHint")}>
      {({ id, describedBy }) => (
        <ClientMemberPicker id={id} clientId={clientId} describedBy={describedBy} {...picker} />
      )}
    </FormField>
  );
}
