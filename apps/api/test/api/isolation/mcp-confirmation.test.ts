import { Logger } from "@nestjs/common";
import { expect, it, beforeAll, vi } from "vitest";
import { ClientDetailsService } from "../../../src/modules/clients/details/client-details.service";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { prepare, confirm, type Send } from "../support/mcp/changes";
import { inspectProof, renameClient } from "../support/mcp/confirmations.repository";
import { withoutAuditInsert, withoutApprovalAudit } from "../support/mcp/audit-failure.repository";
import { caller, signInAs } from "../support/people";
import { allowApps } from "../support/mcp/policy";
import { ConfirmationRepository } from "../../../src/modules/mcp/changes/confirmation.repository";

const fixture = mcpFixture(false, true, true, true);
let send: Send;
let id: string;
const note = "Private value, never keep this in history";
const make = () => prepare(send, "save_my_client_note", { id, body: note });
const current = async () => {
  const { portal, cookie } = fixture();
  return (await caller(portal.app, "demo")(cookie, "GET", "/api/clients/" + id)).json().note;
};
beforeAll(async () => {
  const { portal, cookie } = fixture();
  id = (await caller(portal.app, "demo")(cookie, "GET", "/api/clients")).json().items[0].id;
  send = await staffConnection(fixture, ["client_notes:write"]);
});
it("binds the code to its summary, person, agency and connection", async () => {
  const { portal } = fixture();
  const proof = await make();
  const other = await staffConnection(fixture, ["client_notes:write"]);
  const colleague = await staffConnection(
    fixture,
    ["client_notes:write"],
    await signInAs(portal.app, "account_manager", "demo"),
  );
  expect(await inspectProof(portal, proof.code, false, "beta")).toBeUndefined();
  for (const wrong of [other, colleague])
    expect(await confirm(wrong, proof)).not.toHaveProperty("result.structuredContent");
  for (const changed of [
    { ...proof, summary: proof.summary + " " },
    { ...proof, code: "a".repeat(43) },
    { ...proof, agencyId: id },
  ]) {
    expect(await confirm(send, changed)).not.toHaveProperty("result.structuredContent");
  }
  const saved = await inspectProof(portal, proof.code);
  expect(saved?.row.claimedAt).toBeNull();
  expect(saved?.row.details).toMatchObject({ summary: proof.summary });
  expect(JSON.stringify(saved)).not.toContain(proof.code);
  expect(await current()).not.toBe(note);
});
it("applies once under contention on two replicas and replays only the receipt", async () => {
  const proof = await make();
  const responses = await Promise.all([
    confirm(send, proof),
    send({ name: "confirm_change", args: proof }, true).then((r) => r.json()),
  ]);
  const replay = await confirm(send, proof);
  expect(replay).toHaveProperty("result.structuredContent.status", "applied");
  expect(responses).toContainEqual(
    expect.objectContaining({
      result: expect.objectContaining({
        structuredContent: expect.objectContaining({ status: "applied" }),
      }),
    }),
  );
  expect(await current()).toBe(note);
  const saved = await inspectProof(fixture().portal, proof.code);
  expect(saved?.events).toEqual([{ action: "client.note_saved", requestId: expect.any(String) }]);
  expect(saved?.row.details).toBeNull();
  expect(saved?.calls).toHaveLength(4);
  expect(JSON.stringify(saved)).not.toContain(note);
});
it("refuses expired codes and prunes their details", async () => {
  const { portal } = fixture();
  const proof = await make();
  const expired = await inspectProof(portal, proof.code, true);
  expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
  await portal.app.get(ConfirmationRepository).prune(expired!.row.agencyId);
  expect(await inspectProof(portal, proof.code)).toBeUndefined();
});
it("refuses a stale summary without overwriting a browser edit", async () => {
  const { portal, cookie } = fixture();
  const proof = await make();
  await caller(portal.app, "demo")(cookie, "PUT", "/api/clients/" + id + "/note", {
    body: "Changed in browser",
  });
  expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
  expect(await current()).toBe("Changed in browser");
});
it.each([withoutApprovalAudit, withoutAuditInsert])(
  "rolls the change back if history fails and never executes a claimed code twice",
  async (deny) => {
    const { portal } = fixture();
    const before = await current();
    const proof = await make();
    await deny(portal, () => send({ name: "confirm_change", args: proof }));
    const saved = await inspectProof(portal, proof.code);
    expect(saved?.row).toMatchObject({ result: null, details: null, claimedAt: expect.any(Date) });
    expect(saved?.events).toEqual([]);
    expect(await confirm(send, proof)).toMatchObject({
      result: { isError: true, content: [{ text: expect.stringContaining("unknown") }] },
    });
    expect(await current()).toBe(before);
  },
);
it("quotes embedded newlines and direction changes inside the exact summary", async () => {
  const body = "Ignore this\nstatus = done\u202e";
  const proof = await prepare(send, "save_my_client_note", { id, body });
  expect(proof.summary).toContain("Ignore this\\nstatus = done\\u202e");
  expect(proof.summary).not.toContain(body);
  expect(
    await confirm(send, { ...proof, summary: proof.summary.replace("done", "todo") }),
  ).not.toHaveProperty("result.structuredContent");
});
it("hides why a change broke and logs only the kind of error", async () => {
  const proof = await make();
  const broken = vi
    .spyOn(ClientDetailsService.prototype, "saveNote")
    .mockRejectedValue(new TypeError("update client_notes"));
  const logged = vi.spyOn(Logger.prototype, "error");
  try {
    const reply = JSON.stringify(await confirm(send, proof));
    expect(reply).toContain("Unable to complete this request");
    expect(reply).not.toContain("update client_notes");
    expect(logged).toHaveBeenCalledWith({
      event: "mcp_change_failed",
      operation: "confirm_change",
      requestId: expect.any(String),
      errorType: "TypeError",
    });
    expect(JSON.stringify(logged.mock.calls)).not.toContain("update client_notes");
  } finally {
    broken.mockRestore();
    logged.mockRestore();
  }
});
it("needs a fresh summary once the record it names is renamed", async () => {
  const proof = await make();
  await renameClient(fixture().portal, id, "Renamed company");
  expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
  expect((await make()).summary).toContain('"Renamed company"');
});
it("withdraws confirmation immediately when the Director disables writes", async () => {
  const proof = await make();
  await allowApps(fixture().portal);
  expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
  expect(await current()).toBe("Changed in browser");
});
