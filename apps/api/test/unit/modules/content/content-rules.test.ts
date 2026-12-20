import { describe, expect, it } from "vitest";
import type { Permission } from "@cpsdesk/permissions";
import {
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
