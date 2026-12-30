import {
  CONTRACT_DEFAULT_REMINDER,
  type ContractDetail,
  type ContractSigners,
  type SendContract,
} from "@cpsdesk/contracts";

/** How a contract goes out: who signs, what they are told, and when the team is reminded. */
export interface Delivery {
  /** Null until the person changes who is suggested. */
  staffSignerId: string | null;
  clientSignerId: string | null;
  /** The sender's own position, printed when they are the one who signs. Null while untouched. */
  jobTitle: string | null;
  message: string;
  reminderDays: SendContract["reminderDays"];
}

/** Starts from how it went out last time, if it did. */
export const deliveryOf = (contract: ContractDetail): Delivery => ({
  staffSignerId: contract.staffSigner?.id ?? null,
  clientSignerId: contract.clientSigner?.id ?? null,
  jobTitle: null,
  message: contract.message ?? "",
  reminderDays: contract.released
    ? ((contract.reminderDays as SendContract["reminderDays"]) ?? null)
    : CONTRACT_DEFAULT_REMINDER,
});

/** Who signs, with a suggestion for each side: the sender, and the client's owner. */
export function signersFor(delivery: Delivery, signers: ContractSigners, senderId: string) {
  const { staff, client } = signers;
  const find = <T extends { id: string }>(people: T[], id: string | null) =>
    people.find((person) => person.id === id);
  return {
    staff: find(staff, delivery.staffSignerId) ?? find(staff, senderId) ?? staff[0],
    client: find(client, delivery.clientSignerId) ?? client[0],
  };
}
