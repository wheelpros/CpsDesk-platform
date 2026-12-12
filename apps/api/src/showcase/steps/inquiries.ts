import { showcaseCopy } from "@cpsdesk/db";
import type { ShowcaseContext } from "../showcase-context";

const { inquiries: q } = showcaseCopy;

interface SavedInquiry {
  slug: string;
  questions: { id: string }[];
}

const question = (prompt: string, options: string[] = []) => ({
  id: null,
  type: options.length ? "checklist" : "text",
  prompt,
  required: true,
  options,
  single: true,
});

const leads = () => [
  {
    name: q.leadOne.ar,
    email: "abdulrahman@sanabel.example",
    company: q.leadOneCompany.ar,
    need: q.needSocial.ar,
  },
  {
    name: q.leadTwo.ar,
    email: "joud@joudfitness.example",
    company: q.leadTwoCompany.ar,
    need: q.needBrand.ar,
  },
  {
    name: q.leadThree.ar,
    email: "salman@alanazi.example",
    company: q.leadThreeCompany.ar,
    need: q.needWebsite.ar,
  },
];

/** A public consultation form, with three businesses that have already asked for a call. */
export async function seedInquiries(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const owners = await director.get<{ items: { id: string }[] }>("/api/inquiries/owners");
  const inquiry = await director.write<SavedInquiry>("POST", "/api/inquiries", {
    title: q.title.ar,
    intro: q.intro.ar,
    thankYou: q.thanks.ar,
    reference: null,
    slug: "free-consultation",
    ownerUserId: owners.items[0]!.id,
    emailRule: "required",
    phoneRule: "optional",
    closesOn: null,
    takingAnswers: true,
    questions: [
      question(q.company.ar),
      question(q.need.ar, [q.needSocial.ar, q.needWebsite.ar, q.needBrand.ar]),
    ],
  });

  const [company, need] = inquiry.questions.map((question) => question.id);
  for (const lead of leads()) {
    await ctx.api.anonymous().write("POST", `/api/public/inquiries/${inquiry.slug}/leads`, {
      name: lead.name,
      email: lead.email,
      startedAt: Date.now() - 3 * 60_000,
      answers: { [company!]: lead.company, [need!]: [lead.need] },
    });
  }
}
