import { expect, it } from "vitest";
import { READ_SCOPES, WRITE_SCOPES } from "@cpsdesk/contracts";
import { apply, confirm, prepare } from "../support/mcp/changes";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { caller } from "../support/people";

const fixture = mcpFixture(false, true, true, true);

it("hands out a post's inputs, keeps them when left out, and finishes only once they are in", async () => {
  const send = await staffConnection(fixture, [...READ_SCOPES, ...WRITE_SCOPES]);
  const userId = fixture().user.id;
  const fields = {
    title: "Inputs draft",
    clientId: null,
    platform: "Instagram",
    type: "videos",
    shape: "story",
    caption: "",
    link: null,
    priority: "high",
    dueDate: null,
    notes: null,
    teammates: [{ userId, inputs: ["caption", "link"] }],
  };
  const draft = await prepare(send, "create_content_draft", fields);
  expect(draft.summary).toContain("caption");
  const id = await apply(send, "create_content_draft", fields);
  const rest = { ...fields, id, link: "https://example.com", teammates: [{ userId }] };
  await apply(send, "update_content_draft", rest);
  const { cookie, portal } = fixture();
  const part = async () => {
    const post = await caller(portal.app, "demo")(cookie, "GET", `/api/content/${id}`);
    return post.json().teammates[0];
  };
  expect((await part()).inputs).toEqual(["caption", "link"]);

  const early = await prepare(send, "set_my_post_status", { id, status: "done" });
  expect(await confirm(send, early)).toHaveProperty("result.isError", true);
  expect((await part()).status).toBe("todo");
  await apply(send, "update_content_draft", { ...rest, caption: "Ready" });
  await apply(send, "set_my_post_status", { id, status: "done" });
  expect((await part()).status).toBe("done");
});
