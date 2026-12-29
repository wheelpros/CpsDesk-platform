import {
  helpQuestionListSchema,
  helpQuestionSchema,
  type HelpQuestion,
  type HelpQuestionList,
  type SaveHelpQuestion,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const QUESTIONS = "/settings/help-questions";

export const helpQuestionsApi = {
  list: (): Promise<HelpQuestionList> => request(helpQuestionListSchema, QUESTIONS),
  add: (input: SaveHelpQuestion): Promise<HelpQuestion> =>
    request(helpQuestionSchema, QUESTIONS, send("POST", input)),
  update: (id: string, input: SaveHelpQuestion): Promise<HelpQuestion> =>
    request(helpQuestionSchema, `${QUESTIONS}/${id}`, send("PUT", input)),
  remove: (id: string): Promise<null> => request(z.null(), `${QUESTIONS}/${id}`, send("DELETE")),
  reorder: (ids: string[]): Promise<HelpQuestionList> =>
    request(helpQuestionListSchema, `${QUESTIONS}/order`, send("PUT", { ids })),
};

export const helpQuestionsQuery = queryOptions({
  queryKey: ["settings", "help-questions"],
  queryFn: helpQuestionsApi.list,
});
