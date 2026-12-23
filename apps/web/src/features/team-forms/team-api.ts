import {
  teamAudienceOptions,
  teamFormPage,
  teamFormDetail,
  teamResultsPage,
  uploadedAnswerFileSchema,
  type SendTeamForm,
  type TeamFormDetail,
  type SubmittedAnswer,
} from "@cpsdesk/contracts";
import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { request, send } from "@/shared/lib/api";
import { isFilled, type Answers } from "../forms/answer/answers";

const path = "/team-forms";
export const teamApi = {
  list: (page: number, search: string) =>
    request(teamFormPage, path + "?" + new URLSearchParams({ page: String(page), search })),
  people: () => request(teamAudienceOptions, path + "/people"),
  open: (id: string) => request(teamFormDetail, path + "/" + id),
  create: (input: SendTeamForm) => request(teamFormDetail, path, send("POST", input)),
  state: (id: string, closed: boolean) =>
    request(teamFormDetail, path + "/" + id + "/state", send("PUT", { closed })),
  delete: (id: string, answered: number) =>
    request(z.null(), path + "/" + id, send("DELETE", { answered, confirm: "DELETE" })),
  exportUrl: (id: string) => `/api${path}/${id}/export`,
  results: (id: string, page: number) =>
    request(teamResultsPage, path + "/" + id + "/results?page=" + page),
  async submit(id: string, values: Answers) {
    const answers: SubmittedAnswer[] = [];
    for (const [questionId, answer] of Object.entries(values)) {
      if (!isFilled(answer)) continue;
      if (answer instanceof File) {
        const body = new FormData();
        body.append("file", answer);
        const file = await request(
          uploadedAnswerFileSchema,
          `${path}/${id}/questions/${questionId}/file`,
          { method: "POST", body },
        );
        answers.push({ questionId, value: { fileId: file.id } });
      } else
        answers.push({
          questionId,
          value: typeof answer === "string" ? { text: answer } : { choices: answer },
        });
    }
    return request(z.null(), path + "/" + id + "/submit", send("POST", { answers }));
  },
};

export const teamFormQuery = (id: string) =>
  queryOptions({ queryKey: ["team-forms", "detail", id], queryFn: () => teamApi.open(id) });

export function useRefreshTeamForms() {
  const client = useQueryClient();
  return (form?: TeamFormDetail) => {
    if (form) client.setQueryData(["team-forms", "detail", form.id], form);
    return Promise.all([
      client.invalidateQueries({ queryKey: ["team-forms"] }),
      client.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
    ]);
  };
}
