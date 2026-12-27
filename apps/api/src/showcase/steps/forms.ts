import type { ShowcaseContext } from "../showcase-context";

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

async function briefFor(ctx: ShowcaseContext, company: string) {
  const { title, about, opening, choice, closing } = ctx.sample.texts.brief;
  return {
    clientId: await ctx.clientId(company),
    title: title.ar,
    description: about.ar,
    sections: [
      {
        title: null,
        questions: [
          question(opening.question.ar),
          question(
            choice.question.ar,
            choice.options.map((option) => option.ar),
          ),
          question(closing.question.ar),
        ],
      },
    ],
  };
}

/** The brief: the second client has answered it, the third still has it to do. */
export async function seedForms(ctx: ShowcaseContext): Promise<void> {
  const manager = await ctx.director();
  const { clients, brief } = ctx.sample.texts;
  const answering = clients.second.name.ar;
  const answered = await manager.write<SavedForm>(
    "POST",
    "/api/forms",
    await briefFor(ctx, answering),
  );
  await manager.write("POST", "/api/forms", await briefFor(ctx, clients.third.name.ar));

  const [opening, choice, closing] = answered.sections[0]!.questions.map((q) => q.id);
  const owner = await ctx.as(ctx.ownerEmailOf(answering));
  await owner.write("POST", `/api/me/forms/${answered.id}/submit`, {
    version: answered.version,
    answers: [
      { questionId: opening, value: { text: brief.opening.answer.ar } },
      {
        questionId: choice,
        value: { choices: brief.choice.options.slice(0, 2).map((option) => option.ar) },
      },
      { questionId: closing, value: { text: brief.closing.answer.ar } },
    ],
  });
}
