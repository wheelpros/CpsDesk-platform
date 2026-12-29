import { sharedSampleTexts } from "@cpsdesk/db";
import type { ShowcaseContext } from "../showcase-context";

/** A few answers, so a client's Help Center has something to read. */
export async function seedHelpCenter(ctx: ShowcaseContext): Promise<void> {
  const director = await ctx.director();
  for (const { question, answer } of sharedSampleTexts.helpQuestions) {
    await director.write("POST", "/api/settings/help-questions", {
      question: question.ar,
      answer: answer.ar,
      hidden: false,
    });
  }
}
