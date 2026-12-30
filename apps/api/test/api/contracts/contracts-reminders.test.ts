import { describe, expect, it } from "vitest";
import { contracts, eq, withTenant } from "@cpsdesk/db";
import { ContractEndingRepository } from "../../../src/modules/contracts/reminders/contract-ending.repository";
import { ContractEndingService } from "../../../src/modules/contracts/reminders/contract-ending.service";
import { contractsTest } from "./contracts-fixture";

const test = contractsTest();
const DAY_MS = 86_400_000;
const day = (offset: number) => new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);

/** Signed by both sides ten days ago, to end in so many days. */
async function signedContract(endsIn: number, reminderDays: number | null = 30) {
  const { f, use, director, client } = test();
  const contract = await use.create(director);
  await use.sign(client, "client", await use.send(director, contract, { reminderDays }));
  await withTenant(f.owner.db, f.acmeId, (tx) =>
    tx
      .update(contracts)
      .set({ startsOn: day(-90), endsOn: day(endsIn), updatedAt: new Date(day(-10)) })
      .where(eq(contracts.id, contract.id)),
  );
  return contract.id;
}

const waitingIds = async (untilDays: number) => {
  const { testApp, f } = test();
  const until = new Date(Date.now() + untilDays * DAY_MS);
  const waiting = await testApp.app.get(ContractEndingRepository).waiting(f.acmeId, until);
  return waiting.map((each) => each.id);
};
const remind = (id: string) =>
  test().testApp.app.get(ContractEndingService).remind(test().f.acmeId, id);
const told = async (id: string) => {
  const { f, director } = test();
  const { items } = (await f.call(director, "GET", "/api/notifications")).json();
  return items.filter(
    (notice: { type: string; target: { id: string } }) =>
      notice.type === "contracts.ending" && notice.target.id === id,
  );
};

describe("the reminder before a contract ends", () => {
  it("reaches the team once, by notice and email, when its day comes", async () => {
    const { testApp } = test();
    const id = await signedContract(20);
    expect(await waitingIds(1)).toContain(id);
    await testApp.mailSettled();
    testApp.mail.sent.length = 0;
    await remind(id);
    await remind(id);
    expect(await told(id)).toMatchObject([{ params: { endsOn: day(20) } }]);
    await testApp.mailSettled();
    expect(testApp.mail.sent.map((mail) => mail.to)).toEqual(["director@acme.test"]);
    expect(await waitingIds(1)).not.toContain(id);
  });

  it("waits until the chosen number of days before the end", async () => {
    const id = await signedContract(40);
    expect(await waitingIds(1)).not.toContain(id);
    expect(await waitingIds(12)).toContain(id);
    await remind(id);
    expect(await told(id)).toHaveLength(0);
  });

  it("is left out when nobody asked for it, and once the contract has ended", async () => {
    const unasked = await signedContract(5, null);
    const ended = await signedContract(-2);
    const waiting = await waitingIds(1);
    expect(waiting).not.toContain(unasked);
    expect(waiting).not.toContain(ended);
    await remind(ended);
    expect(await told(ended)).toHaveLength(0);
  });
});
