import { z } from "zod";
import { listOf } from "../shared/paging";

/** What clients read: visible questions only. */
export const helpArticleSchema = z.object({
  id: z.uuid(),
  question: z.string(),
  /** Sanitised HTML. */
  answer: z.string(),
});
export type HelpArticle = z.infer<typeof helpArticleSchema>;
export const helpArticleListSchema = listOf(helpArticleSchema);
export type HelpArticleList = z.infer<typeof helpArticleListSchema>;

/** What whoever writes the Help Center works with. */
export const helpQuestionSchema = helpArticleSchema.extend({ hidden: z.boolean() });
export type HelpQuestion = z.infer<typeof helpQuestionSchema>;
export const helpQuestionListSchema = listOf(helpQuestionSchema);
export type HelpQuestionList = z.infer<typeof helpQuestionListSchema>;
