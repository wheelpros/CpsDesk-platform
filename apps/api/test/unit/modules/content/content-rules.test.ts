import { describe, expect, it } from "vitest";
import type { Permission } from "@cpsdesk/permissions";
import {
  canAskApproval,
  canCreate,
  canEditPost,
  canManagePost,
  canPublish,
  postInputLock,
} from "../../../../src/modules/content/content-rules";
import type { StaffViewer } from "../../../../src/modules/content/content-viewer";

const viewer = (...holds: Permission[]): StaffViewer => ({
  kind: "staff",
  id: "me",
  holds: new Set(["pages.content", ...holds]),
});
const post = (status: "draft" | "published", createdBy = "someone else") => ({
  status,
  createdBy,
  clientAccountId: "client" as string | null,
  isOnClientTeam: true,
});

describe("editing a post", () => {
  it("opens drafts to their author and to holders of content.edit", () => {
    expect(canEditPost(viewer(), post("draft"))).toBe(false);
    expect(canEditPost(viewer(), post("draft", "me"))).toBe(true);
    expect(canEditPost(viewer("content.edit"), post("draft"))).toBe(true);
  });

  it("keeps scheduled and live posts for publishers", () => {
    expect(canEditPost(viewer("content.edit"), post("published", "me"))).toBe(false);
    expect(canEditPost(viewer("content.publish"), post("published"))).toBe(true);
  });

  it("is closed to whoever can't reach the post's client, even its author or a publisher", () => {
    const elsewhere = { ...post("draft", "me"), isOnClientTeam: false };
    expect(canEditPost(viewer("content.edit"), elsewhere)).toBe(false);
    expect(canEditPost(viewer("content.publish"), elsewhere)).toBe(false);
    expect(canEditPost(viewer("clients.view_all"), elsewhere)).toBe(true);
    expect(canEditPost(viewer(), { ...elsewhere, clientAccountId: null })).toBe(true);
  });
});

describe("a teammate's inputs", () => {
  it("are locked during the client's review and once scheduled or live", () => {
    expect(postInputLock({ approval: null, status: "draft" })).toBeNull();
    expect(postInputLock({ approval: "pending", status: "draft" })).toBe("review");
    expect(postInputLock({ approval: "approved", status: "draft" })).toBeNull();
    expect(postInputLock({ approval: null, status: "published" })).toBe("published");
  });

  it("open again when the client asks for changes", () => {
    expect(postInputLock({ approval: "changes_requested", status: "draft" })).toBeNull();
    expect(postInputLock({ approval: "changes_requested", status: "published" })).toBeNull();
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
