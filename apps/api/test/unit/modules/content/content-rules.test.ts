import { describe, expect, it } from "vitest";
import type { Permission } from "@cpsdesk/permissions";
import {
  canAskApproval,
  canCreate,
  canEditPost,
  canManagePost,
  canPublish,
} from "../../../../src/modules/content/content-rules";
import type { StaffViewer } from "../../../../src/modules/content/content-viewer";

const viewer = (...holds: Permission[]): StaffViewer => ({
  kind: "staff",
  id: "me",
  holds: new Set(["pages.content", ...holds]),
});
const post = (status: "draft" | "published", isOnPost = false) => ({ status, isOnPost });

describe("editing a post", () => {
  it("opens drafts to the people on them and to holders of content.edit", () => {
    expect(canEditPost(viewer(), post("draft"))).toBe(false);
    expect(canEditPost(viewer(), post("draft", true))).toBe(true);
    expect(canEditPost(viewer("content.edit"), post("draft"))).toBe(true);
  });

  it("keeps scheduled and live posts for publishers", () => {
    expect(canEditPost(viewer("content.edit"), post("published", true))).toBe(false);
    expect(canEditPost(viewer("content.publish"), post("published"))).toBe(true);
  });
});

describe("content.edit", () => {
  it("gives no say over the team, deletion, creating or publishing", () => {
    const editor = viewer("content.edit");
    expect(canManagePost(editor, { createdBy: "x", status: "draft" })).toBe(false);
    expect(canCreate(editor)).toBe(false);
    expect(canPublish(editor)).toBe(false);
  });
});

describe("asking the client to approve", () => {
  const theirs = { clientAccountId: "client", isOnPost: true, isOnClientTeam: true };

  it("needs content.ask_approval, which content.publish doesn't stand in for", () => {
    expect(canAskApproval(viewer(), theirs)).toBe(false);
    expect(canAskApproval(viewer("content.publish"), theirs)).toBe(false);
    expect(canAskApproval(viewer("content.ask_approval"), theirs)).toBe(true);
  });

  it("still needs a publisher, or a place on both the post and the client's team", () => {
    const asker = viewer("content.ask_approval");
    expect(canAskApproval(asker, { ...theirs, isOnPost: false })).toBe(false);
    expect(canAskApproval(asker, { ...theirs, isOnClientTeam: false })).toBe(false);
    const publisher = viewer("content.ask_approval", "content.publish");
    const elsewhere = { ...theirs, isOnPost: false, isOnClientTeam: false };
    expect(canAskApproval(publisher, elsewhere)).toBe(true);
    expect(canAskApproval(publisher, { ...elsewhere, clientAccountId: null })).toBe(false);
  });
});
