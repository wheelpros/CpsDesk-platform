import { beforeAll, describe, expect, it } from "vitest";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";
import { multipartFile } from "../support/multipart";
import { originOf } from "../support/test-app";
import { pngOf } from "../settings/settings-calls";

const agencies = twoAgencies();
const { call } = agencies;

const beta = {} as { slideId: string; departmentId: string; adminId: string };

beforeAll(async () => {
  const { payload, contentType } = multipartFile(
    "image",
    { name: "b.png", type: "image/png", content: await pngOf() },
    { title: "Beta's slide" },
  );
  const slide = await agencies.testApp.app.inject({
    method: "POST",
    url: "/api/settings/slides",
    payload,
    headers: {
      host: host("beta"),
      origin: originOf("beta"),
      cookie: agencies.cookies.beta!,
      "content-type": contentType,
    },
  });
  expect(slide.statusCode, slide.body).toBe(201);
  beta.slideId = slide.json().id;
  const department = await call("POST", "/api/settings/departments", host("beta"), {
    name: "Beta team",
  });
  beta.departmentId = department.json().id;
  const staff = (await call("GET", "/api/settings/staff", host("beta"))).json().items;
  beta.adminId = staff.find((person: { role: string }) => person.role === "admin").id;
});

describe("settings across agencies", () => {
  it("never changes or shows another agency's slide, department or staff member", async () => {
    const { slideId, departmentId, adminId } = beta;
    const staffEdit = {
      name: "Taken",
      role: "admin",
      departmentId: null,
      reportsToId: null,
      version: 1,
    };
    for (const [method, path, payload] of [
      ["PUT", `/api/settings/slides/${slideId}`, { title: "Taken", subtitle: null, hidden: true }],
      ["DELETE", `/api/settings/slides/${slideId}`, undefined],
      ["GET", `/api/agency/slides/${slideId}/image`, undefined],
      ["PUT", `/api/settings/departments/${departmentId}`, { name: "Taken" }],
      ["PUT", `/api/settings/departments/${departmentId}/archived`, { archived: true }],
      ["PUT", `/api/settings/staff/${adminId}`, staffEdit],
      ["PUT", `/api/settings/staff/${adminId}/active`, { active: false }],
      ["POST", `/api/settings/staff/${adminId}/invitation`, undefined],
      ["DELETE", `/api/settings/staff/${adminId}/invitation`, undefined],
      ["PUT", `/api/settings/staff/${adminId}/email`, { email: "taken@acme.test" }],
      ["DELETE", `/api/settings/staff/${adminId}/email`, undefined],
      ["GET", `/api/settings/staff/${adminId}/holdings`, undefined],
      ["GET", `/api/settings/staff/${adminId}/role-change?role=super_admin`, undefined],
      ["GET", `/api/settings/permissions/people/${adminId}`, undefined],
      [
        "PUT",
        `/api/settings/permissions/people/${adminId}`,
        { changes: [{ permission: "clients.delete", allowed: true }] },
      ],
    ] as const) {
      const res = await call(method, path, host("acme"), payload);
      expect(res.statusCode, `${method} ${path}`).toBe(404);
    }
    const slides = (await call("GET", "/api/settings/slides", host("beta"))).json().items;
    expect(slides[0]).toMatchObject({ title: "Beta's slide", hidden: false });
  });

  it("never lists another agency's slides, departments, staff or choices", async () => {
    const reads = {
      slides: (await call("GET", "/api/settings/slides", host("acme"))).json().items,
      publicSlides: (await call("GET", "/api/agency/slides", host("acme"))).json().items,
      departments: (await call("GET", "/api/settings/departments", host("acme"))).json().items,
      staff: (await call("GET", "/api/settings/staff", host("acme"))).json().items,
      permissionPeople: (
        await call("GET", "/api/settings/permissions/people", host("acme"))
      ).json(),
      options: (await call("GET", "/api/settings/staff/options", host("acme"))).json(),
    };
    const text = JSON.stringify(reads);
    for (const id of Object.values(beta)) expect(text).not.toContain(id);
    expect(text).not.toContain("Beta team");
  });

  it("refuses a department or manager from another agency on a staff member", async () => {
    const acmeStaff = (await call("GET", "/api/settings/staff", host("acme"))).json().items;
    const acmeAdmin = acmeStaff.find((person: { role: string }) => person.role === "admin").id;
    const base = {
      name: "Acme Admin",
      role: "admin",
      departmentId: null,
      reportsToId: null,
      version: 1,
    };
    for (const change of [{ departmentId: beta.departmentId }, { reportsToId: beta.adminId }]) {
      const res = await call("PUT", `/api/settings/staff/${acmeAdmin}`, host("acme"), {
        ...base,
        ...change,
      });
      expect(res.statusCode, JSON.stringify(change)).toBe(400);
    }
  });

  it("never hands work to another agency's staff, or offers them", async () => {
    const acmeStaff = (await call("GET", "/api/settings/staff", host("acme"))).json().items;
    const acmeAdmin = acmeStaff.find((person: { role: string }) => person.role === "admin").id;
    const url = `/api/settings/staff/${acmeAdmin}`;
    const holdings = await call("GET", `${url}/holdings`, host("acme"));
    expect(holdings.statusCode).toBe(200);
    expect(holdings.body).not.toContain(beta.adminId);
    const toBeta = await call("GET", `${url}/holdings?to=${beta.adminId}`, host("acme"));
    expect(toBeta.statusCode).toBe(400);
    const off = { active: false, handOverToId: beta.adminId };
    expect((await call("PUT", `${url}/active`, host("acme"), off)).statusCode).toBe(400);
  });

  it("confirms an email change only on the address of its own agency", async () => {
    const { testApp } = agencies;
    const changed = await call("PUT", `/api/settings/staff/${beta.adminId}/email`, host("beta"), {
      email: "renamed-admin@beta.test",
    });
    expect(changed.statusCode, changed.body).toBe(200);
    await testApp.mailSettled();
    const [, token] = /#token=([\w-]{43})/.exec(
      testApp.mail.lastTo("renamed-admin@beta.test")!.text,
    )!;
    const path = "/api/auth/email-change/check";
    expect((await call("POST", path, host("acme"), { token })).statusCode).toBe(410);
    expect((await call("POST", path, host("beta"), { token })).statusCode).toBe(200);
  });
});
