import { describe, expect, it } from "vitest";
import { contractDetailSchema, myContractSchema } from "@cpsdesk/contracts";
import { auditEvents, contracts, eq, withTenant } from "@cpsdesk/db";
import { clientPerson } from "../support/client-person";
import { wording } from "../support/contract-fixtures";
import { replyOf } from "../support/reply";
import { contractsTest } from "./contracts-fixture";

const test = contractsTest();

describe("sending", () => {
  it("refuses one with parts missing, and signers who can't sign", async () => {
    const { use, director } = test();
    const half = await use.create(director, { text: { fields: {}, sections: [], own: [] } });
    const missing = await use.trySend(director, half);
    expect(missing.statusCode).toBe(400);
    expect(missing.json().error.code).toBe("contract_incomplete");

    const contract = await use.create(director);
    const { staff, client } = await use.signers(director, contract.id);
    const swapped = await use.trySend(director, contract, {
      staffSignerId: client[0]!.id,
      clientSignerId: staff[0]!.id,
    });
    expect(swapped.statusCode).toBe(400);
    expect(swapped.json().error.code).toBe("signer_unavailable");
    expect((await use.detail(director, contract.id)).status).toBe("draft");
  });

  it("needs the position of a sender who signs, and nothing of one who doesn't", async () => {
    const { f, use, director } = test();
    const contract = await use.create(director);
    const me = (await f.call(director, "GET", "/api/auth/me")).json();
    const nameless = await use.trySend(director, contract, { staffSignerId: me.id, jobTitle: " " });
    expect(nameless.statusCode).toBe(400);
    expect(nameless.json().error.code).toBe("contract_incomplete");

    const colleague = await f.staff("admin", "Pia Position");
    const sent = await use.send(director, contract, { staffSignerId: colleague.id, jobTitle: "" });
    expect(sent).toMatchObject({ status: "waiting", signedBy: [] });
  });

  it("puts the sender's own signature on it at once and tells the client", async () => {
    const { testApp, f, use, director, client } = test();
    const contract = await use.create(director, { title: "Sent and signed" });
    await testApp.mailSettled();
    testApp.mail.sent.length = 0;
    const me = (await f.call(director, "GET", "/api/auth/me")).json();
    const sent = await use.send(director, contract, { staffSignerId: me.id, message: "As agreed" });
    expect(sent).toMatchObject({ status: "waiting", signedBy: ["agency"], message: "As agreed" });
    expect(sent.signatures[0]).toMatchObject({ name: me.name, jobTitle: "Director" });
    expect(sent.history.map((event) => event.kind)).toEqual(["signed", "sent", "created"]);
    expect(sent.can).toMatchObject({ edit: false, sign: false, takeBack: true, delete: false });

    await testApp.mailSettled();
    expect(testApp.mail.sent.map((mail) => mail.to)).toEqual(["client@acme.test"]);
    expect(testApp.mail.sent[0]!.text).toContain(`/documents/contracts/${contract.id}`);
    const notices = (await f.call(client, "GET", "/api/notifications")).json().items;
    expect(notices[0]).toMatchObject({
      type: "contracts.to_sign",
      target: { type: "contract", id: contract.id },
    });
  });
});

describe("the client's side", () => {
  it("never shows a draft, and shows who has it open to the team", async () => {
    const { f, use, director, client } = test();
    const contract = await use.create(director, { title: "Hidden until sent" });
    const url = `/api/me/contracts/${contract.id}`;
    expect((await f.call(client, "GET", url)).statusCode).toBe(404);
    expect((await use.myList(client, "?q=hidden")).total).toBe(0);
    await use.send(director, contract);
    const opened = await use.mine(client, contract.id);
    expect(opened).toMatchObject({ status: "waiting", toSign: true, signer: expect.any(String) });
    await use.mine(client, contract.id);
    const { history } = await use.detail(director, contract.id);
    expect(history.filter((event) => event.kind === "opened")).toHaveLength(1);
  });

  it("never gets the wording of a section that was taken out", async () => {
    const { use, director, client } = test();
    const { fields } = wording();
    const contract = await use.create(director, {
      text: wording({ fields: { ...fields, liabilityLimits: "Our own margin note" } }),
    });
    await use.send(director, contract);
    const read = await use.mine(client, contract.id);
    expect(read.text?.fields).toEqual(fields);
    const kept = (await use.detail(director, contract.id)).text.fields;
    expect(kept.liabilityLimits).toBe("Our own margin note");
  });

  it("takes the signature of the person asked, on the version they read", async () => {
    const { testApp, f, use, director, client } = test();
    const colleague = await clientPerson(f, testApp);
    const contract = await use.create(director);
    await use.send(director, contract);
    const read = await use.mine(client, contract.id);
    const other = await use.mine(colleague.cookie, contract.id);
    expect(other).toMatchObject({ toSign: false, signedBy: read.signedBy });
    expect((await use.sign(colleague.cookie, "client", read)).statusCode).toBe(403);
    const stale = await use.sign(client, "client", { id: read.id, version: read.version - 1 });
    expect(stale.statusCode).toBe(409);
    const signed = replyOf(await use.sign(client, "client", read), myContractSchema);
    expect(signed).toMatchObject({ status: "signed", toSign: false });
    expect(signed.signatures.map(({ side, name }) => [side, name])).toContainEqual([
      "client",
      "Sam Signer",
    ]);
    expect((await use.sign(client, "client", signed)).statusCode).toBe(409);
  });

  it("can ask for changes, which clears the signatures until it is sent again", async () => {
    const { f, use, director, client } = test();
    const contract = await use.create(director);
    await use.send(director, contract);
    const read = await use.mine(client, contract.id);
    const url = `/api/me/contracts/${contract.id}/changes`;
    const note = "Please add a second round of photos.";
    expect(
      (await f.call(client, "POST", url, { version: read.version, note: " " })).statusCode,
    ).toBe(400);
    const asked = replyOf(
      await f.call(client, "POST", url, { version: read.version, note }),
      myContractSchema,
    );
    expect(asked).toMatchObject({ status: "changes", changesNote: note, text: null, file: null });

    const back = await use.detail(director, contract.id);
    expect(back).toMatchObject({ status: "changes", changesNote: note, signatures: [] });
    expect(back.can).toMatchObject({ edit: true, takeBack: false });
    const again = await use.send(director, back);
    expect(again.changesNote).toBeNull();
    expect((await use.mine(client, contract.id)).text).not.toBeNull();
  });
});

describe("taking one back", () => {
  it("works until the client has signed", async () => {
    const { f, use, director, client } = test();
    const contract = await use.create(director);
    const sent = await use.send(director, contract);
    const takeBack = (version: number) =>
      f.call(director, "POST", use.at(contract.id, "take-back"), { version });
    const draft = replyOf(await takeBack(sent.version), contractDetailSchema);
    expect(draft).toMatchObject({ status: "draft", signatures: [] });
    expect((await f.call(client, "GET", `/api/me/contracts/${contract.id}`)).statusCode).toBe(404);

    const colleague = await f.staff("admin", "Cora Cosigner");
    const again = await use.send(director, draft, { staffSignerId: colleague.id });
    const signed = replyOf(await use.sign(client, "client", again), myContractSchema);
    expect(signed.status).toBe("waiting");
    expect((await takeBack(signed.version)).statusCode).toBe(409);
  });
});

describe("a colleague who signs for the agency", () => {
  it("finds it in their badge, and completes it without being able to write contracts", async () => {
    const { testApp, f, use, director, client } = test();
    const colleague = await f.staff("admin", "Sana Signatory");
    const badge = async (cookie: string) =>
      (await f.call(cookie, "GET", "/api/shell/counts")).json().contracts;
    const waitingForClient = await badge(client);
    const contract = await use.create(director);
    const sent = await use.send(director, contract, { staffSignerId: colleague.id });
    expect(sent.signatures).toEqual([]);
    expect(await badge(colleague.cookie)).toBe(1);
    expect(await badge(client)).toBe(waitingForClient + 1);
    expect((await use.sign(director, "agency", sent)).statusCode).toBe(403);

    await use.sign(client, "client", sent);
    const waiting = await use.detail(colleague.cookie, contract.id);
    expect(waiting.can).toMatchObject({ sign: true, edit: false });
    await testApp.mailSettled();
    testApp.mail.sent.length = 0;
    const signed = replyOf(
      await use.sign(colleague.cookie, "agency", waiting),
      contractDetailSchema,
    );
    expect(signed).toMatchObject({ status: "signed", signedBy: ["agency", "client"] });
    expect(await badge(colleague.cookie)).toBe(0);
    await testApp.mailSettled();
    // The colleague who signed last, the client and the author.
    expect(testApp.mail.sent).toHaveLength(3);
  });
});

describe("a signer who was deactivated", () => {
  it("leaves the signature to the Director, at the top of their list", async () => {
    const { f, use, director, client } = test();
    const leaver = await f.staff("admin", "Lina Leaver");
    const sent = await use.send(director, await use.create(director), {
      staffSignerId: leaver.id,
    });
    await use.sign(client, "client", sent);
    const deactivate = { active: false, handOverToId: null };
    await f.call(director, "PUT", `/api/settings/staff/${leaver.id}/active`, deactivate);
    const waiting = await use.detail(director, sent.id);
    expect(waiting.can.sign).toBe(true);
    await use.create(director, { title: "A newer draft" });
    for (const sort of ["newest", "title"])
      expect((await use.list(director, `?sort=${sort}`)).items[0]!.id).toBe(sent.id);
    const signed = await use.sign(director, "agency", waiting);
    expect(replyOf(signed, contractDetailSchema).status).toBe("signed");
  });
});

describe("a signed contract", () => {
  it("renews into a draft for as long again, and is never deleted", async () => {
    const { f, use, director, client } = test();
    const contract = await use.create(director);
    const sent = await use.send(director, contract);
    await use.sign(client, "client", sent);
    const signed = await use.detail(director, contract.id);
    expect(signed.can).toMatchObject({ renew: true, edit: false, delete: false, takeBack: false });
    const typed = { confirm: "DELETE", version: signed.version };
    expect((await f.call(director, "DELETE", use.at(contract.id), typed)).statusCode).toBe(409);
    const res = await f.call(director, "POST", use.at(contract.id, "renew"));
    const renewed = replyOf(res, contractDetailSchema, 201);
    expect(renewed).toMatchObject({
      status: "draft",
      startsOn: "2028-01-01",
      endsOn: "2028-12-31",
      signatures: [],
    });
  });

  it("shows when it ends soon and when it has ended", async () => {
    const { f, use, director, client } = test();
    const contract = await use.create(director, { title: "Short term" });
    await use.sign(client, "client", await use.send(director, contract));
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const endOn = (endsOn: string) =>
      withTenant(f.owner.db, f.acmeId, (tx) =>
        tx
          .update(contracts)
          .set({ startsOn: day(-90), endsOn })
          .where(eq(contracts.id, contract.id)),
      );
    await endOn(day(10));
    const soon = await use.list(director, "?q=short&status=ending");
    expect(soon.items[0]).toMatchObject({ status: "signed", endsSoon: true });
    expect(soon.counts).toMatchObject({ signed: 1, ending: 1 });
    await endOn(day(-3));
    const ended = await use.list(director, "?q=short&status=ended");
    expect(ended.items[0]).toMatchObject({ status: "ended", endsSoon: false });
    expect(ended.counts).toMatchObject({ signed: 0, ending: 0 });
    expect((await use.mine(client, contract.id)).status).toBe("ended");
  });

  it("leaves every step in the audit trail", async () => {
    const { f, use, director, client } = test();
    const contract = await use.create(director);
    await use.sign(client, "client", await use.send(director, contract));
    const rows = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .select({ action: auditEvents.action })
        .from(auditEvents)
        .where(eq(auditEvents.targetId, contract.id))
        .orderBy(auditEvents.createdAt),
    );
    expect(rows.map((row) => row.action)).toEqual([
      "contract.created",
      "contract.sent",
      "contract.signed",
    ]);
  });
});
