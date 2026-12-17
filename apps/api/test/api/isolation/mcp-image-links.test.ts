import { multipartFile } from "../support/multipart";
import { hostOf, originOf } from "../support/test-app";
import { pngOf } from "../settings/settings-calls";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { expect, it, beforeAll, afterAll, vi } from "vitest";
import sharp from "sharp";
import { IMAGE_SCOPES, READ_SCOPES, WRITE_SCOPES } from "@cpsdesk/contracts";
import { ImageLinks } from "../../../src/core/storage/image/image-links";
import { ConfirmationRepository } from "../../../src/modules/mcp/changes/confirmation.repository";
import { caller, signInAs, agencyIdOf } from "../support/people";
import { mcpFixture } from "../support/mcp/fixture";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { staffConnection } from "../support/mcp/staff-reads";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { allowApps, everyApp } from "../support/mcp/policy";

const fixture = mcpFixture(false, true, true, true, true);
const imageUrl = "https://images.example.com/secret-path?token=secret-token";
const post = {
  title: "New draft",
  clientId: null,
  platform: null,
  type: "videos",
  shape: "story",
  caption: "Launch",
  link: null,
  priority: "high",
  dueDate: null,
  notes: null,
  teammates: [],
  imageUrl,
};
let send: Send;
const download = vi.spyOn(ImageLinks.prototype, "prepare");
beforeAll(async () => {
  const bytes = await sharp({ create: { width: 12, height: 8, channels: 3, background: "red" } })
    .png()
    .toBuffer();
  download.mockImplementation(async (source) => source.convert(bytes));
  send = await staffConnection(fixture, [...READ_SCOPES, ...WRITE_SCOPES, ...IMAGE_SCOPES]);
});
afterAll(() => {
  download.mockRestore();
});

async function get(path: string) {
  const { portal, cookie } = fixture();
  const response = await caller(portal.app, "demo")(cookie, "GET", "/api/" + path);
  expect(response.statusCode, path).toBe(200);
  return response.json();
}

it("lists the complete approved catalog inside the discovery budget", async () => {
  const response = await send({ method: "tools/list" });
  expect(response.status).toBe(200);
  const text = await response.text();
  expect(Buffer.byteLength(text)).toBeLessThanOrEqual(65536);
  expect(text).toContain("set_my_photo");
  expect(text).toContain("remove_login_slide");
  expect(text).toContain("imageUrl");
});

it("stores only the converted image, binds it to the exact summary and applies it once across replicas", async () => {
  const { portal, user } = fixture();
  const original = await get("settings/branding");
  const proof = await prepare(send, "set_logo", { variant: "light", imageUrl });
  expect(proof.summary).toContain("images.example.com");
  expect(proof.summary).not.toContain("secret");
  expect(await get("settings/branding")).toEqual(original);
  const record = await inspectProof(portal, proof.code);
  expect(JSON.stringify(record)).not.toContain("secret");
  expect(await inspectProof(portal, proof.code, false, "beta")).toBeUndefined();
  expect(await confirm(send, { ...proof, summary: proof.summary + "!" })).toHaveProperty(
    "result.isError",
    true,
  );
  const result = await (await send({ name: "confirm_change", args: proof }, true)).json();
  expect(result).toHaveProperty("result.structuredContent.status", "applied");
  expect(await confirm(send, proof)).toHaveProperty("result.structuredContent.status", "applied");
  expect(download).toHaveBeenCalledTimes(1);
  expect((await get("settings/branding")).logoUrl).not.toEqual(original.logoUrl);
  const used = await inspectProof(portal, proof.code);
  expect(used?.row.details).toBeNull();
  expect(used?.events.map((e) => e.action)).toEqual(["agency.logo_changed"]);
  expect(await apply(send, "set_my_photo", { imageUrl })).toBe(user.id);
  const photo = await caller(portal.app, "demo")(
    fixture().cookie,
    "GET",
    "/api/people/" + user.id + "/photo",
  );
  expect(await sharp(photo.rawPayload).metadata()).toMatchObject({
    width: 512,
    height: 512,
    format: "webp",
  });
});

it("adds, edits, orders and removes slides through Settings and rejects stale edits", async () => {
  const path = "settings/slides";
  const id = await apply(send, "add_login_slide", { title: "Welcome", subtitle: null, imageUrl });
  const fields = { id, title: "Updated", subtitle: null, hidden: true };
  const pending = await prepare(send, "remove_login_slide", { id });
  expect(pending.summary).toContain('id = "Welcome" (');
  await apply(send, "update_login_slide", fields);
  expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
  const items = (await get(path)).items;
  expect(items).toContainEqual(expect.objectContaining(fields));
  const ids = items.map((s: { id: string }) => s.id).reverse();
  const { summary } = await prepare(send, "reorder_login_slides", { ids });
  expect(summary).toContain('1. "Updated" (');
  await apply(send, "reorder_login_slides", { ids });
  expect((await get(path)).items[0].id).toBe(id);
  await apply(send, "remove_login_slide", { id });
  expect((await get(path)).items).not.toContainEqual(expect.objectContaining({ id }));
});

it("appends one converted image to a new or existing unscheduled draft", async () => {
  const id = await apply(send, "create_content_draft", post);
  expect(await get("content/" + id)).toMatchObject({
    published: false,
    images: [{ name: "image.webp" }],
  });
  await apply(send, "update_content_draft", { ...post, id });
  expect((await get("content/" + id)).images).toHaveLength(2);
});

it("erases unconfirmed image data through normal expiry cleanup", async () => {
  const { portal } = fixture();
  const proof = await prepare(send, "set_my_photo", { imageUrl });
  expect((await inspectProof(portal, proof.code, true))?.row.details).toHaveProperty("image");
  expect(await confirm(send, proof)).toHaveProperty("result.isError", true);
  await portal.app.get(ConfirmationRepository).prune(await agencyIdOf(portal.app, "demo"));
  expect(await inspectProof(portal, proof.code)).toBeUndefined();
});

it("rejects a different agency's draft or slide and arbitrary user targeting before fetching", async () => {
  const { portal } = fixture();
  const beta = await signInAs(portal.app, "director", "beta");
  const other = caller(portal.app, "beta");
  const { payload, contentType } = multipartFile(
    "image",
    { name: "photo.png", type: "image/png", content: await pngOf() },
    { title: "Other agency" },
  );
  const slide = await portal.app.inject({
    method: "POST",
    url: "/api/settings/slides",
    payload,
    headers: {
      host: hostOf("beta"),
      origin: originOf("beta"),
      cookie: beta,
      "content-type": contentType,
    },
  });
  expect(slide.statusCode).toBe(201);
  const slideId = slide.json().id;
  const clientId = (await other(beta, "GET", "/api/clients")).json().items[0].id;
  const draft = await other(beta, "POST", "/api/content", {
    ...post,
    imageUrl: undefined,
    clientId,
    date: null,
    time: null,
    publishNow: false,
  });
  expect(draft.statusCode).toBe(201);
  const foreignPost = draft.json().id;
  const id = (await other(beta, "GET", "/api/auth/me")).json().id;
  download.mockClear();
  for (const [name, args] of [
    ["set_my_photo", { imageUrl, userId: id }],
    ["set_logo", { imageUrl, variant: "dark", agencyId: id }],
    ["add_login_slide", { title: "Title", subtitle: null, imageUrl, agencyId: id }],
    ["update_login_slide", { id: slideId, title: "Other", subtitle: null, hidden: false }],
    ["remove_login_slide", { id: slideId }],
    ["reorder_login_slides", { ids: [slideId] }],
    ["create_content_draft", { ...post, clientId }],
    ["update_content_draft", { ...post, id: foreignPost }],
  ] as const) {
    expect(await (await send({ name, args })).json(), name).not.toHaveProperty(
      "result.structuredContent",
    );
  }
  expect(download).not.toHaveBeenCalled();
});

it("removes a stored image when the receipt and the draft roll back together", async () => {
  const { portal } = fixture();
  const separate = await staffConnection(fixture, ["content:write", "content_images:write"]);
  const proof = await prepare(separate, "create_content_draft", post);
  const put = vi.spyOn(portal.store, "put");
  try {
    await withoutAuditInsert(portal, () => separate({ name: "confirm_change", args: proof }));
    expect(put).toHaveBeenCalledOnce();
    expect(await portal.store.get(put.mock.calls[0]![0])).toBeNull();
    expect((await inspectProof(portal, proof.code))?.row.result).toBeNull();
  } finally {
    put.mockRestore();
  }
});

it("allows staff to set only their own photo without giving them branding access", async () => {
  const { portal } = fixture();
  const admin = await signInAs(portal.app, "admin", "demo");
  const mine = await staffConnection(fixture, ["profile_photo:write"], admin);
  const tools = await (await mine({ method: "tools/list" })).text();
  expect(tools).toContain("set_my_photo");
  expect(tools).not.toContain("set_logo");
  expect(
    await (await mine({ name: "set_logo", args: { imageUrl, variant: "light" } })).json(),
  ).not.toHaveProperty("result.structuredContent");
  const user = (await caller(portal.app, "demo")(admin, "GET", "/api/auth/me")).json();
  expect(await apply(mine, "set_my_photo", { imageUrl })).toBe(user.id);
});

it("keeps old draft approvals text only and checks app policy again on confirmation", async () => {
  const { portal } = fixture();
  download.mockClear();
  const textOnly = await staffConnection(fixture, ["content:write"]);
  expect(await (await textOnly({ method: "tools/list" })).text()).not.toContain("imageUrl");
  expect(
    await (await textOnly({ name: "create_content_draft", args: post })).json(),
  ).not.toHaveProperty("result.structuredContent");
  expect(download).not.toHaveBeenCalled();
  const pictures = await staffConnection(fixture, ["content:write", "content_images:write"]);
  const proof = await prepare(pictures, "create_content_draft", post);
  await allowApps(portal, everyApp, "demo", ["content:write"]);
  expect(await confirm(pictures, proof)).toHaveProperty("result.isError", true);
});
