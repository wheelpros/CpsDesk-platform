import type { ContractBlank } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import type { PartySide } from "../draft/contract-draft";

/** Anywhere in the form that writes a part of the contract, whether or not it can be missing. */
export type ContractPlace = ContractBlank | { part: "type" | "signatures" | PartySide };

/** One name for a place, so the form can find it. */
export const partOf = (place: ContractPlace): string =>
  "id" in place ? `${place.id}-${place.input}` : place.part;

/** What a place is called, in the reader's language. */
export function placeName(t: TFunction, place: ContractPlace): string {
  if ("id" in place) return t(`contracts.form.more.own.${place.input}`);
  const { part } = place;
  switch (part) {
    case "title":
    case "startsOn":
    case "endsOn":
      return t(`contracts.${part}`);
    case "type":
      return t("contracts.filters.type");
    case "firstParty":
    case "secondParty":
      return t(`contracts.paper.${part}`);
    case "signatures":
      return t("contracts.paper.sections.signatures");
    default:
      return t(`contracts.paper.fields.${part}`);
  }
}
