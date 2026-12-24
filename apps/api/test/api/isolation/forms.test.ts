import { describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call, clientsOf } = agencies;

describe("forms across agencies", () => {
  const question = {
    id: null,
    type: "text",
    prompt: "What do you sell?",
    required: true,
    options: [],
    single: false,
  };
  const body = (clientId: string) => ({
    clientId,
    title: "Isolation form",
    description: null,
    sections: [{ title: null, questions: [question] }],
  });

  it("can't see, change, decide on or answer another agency's form", async () => {
    const [client] = await clientsOf("beta");
    const created = await call("POST", "/api/forms", host("beta"), body(client!.id));
    expect(created.statusCode).toBe(201);
    const form = created.json();
    const url = `/api/forms/${form.id}`;
    const mine = `/api/me/forms/${form.id}`;
    const asClient = caller(agencies.testApp.app);
    const clientCookie = await signInAs(agencies.testApp.app, "client");
    const answers = { version: form.version, answers: [] };
    const attempts = await Promise.all([
      call("GET", url, host("acme")),
      call("PUT", url, host("acme"), { ...body(client!.id), version: form.version }),
      call("POST", `${url}/approve`, host("acme"), { version: form.version }),
      call("POST", `${url}/return`, host("acme"), { version: form.version, note: "no" }),
      call("POST", `${url}/withdraw`, host("acme"), { version: form.version }),
      call("DELETE", url, host("acme"), { version: form.version, confirm: "DELETE" }),
      call("GET", `${url}/response`, host("acme")),
      call("GET", `${url}/export`, host("acme")),
      call("GET", `${url}/files/${form.id}`, host("acme")),
      call("GET", `/api/clients/${client!.id}/forms`, host("acme")),
      asClient(clientCookie, "GET", mine),
      asClient(clientCookie, "PUT", `${mine}/draft`, { answers: {} }),
      asClient(clientCookie, "POST", `${mine}/submit`, answers),
      asClient(clientCookie, "POST", `${mine}/questions/${form.sections[0].questions[0].id}/file`),
      asClient(clientCookie, "GET", `${mine}/files/${form.id}`),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual(attempts.map(() => 404));
    const listed = (await call("GET", "/api/forms", host("acme"))).json();
    expect(listed.items.map((item: { id: string }) => item.id)).not.toContain(form.id);
    expect(listed.clients.map((item: { id: string }) => item.id)).not.toContain(client!.id);
    const own = (await asClient(clientCookie, "GET", "/api/me/forms")).json().items;
    expect(own.map((item: { id: string }) => item.id)).not.toContain(form.id);
    expect((await call("GET", url, host("beta"))).json().version).toBe(form.version);
  });

  it("can't build for another agency's client", async () => {
    const [client] = await clientsOf("beta");
    const res = await call("POST", "/api/forms", host("acme"), body(client!.id));
    expect(res.statusCode).toBe(404);
    const options = (await call("GET", "/api/forms/clients", host("acme"))).json().items;
    expect(options.map((item: { id: string }) => item.id)).not.toContain(client!.id);
  });

  it("can't take another agency's question into its own form", async () => {
    const [betaClient] = await clientsOf("beta");
    const [acmeClient] = await clientsOf("acme");
    const theirs = (await call("POST", "/api/forms", host("beta"), body(betaClient!.id))).json();
    const mine = (await call("POST", "/api/forms", host("acme"), body(acmeClient!.id))).json();
    const stolen = { ...question, id: theirs.sections[0].questions[0].id };
    const res = await call("PUT", `/api/forms/${mine.id}`, host("acme"), {
      ...body(acmeClient!.id),
      version: mine.version,
      sections: [{ title: null, questions: [stolen] }],
    });
    expect(res.statusCode).toBe(400);
  });
});
