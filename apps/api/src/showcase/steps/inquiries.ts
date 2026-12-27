import { sharedSampleTexts, type SampleSet } from "@cpsdesk/db";
import type { ShowcaseContext } from "../showcase-context";

const { inquiry: shared, people } = sharedSampleTexts;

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

/** Three people who asked, each for a different thing. */
function leadsIn({ needs, leads }: SampleSet["texts"]["inquiry"]) {
  const [first, second, third] = leads;
  return [
    { ...first, name: people.leadOne.ar, need: needs[0].ar },
    { ...second, name: people.leadTwo.ar, need: needs[2].ar },
    { ...third, name: people.leadThree.ar, need: needs[1].ar },
  ];
}

/** A public consultation form, with three businesses that have already asked for a call. */
export async function seedInquiries(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  const { inquiry: q } = ctx.sample.texts;
  const owners = await director.get<{ items: { id: string }[] }>("/api/inquiries/owners");
  const inquiry = await director.write<SavedInquiry>("POST", "/api/inquiries", {
    title: q.title.ar,
    intro: q.intro.ar,
    thankYou: shared.thanks.ar,
    reference: null,
    slug: "free-consultation",
    ownerUserId: owners.items[0]!.id,
    emailRule: "required",
    phoneRule: "optional",
    closesOn: null,
    takingAnswers: true,
    questions: [
      question(shared.company.ar),
      question(
        shared.need.ar,
        q.needs.map((need) => need.ar),
      ),
    ],
  });

  const [company, need] = inquiry.questions.map((question) => question.id);
  for (const lead of leadsIn(q)) {
    await ctx.api.anonymous().write("POST", `/api/public/inquiries/${inquiry.slug}/leads`, {
      name: lead.name,
      email: lead.email,
      startedAt: Date.now() - 3 * 60_000,
      answers: { [company!]: lead.company.ar, [need!]: [lead.need] },
    });
  }
}
