import type { CreateInquiry, InquiryDetail, LeadDetail } from "@cpsdesk/contracts";
import { caller } from "./people";
import { freshAddress, hostOf, originOf, type TestApp } from "./test-app";

type Input = Omit<CreateInquiry, "ownerUserId"> & { ownerUserId?: string };

let slugs = 0;

/** A request body for a new inquiry with one text question and one checklist. */
export function inquiryInput(input: Partial<Input> = {}): Input {
  slugs += 1;
  return {
    title: "Free growth consultation",
    intro: null,
    thankYou: "Thanks, we'll call you.",
    reference: null,
    slug: `growth-${slugs}`,
    emailRule: "required",
    phoneRule: "optional",
    closesOn: null,
    takingAnswers: true,
    questions: [
      {
        id: null,
        type: "text",
        prompt: "Company name",
        required: true,
        options: [],
        single: false,
      },
      {
        id: null,
        type: "checklist",
        prompt: "What should grow first?",
        required: true,
        options: ["Sales", "Brand"],
        single: true,
      },
    ],
    ...input,
  };
}

/** Build and answer inquiries on the same agency host. */
export function inquiryFixtures(testApp: TestApp, subdomain = "acme") {
  const call = caller(testApp.app, subdomain);
  const ownerOf = async (cookie: string) =>
    (await call(cookie, "GET", "/api/inquiries/owners")).json().items[0].id as string;

  async function create(cookie: string, input: Partial<Input> = {}): Promise<InquiryDetail> {
    const body = { ownerUserId: await ownerOf(cookie), ...inquiryInput(input) };
    const res = await call(cookie, "POST", "/api/inquiries", body);
    if (res.statusCode !== 201) throw new Error(res.body);
    return res.json();
  }

  const idOf = async (cookie: string) =>
    (await call(cookie, "GET", "/api/auth/me")).json().id as string;

  /** A visitor answering the form, the way the public page does. */
  async function submit(inquiry: InquiryDetail, input: object = {}): Promise<void> {
    const [company, goal] = inquiry.questions;
    const res = await testApp.app.inject({
      method: "POST",
      url: `/api/public/inquiries/${inquiry.slug}/leads`,
      payload: {
        name: "Sam Lee",
        email: "sam@example.com",
        startedAt: Date.now() - 60_000,
        answers: { [company!.id]: "Northwind", [goal!.id]: ["Brand"] },
        ...input,
      },
      remoteAddress: freshAddress(),
      headers: { host: hostOf(subdomain), origin: originOf(subdomain) },
    });
    if (res.statusCode !== 201) throw new Error(res.body);
  }

  /** The newest lead of an inquiry, as staff see it. */
  async function latestLead(cookie: string, inquiry: InquiryDetail): Promise<LeadDetail> {
    const page = (await call(cookie, "GET", `/api/inquiries/leads?inquiry=${inquiry.id}`)).json();
    return (await call(cookie, "GET", `/api/inquiries/leads/${page.items[0].id}`)).json();
  }

  return { call, create, ownerOf, idOf, submit, latestLead };
}

/** The detail turned back into what the builder sends. */
export function asUpdate(inquiry: InquiryDetail, input: Partial<CreateInquiry> = {}) {
  return {
    title: inquiry.title,
    intro: inquiry.intro,
    thankYou: inquiry.thankYou,
    reference: inquiry.reference,
    slug: inquiry.slug,
    ownerUserId: inquiry.owner.id,
    emailRule: inquiry.emailRule,
    phoneRule: inquiry.phoneRule,
    closesOn: inquiry.closesOn,
    takingAnswers: inquiry.status === "open",
    questions: inquiry.questions,
    version: inquiry.version,
    ...input,
  };
}
