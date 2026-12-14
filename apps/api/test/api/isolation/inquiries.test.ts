import { describe, expect, it } from "vitest";
import { inquiryInput } from "../support/inquiry-fixtures";
import { hostOf as host } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call } = agencies;

async function inquiryOf(subdomain: string, input = {}) {
  const owners = (await call("GET", "/api/inquiries/owners", host(subdomain))).json().items;
  const res = await call("POST", "/api/inquiries", host(subdomain), {
    ...inquiryInput(input),
    ownerUserId: owners[0].id,
  });
  return res.json();
}

describe("inquiries across agencies", () => {
  it("can't see, change, close, copy or delete another agency's inquiry", async () => {
    const theirs = await inquiryOf("beta");
    const url = `/api/inquiries/${theirs.id}`;
    const attempts = await Promise.all([
      call("POST", `${url}/read`, host("acme")),
      call("GET", url, host("acme")),
      call("PUT", url, host("acme"), {
        ...inquiryInput(),
        ownerUserId: theirs.owner.id,
        version: 1,
      }),
      call("POST", `${url}/status`, host("acme"), { status: "closed" }),
      call("POST", `${url}/duplicate`, host("acme")),
      call("DELETE", url, host("acme")),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual(attempts.map(() => 404));
    const listed = (await call("GET", "/api/inquiries", host("acme"))).json();
    expect(listed.items.map((item: { id: string }) => item.id)).not.toContain(theirs.id);
    expect((await call("GET", url, host("beta"))).json().status).toBe("open");
  });

  it("can't give an inquiry to another agency's staff or take its questions", async () => {
    const theirs = await inquiryOf("beta");
    const mine = await inquiryOf("acme");
    const owned = await call("POST", "/api/inquiries", host("acme"), {
      ...inquiryInput(),
      ownerUserId: theirs.owner.id,
    });
    expect(owned.statusCode).toBe(400);
    const stolen = await call("PUT", `/api/inquiries/${mine.id}`, host("acme"), {
      ...inquiryInput({ slug: mine.slug }),
      ownerUserId: mine.owner.id,
      version: mine.version,
      questions: [theirs.questions[0]],
    });
    expect(stolen.statusCode).toBe(400);
  });

  it("lets each agency use the same link", async () => {
    const theirs = await inquiryOf("beta");
    const mine = await inquiryOf("acme", { slug: theirs.slug });
    expect(mine.slug).toBe(theirs.slug);
  });

  it("opens another agency's link only on that agency's address", async () => {
    const theirs = await inquiryOf("beta", { title: "Beta's form" });
    const link = `/api/public/inquiries/${theirs.slug}`;
    expect((await call("GET", link, host("acme"))).statusCode).toBe(404);
    const lead = { name: "Sam", email: "sam@example.com", answers: {}, startedAt: 0 };
    expect((await call("POST", `${link}/leads`, host("acme"), lead)).statusCode).toBe(404);
    expect((await call("GET", link, host("beta"))).json().title).toBe("Beta's form");
  });
});

describe("leads across agencies", () => {
  async function leadOf(subdomain: string) {
    const inquiry = await inquiryOf(subdomain);
    const [company, goal] = inquiry.questions;
    await call("POST", `/api/public/inquiries/${inquiry.slug}/leads`, host(subdomain), {
      name: "Sam Lee",
      email: "sam@example.com",
      startedAt: Date.now() - 60_000,
      answers: { [company.id]: "Northwind", [goal.id]: ["Brand"] },
    });
    const page = (
      await call("GET", `/api/inquiries/leads?inquiry=${inquiry.id}`, host(subdomain))
    ).json();
    return { inquiry, lead: page.items[0] };
  }

  it("can't read, work, export or delete another agency's leads", async () => {
    const { inquiry, lead } = await leadOf("beta");
    const url = `/api/inquiries/leads/${lead.id}`;
    const client = { company: "Northwind", ownerName: "Sam Lee", ownerEmail: "sam@beta-lead.test" };
    const attempts = await Promise.all([
      call("GET", url, host("acme")),
      call("POST", `${url}/status`, host("acme"), { status: "archived" }),
      call("POST", `${url}/notes`, host("acme"), { body: "Mine" }),
      call("POST", `${url}/client`, host("acme"), client),
      call("DELETE", url, host("acme")),
      call("GET", `/api/inquiries/${inquiry.id}/leads/export`, host("acme")),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual(attempts.map(() => 404));
    const listed = (
      await call("GET", `/api/inquiries/leads?inquiry=${inquiry.id}`, host("acme"))
    ).json();
    expect(listed.items).toEqual([]);
    const theirs = (await call("GET", url, host("beta"))).json();
    expect(theirs).toMatchObject({ status: "new", notes: [], client: null });
  });
});
