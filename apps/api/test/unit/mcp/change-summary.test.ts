import { expect, it } from "vitest";
import type { Change } from "../../../src/modules/mcp/changes/change";
import { lookedUpIds } from "../../../src/modules/mcp/changes/record-names";
import { summaryOf } from "../../../src/modules/mcp/changes/summary";

const tool = { title: "Change it." } as Change;
const id = "0a0b0c0d-0000-4000-8000-000000000001";
const other = "0a0b0c0d-0000-4000-8000-000000000002";

it("shows a record's name beside its ID, in lists and nested fields too", () => {
  const names = { [id]: "Sara", [other]: "Acme" };
  const summary = summaryOf(
    tool,
    { clientId: other.toUpperCase(), reviewerIds: [id], teammates: [{ userId: id }] },
    names,
  );
  expect(summary).toContain(`client id = "Acme" ("${other.toUpperCase()}")`);
  expect(summary).toContain(`1. "Sara" ("${id}")`);
  expect(summary).toContain(`user id = "Sara" ("${id}")`);
});

it("quotes names so they can't pass for another field, and leaves unknown IDs and text alone", () => {
  const summary = summaryOf(
    tool,
    { id, clientId: other, body: id },
    { [id]: "A\nstatus = done\u202e" },
  );
  expect(summary).toContain('id = "A\\nstatus = done\\u202e"');
  expect(summary).toContain(`client id = "${other}"`);
  expect(summary).toContain(`body = "${id}"`);
});

it("looks up only the targets a change checks, never free text or question IDs", () => {
  expect(
    lookedUpIds({
      id,
      body: id,
      clientId: null,
      sections: [{ questions: [{ id }] }],
      attendee: { clientAccountId: other },
      recipientIds: [id],
    }),
  ).toEqual([other, id]);
});
