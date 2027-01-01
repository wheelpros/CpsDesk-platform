import { CONTRACT_SECTIONS, type ContractSection } from "@cpsdesk/contracts";
import type { ContractPlace } from "../../form/parts/contract-place";

/** Where a section starts being written, for a press on its heading. */
export function sectionPlace(section: ContractSection): ContractPlace {
  switch (section) {
    case "parties":
      return { part: "firstParty" };
    case "duration":
      return { part: "startsOn" };
    case "signatures":
      return { part: "signatures" };
    default:
      return { part: CONTRACT_SECTIONS[section].fields[0]! };
  }
}
