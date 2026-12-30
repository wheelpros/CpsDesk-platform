import type { ContractSigners } from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { signersFor, type Delivery } from "./delivery";

const person = (id: string) => ({ id, name: id, jobTitle: null });
const signers: ContractSigners = {
  staff: [person("director"), person("manager")],
  client: [person("owner"), person("teammate")],
};
const untouched: Delivery = {
  staffSignerId: null,
  clientSignerId: null,
  jobTitle: null,
  message: "",
  reminderDays: 30,
};

it("suggests the sender and the client's owner", () => {
  const { staff, client } = signersFor(untouched, signers, "manager");
  expect([staff?.id, client?.id]).toEqual(["manager", "owner"]);
});

it("keeps who was chosen, unless they can no longer sign", () => {
  const chosen = { ...untouched, staffSignerId: "manager", clientSignerId: "gone" };
  const { staff, client } = signersFor(chosen, signers, "director");
  expect([staff?.id, client?.id]).toEqual(["manager", "owner"]);
});
