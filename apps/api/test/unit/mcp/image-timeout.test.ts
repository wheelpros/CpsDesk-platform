import { expect, it } from "vitest";
import type { AccessScope } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { callTimeout } from "../../../src/modules/mcp/transport/call.service";

it("extends the budget only for authorized calls that can download an image", () => {
  const body = {
    method: "tools/call",
    params: { arguments: { imageUrl: "https://example.com/image" } },
  };
  const access = new Map<AccessScope, Set<Permission>>([
    ["content:write", new Set()],
    ["branding:write", new Set()],
    ["profile_photo:write", new Set()],
    ["content_images:write", new Set()],
  ]);
  const viewer = { access };
  for (const name of [
    "create_content_draft",
    "update_content_draft",
    "set_my_photo",
    "set_logo",
    "add_login_slide",
  ]) {
    expect(callTimeout(name, body, viewer)).toBe(20_000);
    expect(callTimeout(name, body, { access: new Map() })).toBe(6000);
  }
  expect(callTimeout("update_content_draft", {}, viewer)).toBe(6000);
  expect(callTimeout("confirm_change", body, viewer)).toBe(6000);
  expect(callTimeout("update_login_slide", body, viewer)).toBe(6000);
});
