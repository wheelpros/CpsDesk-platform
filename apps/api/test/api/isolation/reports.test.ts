import { beforeAll, describe, expect, it } from "vitest";
import { multipartFile } from "../support/multipart";
import { hostOf as host, originOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, cookies } = agencies;
const at = (path: string) => `/api/activity-reports${path}`;

const answers = {
  outstanding: null,
  priorities: null,
  challenges: null,
  challengePriority: null,
};
const planned = { title: "Beta's work", details: null };
const worked = { ...planned, status: "todo", outcome: null };
const own = { title: "Beta's report", reviewerIds: [], activities: [worked], endOfDay: answers };
const template = { name: "Beta's template", activities: [planned] };

const upload = (subdomain: string, reportId: string) => {
  const file = { name: "b.pdf", type: "application/pdf", content: Buffer.from("%PDF-1.7 beta") };
  const { payload, contentType } = multipartFile("file", file);
  return agencies.testApp.app.inject({
    method: "POST",
    url: at(`/${reportId}/files`),
    payload,
    headers: {
      host: host(subdomain),
      origin: originOf(subdomain),
      cookie: cookies[subdomain]!,
      "content-type": contentType,
    },
  });
};

const beta = {} as { reportId: string; activityId: string; fileId: string; templateId: string };

beforeAll(async () => {
  beta.reportId = (await call("POST", at(""), host("beta"), own)).json().id;
  const report = (await upload("beta", beta.reportId)).json();
  beta.activityId = report.activities[0].id;
  beta.fileId = report.files[0].id;
  beta.templateId = (await call("POST", at("/templates"), host("beta"), template)).json().id;
});

describe("activity reports across agencies", () => {
  it("never opens or changes another agency's report, file or template", async () => {
    const { reportId, activityId, fileId, templateId } = beta;
    const one = `/${reportId}`;
    const plan = { title: "Taken", dueDate: "2099-01-01", activities: [planned], version: 1 };
    const verdicts = [{ activityId, result: "approved" }];
    const reviewerIds = [(await call("GET", "/api/auth/me", host("acme"))).json().id];
    for (const [method, path, payload] of [
      ["GET", one, undefined],
      ["PUT", one, { ...own, version: 1 }],
      ["PUT", `${one}/plan`, plan],
      ["PUT", `${one}/activities/${activityId}`, { status: "done", outcome: null }],
      ["DELETE", `${one}/activities/${activityId}`, undefined],
      ["POST", `${one}/activities`, planned],
      ["PUT", `${one}/end-of-day`, answers],
      ["PUT", `${one}/reviewers`, { reviewerIds, version: 1 }],
      ["POST", `${one}/send`, undefined],
      ["POST", `${one}/review`, { verdicts, note: null, version: 1 }],
      ["POST", `${one}/reopen`, undefined],
      ["GET", `/files/${fileId}`, undefined],
      ["DELETE", `${one}/files/${fileId}`, undefined],
      ["PUT", `/templates/${templateId}`, { ...template, version: 1 }],
      ["DELETE", `/templates/${templateId}`, undefined],
      ["DELETE", one, undefined],
    ] as const) {
      const res = await call(method, at(path), host("acme"), payload);
      expect(res.statusCode, `${method} ${path}`).toBe(404);
    }
    expect((await upload("acme", reportId)).statusCode).toBe(404);
    const kept = (await call("GET", at(one), host("beta"))).json();
    expect(kept).toMatchObject({ title: "Beta's report", stage: "progress" });
  });

  it("never lists another agency's reports, people, templates or unfinished work", async () => {
    for (const path of ["/mine", "/team", "/options", "/templates", "/unfinished"]) {
      const res = await call("GET", at(path), host("acme"));
      expect(res.statusCode, path).toBe(200);
      expect(res.body, path).not.toContain("Beta's");
    }
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    expect((await call("GET", at("/options"), host("acme"))).body).not.toContain(betaDirector);
  });

  it("can't request a report from another agency's person, or have them review", async () => {
    const betaDirector = (await call("GET", "/api/auth/me", host("beta"))).json().id;
    const request = {
      title: "Smuggled",
      personIds: [betaDirector],
      dueDate: "2099-01-01",
      activities: [planned],
    };
    expect((await call("POST", at("/requests"), host("acme"), request)).statusCode).toBe(400);
    const reviewed = { ...own, reviewerIds: [betaDirector] };
    expect((await call("POST", at(""), host("acme"), reviewed)).statusCode).toBe(400);
  });

  it("answers a malformed id as it answers an unknown one", async () => {
    for (const id of ["not-an-id", crypto.randomUUID()]) {
      expect((await call("GET", at(`/${id}`), host("acme"))).statusCode).toBe(404);
      expect((await call("POST", at(`/${id}/send`), host("acme"))).statusCode).toBe(404);
      expect((await call("GET", at(`/files/${id}`), host("acme"))).statusCode).toBe(404);
    }
  });
});
