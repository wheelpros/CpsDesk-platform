import { showcaseCopy } from "@cpsdesk/db";
import { ownerEmailOf, type ShowcaseContext } from "../showcase-context";

const { companies, forms: f } = showcaseCopy;

interface SavedForm {
  id: string;
  version: number;
  sections: { questions: { id: string }[] }[];
}

const question = (prompt: string, options: string[] = []) => ({
  id: null,
  type: options.length ? "checklist" : "text",
  prompt,
  required: true,
  options,
  single: false,
});

const briefFor = async (ctx: ShowcaseContext, company: string) => ({
  clientId: await ctx.clientId(company),
  title: f.briefTitle.ar,
  description: f.briefAbout.ar,
  sections: [
    {
      title: null,
      questions: [
        question(f.audience.ar),
        question(f.goals.ar, [f.goalBookings.ar, f.goalBrand.ar, f.goalInfo.ar]),
        question(f.competitors.ar),
      ],
    },
  ],
});

/** The website brief: Lumen has answered it, Cedar still has it to do. */
export async function seedForms(ctx: ShowcaseContext): Promise<void> {
  const manager = await ctx.director();
  const answered = await manager.write<SavedForm>(
    "POST",
    "/api/forms",
    await briefFor(ctx, companies.lumen.ar),
  );
  await manager.write("POST", "/api/forms", await briefFor(ctx, companies.cedar.ar));

  const [audience, goals, competitors] = answered.sections[0]!.questions.map((q) => q.id);
  const owner = await ctx.as(ownerEmailOf(companies.lumen.ar));
  await owner.write("POST", `/api/me/forms/${answered.id}/submit`, {
    version: answered.version,
    answers: [
      { questionId: audience, value: { text: f.audienceAnswer.ar } },
      { questionId: goals, value: { choices: [f.goalBookings.ar, f.goalBrand.ar] } },
      { questionId: competitors, value: { text: f.competitorsAnswer.ar } },
    ],
  });
}
