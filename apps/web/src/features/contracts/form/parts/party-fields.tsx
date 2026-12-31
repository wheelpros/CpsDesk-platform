import {
  CONTRACT_PARTY_ADDRESS_MAX_LENGTH,
  CONTRACT_PARTY_LINE_MAX_LENGTH,
  type ContractParty,
} from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { PartySide } from "../draft/contract-draft";

interface PartyFieldsProps {
  side: PartySide;
  party: ContractParty;
  onChange: (change: Partial<ContractParty>) => void;
}

/** Always written in Latin letters and digits, whatever the page's language. */
const LATIN: readonly (keyof ContractParty)[] = ["registration", "email", "phone"];

/** One side as it is printed in the contract, filled from their profile and open to change. */
export function PartyFields({ side, party, onChange }: PartyFieldsProps) {
  const { t } = useTranslation();
  const field = (key: keyof ContractParty) => (
    <FormField label={t(`contracts.paper.party.${key}`)}>
      {({ id }) => (
        <Input
          id={id}
          dir={LATIN.includes(key) ? "ltr" : "auto"}
          maxLength={
            key === "address" ? CONTRACT_PARTY_ADDRESS_MAX_LENGTH : CONTRACT_PARTY_LINE_MAX_LENGTH
          }
          value={party[key]}
          onChange={(event) => onChange({ [key]: event.target.value })}
        />
      )}
    </FormField>
  );
  return (
    <fieldset data-part={side} className="grid gap-4 border-t border-line pt-5">
      <legend className="float-start mb-4 flex w-full flex-wrap items-center gap-2 text-[17px] font-bold">
        {t(`contracts.paper.${side}`)}
        <Badge variant="neutral">{t(`contracts.form.parties.${side}`)}</Badge>
      </legend>
      {field("name")}
      <Pair>
        {field("legalStatus")}
        {field("registration")}
      </Pair>
      {field("address")}
      <Pair>
        {field("email")}
        {field("phone")}
      </Pair>
    </fieldset>
  );
}

function Pair({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 tablet:grid-cols-2">{children}</div>;
}
