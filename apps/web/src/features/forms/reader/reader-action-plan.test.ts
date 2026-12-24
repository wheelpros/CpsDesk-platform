import type { FormActions } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { readerActionPlan } from "./reader-action-plan";

const NOTHING: FormActions = {
  edit: false,
  review: false,
  withdraw: false,
  delete: false,
  sendAgain: false,
  readResponse: false,
};
const OPEN = { edit: true, withdraw: true, delete: true, sendAgain: true };
const can = (...granted: Partial<FormActions>[]): FormActions =>
  Object.assign({}, NOTHING, ...granted);

describe("the actions of a form pop-up", () => {
  it.each([
    {
      who: "a reviewer, in review",
      status: "review",
      granted: can(OPEN, { review: true }),
      plan: {
        main: "approve",
        second: "return",
        more: ["edit", "sendAgain", "withdraw", "delete"],
      },
    },
    {
      who: "a reviewer without the client, in review",
      status: "review",
      granted: can(OPEN, { review: true, edit: false }),
      plan: { main: "approve", second: "return", more: ["sendAgain", "withdraw", "delete"] },
    },
    {
      who: "an author who can't review",
      status: "review",
      granted: can(OPEN),
      plan: { main: "edit", more: ["sendAgain", "withdraw", "delete"] },
    },
    {
      who: "an author or reviewer, returned",
      status: "returned",
      granted: can(OPEN),
      plan: { main: "edit", more: ["sendAgain", "withdraw", "delete"] },
    },
    {
      who: "an author or reviewer, with the client",
      status: "with_client",
      granted: can(OPEN),
      plan: { main: "edit", more: ["sendAgain", "withdraw", "delete"] },
    },
    {
      who: "a reviewer without the client, with the client",
      status: "with_client",
      granted: can(OPEN, { edit: false }),
      plan: { main: "sendAgain", more: ["withdraw", "delete"] },
    },
    {
      who: "the author or the Director, answered",
      status: "completed",
      granted: can({ sendAgain: true, delete: true, readResponse: true }),
      plan: { main: "export", more: ["sendAgain", "delete"] },
    },
    {
      who: "another reviewer, answered",
      status: "completed",
      granted: can({ sendAgain: true, readResponse: true }),
      plan: { main: "export", more: ["sendAgain"] },
    },
    {
      who: "an author who can't read the answers",
      status: "completed",
      granted: can({ sendAgain: true, delete: true }),
      plan: { main: "sendAgain", more: ["delete"] },
    },
    {
      who: "an author or reviewer, withdrawn",
      status: "withdrawn",
      granted: can({ sendAgain: true, delete: true }),
      plan: { main: "sendAgain", more: ["delete"] },
    },
    {
      who: "someone who may only delete",
      status: "withdrawn",
      granted: can({ delete: true }),
      plan: { main: undefined, more: ["delete"] },
    },
    {
      who: "anyone else",
      status: "with_client",
      granted: can(),
      plan: { main: undefined, more: [] },
    },
  ] as const)("for $who", ({ status, granted, plan }) => {
    expect(readerActionPlan(status, granted)).toEqual(plan);
  });
});
