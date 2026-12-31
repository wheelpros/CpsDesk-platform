import { describe, expect, it } from "vitest";
import { contractDetailSchema, myContractSchema } from "@cpsdesk/contracts";
import { PDF, png } from "../support/library-fixtures";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { replyOf } from "../support/reply";
import { contractsTest } from "./contracts-fixture";

const test = contractsTest();
const stored = () => (test().testApp.store as MemoryObjectStore).objects;

describe("a PDF to sign", () => {
  it("is kept as a draft, read by both sides once sent, and signed like any other", async () => {
    const { f, use, director, client } = test();
    const contract = await use.upload(director);
    expect(contract).toMatchObject({ status: "draft", source: "pdf", signedBy: [] });
    expect(contract.file).toMatchObject({ name: "agreement.pdf", sizeBytes: PDF.length });
    expect(contract.can).toMatchObject({ edit: true, copy: false, delete: true });
    const { previewUrl, downloadUrl } = contract.file!;
    expect((await f.call(client, "GET", previewUrl)).statusCode).toBe(404);

    const sent = await use.send(director, contract);
    const preview = await f.call(client, "GET", previewUrl);
    expect(preview.rawPayload.equals(PDF)).toBe(true);
    expect(preview.headers).toMatchObject({
      "content-type": "application/pdf",
      "cache-control": "private, no-cache",
      "content-security-policy": "default-src 'none'; sandbox",
    });
    const download = await f.call(client, "GET", downloadUrl);
    expect(download.statusCode).toBe(302);
    expect(download.headers.location).toContain("agreement.pdf");
    const signed = replyOf(await use.sign(client, "client", sent), myContractSchema);
    expect(signed.file?.name).toBe("agreement.pdf");
  });

  it("can be swapped while it is being prepared, and the old file goes", async () => {
    const { use, director } = test();
    const contract = await use.upload(director);
    const before = stored().size;
    const swap = (version: number) =>
      use.sendPdf(director, use.at(contract.id, "file"), { version }, { name: "final.pdf" });
    const swapped = replyOf(await swap(contract.version), contractDetailSchema, 201);
    expect(swapped.file!.name).toBe("final.pdf");
    expect(stored().size).toBe(before);
    expect((await swap(contract.version)).statusCode).toBe(409);
    expect(stored().size).toBe(before);
    const sent = await use.send(director, swapped);
    expect((await swap(sent.version)).statusCode).toBe(409);
  });

  it("goes with its draft, and with its client", async () => {
    const { f, use, director } = test();
    const before = stored().size;
    const contract = await use.upload(director);
    const typed = { confirm: "DELETE", version: contract.version };
    await f.call(director, "DELETE", use.at(contract.id), typed);
    expect(stored().size).toBe(before);

    await use.upload(director, { clientId: f.blueDune });
    expect(stored().size).toBe(before + 1);
    const [blueDune] = (await f.call(director, "GET", "/api/clients?q=Blue")).json().items;
    const removed = await f.call(director, "DELETE", `/api/clients/${f.blueDune}`, {
      confirm: "DELETE",
      ownerEmail: blueDune.ownerEmail,
    });
    expect(removed.statusCode, removed.body).toBe(204);
    expect(stored().size).toBe(before);
  });
});

describe("a contract signed on paper", () => {
  it("counts as signed by both sides, and a wrong upload can be taken out", async () => {
    const { f, use, director, client } = test();
    const contract = await use.upload(director, { source: "paper", title: "Old paper" });
    expect(contract).toMatchObject({
      status: "signed",
      signedBy: ["agency", "client"],
      signatures: [],
      reminderDays: 30,
    });
    expect(contract.can).toMatchObject({ renew: true, copy: false, edit: false, delete: true });
    expect((await use.mine(client, contract.id)).file?.name).toBe("agreement.pdf");
    const swap = use.sendPdf(director, use.at(contract.id, "file"), { version: 1 });
    expect((await swap).statusCode).toBe(409);
    const typed = { confirm: "DELETE", version: contract.version };
    expect((await f.call(director, "DELETE", use.at(contract.id), typed)).statusCode).toBe(204);
  });

  const details = {
    title: "Support plan",
    type: "support",
    price: "SAR 9,000",
    startsOn: "2027-02-01",
    endsOn: "2028-01-31",
  };

  it("can have its details put right, which its history and Tracking keep", async () => {
    const { f, use, director, client } = test();
    const contract = await use.upload(director, { source: "paper", title: "Suport plan" });
    expect(contract.can.correct).toBe(true);
    const url = use.at(contract.id, "details");
    const input = { ...details, version: contract.version };
    const saved = replyOf(await f.call(director, "PUT", url, input), contractDetailSchema);
    expect(saved).toMatchObject({ ...details, status: "signed", file: contract.file });
    expect(saved.history.map(({ kind }) => kind)).toEqual(["corrected", "uploaded"]);
    expect(await use.mine(client, contract.id)).toMatchObject({ title: details.title });

    const [event] = (await f.call(director, "GET", "/api/audit-events?area=files")).json().items;
    expect(event).toMatchObject({ action: "contract.corrected" });
    expect(JSON.stringify(event)).toContain("Suport plan");

    expect((await f.call(director, "PUT", url, input)).statusCode).toBe(409);
    const backwards = { ...input, version: saved.version, endsOn: details.startsOn };
    expect((await f.call(director, "PUT", url, backwards)).statusCode).toBe(400);
  });

  it("is the only kind that can, and only by someone who may write contracts", async () => {
    const { f, use, director, client } = test();
    const correct = (cookie: string, { id, version }: { id: string; version: number }) =>
      f.call(cookie, "PUT", use.at(id, "details"), { ...details, version });
    const pdf = await use.upload(director);
    expect(pdf.can.correct).toBe(false);
    expect((await correct(director, pdf)).statusCode).toBe(409);

    const paper = await use.upload(director, { source: "paper" });
    const reader = await f.staff("account_manager", "Rana Reader");
    await use.assign(reader.id);
    expect((await use.detail(reader.cookie, paper.id)).can.correct).toBe(false);
    expect((await correct(reader.cookie, paper)).statusCode).toBe(403);
    expect((await correct(client, paper)).statusCode).toBe(403);
  });
});

describe("what can be uploaded", () => {
  it("is only a real PDF, with its details, from someone who may write contracts", async () => {
    const { f, use, director } = test();
    const before = stored().size;
    const upload = "/api/contracts/upload";
    const picture = { name: "contract.pdf", content: await png() };
    const fake = await use.sendPdf(director, upload, use.uploadOptions(), picture);
    expect(fake.statusCode).toBe(415);
    const backwards = use.uploadOptions({ endsOn: "2026-01-01" });
    expect((await use.sendPdf(director, upload, backwards)).statusCode).toBe(400);
    const nowhere = use.uploadOptions({ clientId: crypto.randomUUID() });
    expect((await use.sendPdf(director, upload, nowhere)).statusCode).toBe(404);
    const reader = await f.staff("super_admin", "Rami Reader");
    expect((await use.sendPdf(reader.cookie, upload, use.uploadOptions())).statusCode).toBe(403);
    expect(stored().size).toBe(before);
  });
});
