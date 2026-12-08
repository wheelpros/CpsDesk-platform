import type { CreateInquiry, InquiryDetail } from "@cpsdesk/contracts";
import { caller } from "./people";
import type { TestApp } from "./test-app";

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

/** Building inquiries as a signed-in staff member of acme. */
export function inquiryFixtures(testApp: TestApp) {
  const call = caller(testApp.app);
  const ownerOf = async (cookie: string) =>
    (await call(cookie, "GET", "/api/inquiries/owners")).json().items[0].id as string;

  async function create(cookie: string, input: Partial<Input> = {}): Promise<InquiryDetail> {
    const body = { ownerUserId: await ownerOf(cookie), ...inquiryInput(input) };
    const res = await call(cookie, "POST", "/api/inquiries", body);
    if (res.statusCode !== 201) throw new Error(res.body);
    return res.json();
  }

  return { call, create, ownerOf };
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
