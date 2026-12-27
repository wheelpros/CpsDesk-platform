import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Agency, DemoAllowance } from "@cpsdesk/contracts";
import { ADDS, UNCOUNTED } from "../../../src/modules/demo/limits/approved-actions";
import { ruleFor } from "../../../src/modules/demo/limits/demo-rules";
import { REFUSED } from "../../../src/modules/demo/limits/refused-actions";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { signIn, staffEmailOf } from "../support/test-app";
import { daysFromNow, startDemoSite, type DemoSite } from "./support/demo-site";

const MAIN = "acme";
const COPY = "demo-limits00";
const FORM = "/api/public/inquiries/free-consultation";

let site: DemoSite;
let code: string;
let visitor: string;

beforeAll(async () => {
  site = await startDemoSite();
  code = await site.addLink(COPY, {});
  await site.keeper.work();
  visitor = await site.visit(code);
}, 240_000);

afterAll(async () => {
  await site?.close();
});

type Method = Parameters<DemoSite["ask"]>[1];
const ask = (method: Method, url: string, payload?: object) =>
  site.ask(COPY, method, url, { cookie: visitor, payload });
const send = (route: string, payload: object = {}) => {
  const [method, path] = route.split(" ") as [Method, string];
  return ask(
    method,
    path.replace(/:\w+/g, () => crypto.randomUUID()),
    payload,
  );
};
const codeIn = (answer: Awaited<ReturnType<typeof ask>>) =>
  answer.statusCode < 400 ? null : answer.json().error.code;
const left = async (): Promise<DemoAllowance> => (await ask("GET", "/api/demo/allowance")).json();

describe("what a visitor's demo refuses", () => {
  it("is every action on the refused list", async () => {
    const passed: string[] = [];
    for (const route of REFUSED) {
      const answer = await send(route);
      // Connected apps are switched off here, so their routes aren't there at all.
      if (codeIn(answer) !== "demo_refused" && !isUnknown(route, answer.statusCode))
        passed.push(`${route}: ${answer.statusCode}`);
    }
    expect(passed).toEqual([]);
  });

  it("is a change nobody has decided about", () => {
    expect(ruleFor("POST", "/api/brand-new", true)).toEqual({ kind: "refused" });
    expect(ruleFor("GET", "/api/brand-new", false)).toEqual({ kind: "refused" });
    expect(ruleFor("GET", "/api/brand-new", true)).toEqual({ kind: "allowed" });
  });

  it("is never an approved action", async () => {
    for (const route of [...UNCOUNTED, ...Object.values(ADDS).flat()]) {
      const answer = await send(route);
      expect(answer.statusCode, route).toBeLessThan(500);
      expect(codeIn(answer), route).not.toBe("demo_refused");
    }
  });

  it("is a file sent to any route, an approved one included", async () => {
    const answer = await site.ask(COPY, "POST", "/api/projects", {
      cookie: visitor,
      headers: { "content-type": "multipart/form-data; boundary=x" },
      payload: '--x\r\ncontent-disposition: form-data; name="file"; filename="a"\r\n\r\na\r\n--x--',
    });
    expect(codeIn(answer)).toBe("demo_refused");
  });

  it("is signing in with the sample's password", async () => {
    const answer = await site.ask(COPY, "POST", "/api/auth/sign-in", {
      payload: { email: staffEmailOf(COPY), password: DEMO_PASSWORD },
    });
    expect(codeIn(answer)).toBe("demo_refused");
  });
});

const isUnknown = (route: string, status: number) =>
  status === 404 && /mcp|oauth|connected-apps/.test(route);

describe("what a visitor can add and delete", () => {
  let chat: string;
  const write = (body = "Hello") =>
    ask("POST", `/api/messages/chats/${chat}/messages`, {
      body,
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    });
  const erase = (id: string) => ask("DELETE", `/api/messages/chats/${chat}/messages/${id}`);

  beforeAll(async () => {
    const contacts = await ask("GET", "/api/messages/contacts");
    chat = contacts.json().items.find((each: { chatId: string | null }) => each.chatId).chatId;
  });

  it("isn't used up by something that was never added", async () => {
    expect((await left()).messages).toEqual({ additions: 5, deletions: 2 });
    expect((await write("")).statusCode).toBe(400);
    expect((await erase(crypto.randomUUID())).statusCode).toBe(404);
    expect((await left()).messages).toEqual({ additions: 5, deletions: 2 });
  });

  it("is five of a kind, even when they are sent together, and two deletions", async () => {
    const sent = await Promise.all(Array.from({ length: 8 }, () => write()));
    const made = sent.filter((answer) => answer.statusCode === 201);
    expect(made).toHaveLength(5);
    expect(sent.map(codeIn).filter(Boolean)).toEqual(Array(3).fill("demo_limit_reached"));

    const ids = made.map((answer) => answer.json().id as string);
    expect((await erase(ids[0]!)).statusCode).toBe(200);
    expect((await erase(ids[1]!)).statusCode).toBe(200);
    expect(codeIn(await erase(ids[2]!))).toBe("demo_limit_reached");
  });

  it("doesn't come back by deleting, or by opening the link again", async () => {
    visitor = await site.visit(code);
    expect((await left()).messages).toEqual({ additions: 0, deletions: 0 });
    expect(codeIn(await write())).toBe("demo_limit_reached");
  });

  it("is counted for each page apart", async () => {
    expect((await left()).projects).toEqual({ additions: 5, deletions: 2 });
  });

  it("leaves editing free", async () => {
    const { items } = (await ask("GET", "/api/projects")).json();
    for (let turn = 0; turn < 7; turn++) {
      const answer = await ask("PUT", `/api/clients/${items[0].client.id}/note`, {
        body: `Note ${turn}`,
      });
      expect(answer.statusCode).toBeLessThan(300);
    }
  });

  it("isn't limited on the main demo, which has no allowance either", async () => {
    const director = await signIn(site.app, MAIN);
    const answer = await site.ask(MAIN, "GET", "/api/demo/allowance", { cookie: director });
    expect(answer.statusCode).toBe(404);
    const changed = await site.ask(MAIN, "PUT", "/api/settings/branding/color", {
      cookie: director,
      payload: { color: "#0b6e4f" },
    });
    expect(changed.statusCode).toBe(200);
  });
});

describe("the world outside a visitor's demo", () => {
  const client = {
    company: "Northwind",
    ownerName: "Sam Field",
    ownerEmail: "stranger@elsewhere.example",
  };

  it("gets no email from it, though the main demo's still go out", async () => {
    await site.mailSettled();
    const before = site.mail.sent.length;
    expect((await ask("POST", "/api/clients", client)).statusCode).toBe(201);
    await site.mailSettled();
    expect(site.mail.sent).toHaveLength(before);

    const director = await signIn(site.app, MAIN);
    await site.ask(MAIN, "POST", "/api/clients", { cookie: director, payload: client });
    await site.mailSettled();
    expect(site.mail.sent.at(-1)).toMatchObject({ to: client.ownerEmail });
  });

  it("can't open its public forms; the visitor can", async () => {
    expect((await site.ask(COPY, "GET", FORM)).statusCode).toBe(404);
    expect((await site.ask(COPY, "POST", `${FORM}/leads`, { payload: {} })).statusCode).toBe(404);
    expect((await ask("GET", FORM)).statusCode).toBe(200);
  });

  it("can't ask for an account, on the demo site either", async () => {
    const payload = {
      name: "Sam Field",
      email: "sam@field.example",
      company: "Field",
      locale: "en",
    };
    expect((await site.ask(MAIN, "POST", "/api/sign-up", { payload })).statusCode).toBe(404);
    const profile = (await site.ask(MAIN, "GET", "/api/agency")).json<Agency>();
    expect(profile).toMatchObject({ signUpOpen: false, givesDemoLinks: true, demoCopy: null });
  });
});

describe("after the end", () => {
  it("only says so, whatever is asked", async () => {
    await site.changeCopy(COPY, { endsAt: daysFromNow(-0.01) });
    for (const [method, url] of [
      ["GET", "/api/projects"],
      ["POST", "/api/projects"],
      ["GET", FORM],
      ["GET", "/api/demo/allowance"],
    ] as const)
      expect(codeIn(await ask(method, url)), url).toBe("demo_ended");

    const profile = (await site.ask(COPY, "GET", "/api/agency")).json<Agency>();
    expect(profile).toMatchObject({
      name: "Haddad Studio",
      signInMethods: [],
      givesDemoLinks: false,
      demoCopy: { ended: true, contactUrl: "https://cpsdesk.com/contact/" },
    });
  });
});
