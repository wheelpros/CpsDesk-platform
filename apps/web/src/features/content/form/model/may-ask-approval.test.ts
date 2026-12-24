import { describe, expect, it } from "vitest";
import type { StaffPost } from "@cpsdesk/contracts";
import { mayAskApproval } from "./may-ask-approval";

const options = {
  clients: [
    { id: "own", name: "Own", canAskApproval: true },
    { id: "other", name: "Other", canAskApproval: false },
  ],
};
const post = (clientId: string, askApproval: boolean) =>
  ({
    client: { id: clientId, name: "Client" },
    can: { edit: true, manage: true, publish: true, askApproval, setOwnStatus: false },
  }) satisfies Pick<StaffPost, "client" | "can">;

describe("mayAskApproval", () => {
  it("goes by the client for a new post, and never for a public one", () => {
    expect(mayAskApproval(options, undefined, "own")).toBe(true);
    expect(mayAskApproval(options, undefined, "other")).toBe(false);
    expect(mayAskApproval(options, undefined, "")).toBe(false);
  });

  it("goes by the saved post, even for someone who may publish", () => {
    expect(mayAskApproval(options, post("own", false), "own")).toBe(false);
    expect(mayAskApproval(options, post("other", true), "other")).toBe(true);
  });

  it("goes by the new client once the post's client changes", () => {
    expect(mayAskApproval(options, post("own", true), "other")).toBe(false);
  });
});
