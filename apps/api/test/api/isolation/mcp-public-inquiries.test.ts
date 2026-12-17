import { setTimeout as wait } from "node:timers/promises";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import {
  INQUIRY_MIN_FILL_MS,
  inquiryAttachment,
  pendingChange,
  submittedInquiry,
  type InquiryDetail,
} from "@cpsdesk/contracts";
import { inquiryFixtures, asUpdate } from "../support/inquiry-fixtures";
import { invoke } from "../support/mcp/requests";
import { replica } from "../support/mcp/replica";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { withoutAuditInsert, withoutApprovalAudit } from "../support/mcp/audit-failure.repository";
import { freshAddress, signIn, startTestApp, type TestApp } from "../support/test-app";

let portal: TestApp;
let first: Awaited<ReturnType<typeof replica>>;
let second: typeof first;
let use: ReturnType<typeof inquiryFixtures>;
let director: string;
let ip: string;
const get = "get_inquiry";
const prepare = "prepare_inquiry_submission";
const submit = "submit_inquiry_response";
const name = "Sam Lee";
const email = "sam@example.com";
const hidden = "Do not include internal notes";
const company = "Northwind\nPhone = fake\u202e";

beforeAll(async () => {
  portal = await startTestApp({ pilot: "multi", redis: true });
  use = inquiryFixtures(portal);
  director = await signIn(portal.app, "acme");
  portal.config.MCP_PUBLIC_INQUIRIES = true;
  first = await replica(portal);
  second = await replica(portal);
});
afterAll(async () => {
  await Promise.all([first?.close(), second?.close()]);
  await portal?.close();
});
beforeEach(() => {
  ip = freshAddress();
});

type Options = NonNullable<Parameters<typeof invoke>[2]>;
function request(options: Options, server = first) {
  return invoke(server.fetch, "", {
    host: "acme",
    publicInquiries: true,
    headers: { "x-forwarded-for": ip },
    ...options,
  });
}
async function rpc(options: Options, server = first) {
  const res = await request(options, server);
  expect(res.status).toBe(200);
  const body = (await res.json()) as {
    result: {
      tools: { name: string }[];
      resources: unknown[];
      contents: [{ text: string }];
      content: [{ text: string }];
      structuredContent?: unknown;
    };
  };
  return body.result;
}
async function open(slug: string) {
  return inquiryAttachment.parse((await rpc({ name: get, args: { slug } })).structuredContent);
}
function answer(form: InquiryDetail, formToken: string) {
  return {
    slug: form.slug,
    formToken,
    name,
    email,
    phone: "ignored",
    answers: { [form.questions[0]!.id]: company, [form.questions[1]!.id]: ["Brand"] },
  };
}
async function count(form: InquiryDetail) {
  return (await use.call(director, "GET", "/api/inquiries/" + form.id)).json().leadCount;
}
async function proposal() {
  const form = await use.create(director, { phoneRule: "off", reference: hidden });
  const { slug } = form;
  const formToken = (await open(slug)).formToken!;
  await wait(INQUIRY_MIN_FILL_MS);
  const result = await rpc({ name: prepare, args: answer(form, formToken) }, second);
  const {
    code,
    untrusted_content: { summary },
  } = pendingChange.parse(result.structuredContent);
  return { form, proof: { slug, formToken, code, summary } };
}

it("keeps public access off by default and offers only the public tools when enabled", async () => {
  const disabled = await portal.app.inject({
    url: "/api/mcp/public",
    method: "POST",
    headers: { host: "acme.cpsdesk.test" },
    payload: {},
  });
  expect(disabled.statusCode).toBe(404);
  expect((await request({ publicInquiries: false, name: get })).status).toBe(401);
  expect((await request({ host: "demo", name: get })).status).toBe(404);
  expect(
    (await request({ name: get, headers: { origin: "https://beta.cpsdesk.test" } })).status,
  ).toBe(403);
  const list = await rpc({ method: "tools/list", headers: { cookie: director } });
  expect(list.tools.map((tool) => tool.name)).toEqual([get, prepare, submit]);
  expect((await rpc({ method: "resources/list" })).resources).toEqual([]);
  const prompt = "answer_inquiry";
  expect(
    await rpc({ method: "prompts/get", name: prompt, params: { name: prompt } }),
  ).toHaveProperty("messages.0.content.text", expect.stringContaining("explicit agreement"));
});

it("attaches the same public questions as the page, hides closed forms and rejects fast or invalid answers", async () => {
  const form = await use.create(director, { reference: hidden, phoneRule: "off" });
  const { slug } = form;
  const uri = "cpsdesk://inquiry/" + slug;
  const resource = await rpc({ method: "resources/read", name: uri, params: { uri } });
  const data = inquiryAttachment.parse(JSON.parse(resource.contents[0].text));
  expect(data.untrusted_content).toEqual(
    (
      await portal.app.inject({
        url: "/api/public/inquiries/" + slug,
        headers: { host: "acme.cpsdesk.test" },
      })
    ).json(),
  );
  expect(JSON.stringify(data)).not.toContain(hidden);
  const args = answer(form, data.formToken!);
  expect(await rpc({ name: prepare, args })).toHaveProperty("isError", true);
  const closed = await use.create(director, { takingAnswers: false });
  expect(await open(closed.slug)).toEqual({
    warning: data.warning,
    untrusted_content: { state: "closed", title: closed.title },
  });
  await wait(INQUIRY_MIN_FILL_MS);
  for (const invalid of [
    { email: "" },
    { answers: {} },
    { answers: { ...args.answers, [form.questions[1]!.id]: ["Other"] } },
  ])
    expect(await rpc({ name: prepare, args: { ...args, ...invalid } })).toHaveProperty(
      "isError",
      true,
    );
  expect(await count(form)).toBe(0);
});

it("isolates all three operations by host, slug, visitor and summary", async () => {
  const { form, proof } = await proposal();
  const beta = inquiryFixtures(portal, "beta");
  const user = await signIn(portal.app, "beta");
  const foreign = await beta.create(user);
  for (const [tool, args] of [
    [get, {}],
    [prepare, answer(form, proof.formToken)],
    [submit, proof],
  ] as const) {
    const hiddenResults = await Promise.all(
      [foreign.slug, "bad slug!", "missing"].map((slug) =>
        rpc({ name: tool, args: { ...args, slug } }),
      ),
    );
    expect(hiddenResults[0]).toHaveProperty("isError", true);
    expect(hiddenResults[1]).toEqual(hiddenResults[0]);
    expect(hiddenResults[2]).toEqual(hiddenResults[0]);
  }
  await beta.create(user, { slug: form.slug });
  expect(
    await rpc({ host: "beta", name: prepare, args: answer(form, proof.formToken) }),
  ).toHaveProperty("isError", true);
  expect(await rpc({ host: "beta", name: submit, args: proof })).toHaveProperty("isError", true);
  for (const change of [
    { code: "a".repeat(43) },
    { summary: proof.summary + " " },
    { formToken: (await open(form.slug)).formToken },
  ])
    expect(await rpc({ name: submit, args: { ...proof, ...change } })).toHaveProperty(
      "isError",
      true,
    );
  const saved = await inspectProof(portal, proof.code, false, "acme");
  expect(saved?.row).toMatchObject({ userId: null, grantHash: null, claimedAt: null });
  for (const secret of [proof.code, proof.formToken, "ignored"])
    expect(JSON.stringify(saved)).not.toContain(secret);
  await inspectProof(portal, proof.code, true, "acme");
  expect(await rpc({ name: submit, args: proof })).toHaveProperty("isError", true);
  expect(await count(form)).toBe(0);
});

it("commits once across replicas, then replays the receipt without contact details", async () => {
  const { form, proof } = await proposal();
  expect(proof.summary).toContain("Northwind\\nPhone = fake\\u202e");
  expect(proof.summary).toContain(email);
  expect(proof.summary).not.toContain("ignored");
  expect(await count(form)).toBe(0);
  const send = { name: submit, args: proof };
  const results = await Promise.all([rpc(send), rpc(send, second)]);
  const receipt = submittedInquiry.parse((await rpc(send)).structuredContent);
  expect(receipt.untrusted_content).toEqual({ thankYou: form.thankYou });
  expect(results.map((result) => result.structuredContent)).toContainEqual(receipt);
  expect(await count(form)).toBe(1);
  expect(await use.latestLead(director, form)).toMatchObject({
    name,
    email,
    source: "ai",
    phone: null,
    answers: [{ text: company }, { choices: ["Brand"] }],
  });
  const saved = await inspectProof(portal, proof.code, false, "acme");
  expect(saved?.calls).toHaveLength(4);
  expect(
    saved?.calls.every(
      (c) => c.actorId === null && c.applicationId === null && c.grantHash === null,
    ),
  ).toBe(true);
  expect(saved?.events).toEqual([{ action: "inquiry.answered", requestId: expect.any(String) }]);
  expect(saved?.row.details).toBeNull();
  for (const secret of [email, name, proof.code, proof.formToken])
    expect(JSON.stringify(saved)).not.toContain(secret);
});

it("requires a new review after the form changes", async () => {
  const { form, proof } = await proposal();
  expect(
    (
      await use.call(
        director,
        "PUT",
        "/api/inquiries/" + form.id,
        asUpdate(form, { title: "Changed" }),
      )
    ).statusCode,
  ).toBe(200);
  expect(await rpc({ name: submit, args: proof })).toHaveProperty("isError", true);
  expect(await count(form)).toBe(0);
});

it("rejects a prepared answer if the form closes", async () => {
  const { form, proof } = await proposal();
  const closed = await use.call(director, "POST", "/api/inquiries/" + form.id + "/status", {
    status: "closed",
  });
  expect(closed.statusCode).toBe(200);
  expect(await rpc({ name: submit, args: proof })).toHaveProperty("isError", true);
  expect(await count(form)).toBe(0);
});

it("withholds reads without activity and rolls back the lead without Tracking", async () => {
  const { form, proof } = await proposal();
  const result = await withoutAuditInsert(portal, () =>
    request({ name: get, args: { slug: form.slug } }),
  );
  expect(result.status).toBe(500);
  expect(await result.text()).not.toContain(form.title);
  const send = { name: submit, args: proof };
  expect(await withoutApprovalAudit(portal, () => rpc(send))).toHaveProperty("isError", true);
  expect((await rpc(send, second)).content[0].text).toContain("Outcome unknown");
  expect(await count(form)).toBe(0);
});

it("rolls back the lead and Tracking if activity cannot be committed", async () => {
  const { form, proof } = await proposal();
  const reply = await withoutAuditInsert(portal, () => request({ name: submit, args: proof }));
  expect(reply.status).toBe(500);
  expect((await inspectProof(portal, proof.code, false, "acme"))?.events).toEqual([]);
  expect(await count(form)).toBe(0);
});

it("shares the submission limit between replicas", async () => {
  for (let i = 0; i < 10; i++) await request({ name: submit });
  const limited = await request({ name: submit }, second);
  expect(limited.status).toBe(429);
  expect(limited.headers.has("retry-after")).toBe(true);
});
