import type { ContractActions, ContractSide, ContractSource } from "@cpsdesk/contracts";
import type { contracts } from "@cpsdesk/db";
import type { StaffContractsViewer } from "./contracts-viewer";

type StoredStatus = (typeof contracts.$inferSelect)["status"];

/** While the text can still change: before it is sent, and once the client has asked for changes. */
export const EDITABLE_STATUSES = ["draft", "changes"] as const satisfies StoredStatus[];
const isEditable = (status: StoredStatus) =>
  (EDITABLE_STATUSES as readonly StoredStatus[]).includes(status);

interface ContractFacts {
  status: StoredStatus;
  source: ContractSource;
  /** The viewer may make contracts for this client. */
  inReach: boolean;
  /** Waiting for the viewer's own signature. */
  toSign: boolean;
  signedBy: readonly ContractSide[];
}

/** Writing needs contracts.create and the client in reach; signing only that they are asked to. */
export function actionsOn(
  { status, source, inReach, toSign, signedBy }: ContractFacts,
  { creates }: Pick<StaffContractsViewer, "creates">,
): ContractActions {
  const manages = creates && inReach;
  return {
    edit: manages && isEditable(status),
    sign: toSign,
    takeBack: manages && status === "waiting" && !signedBy.includes("client"),
    // The paper was signed elsewhere, so what was typed about it here can be put right.
    correct: manages && source === "paper",
    renew: manages && status === "signed",
    copy: manages && source === "written",
    // Nobody signed paper in the portal, so a wrong upload can still be taken out.
    delete: manages && (status === "draft" || source === "paper"),
  };
}

/** How people name a contract, such as CON-003. */
export const referenceOf = (number: number) => `CON-${String(number).padStart(3, "0")}`;
