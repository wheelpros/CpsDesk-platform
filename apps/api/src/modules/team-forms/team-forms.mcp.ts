import { Injectable } from "@nestjs/common";
import {
  searchInput,
  teamFormInput,
  teamFormListOutput,
  teamFormOutput,
  type FormAnswer,
} from "@cpsdesk/contracts";
import { pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import { TeamResultsService } from "./results/results.service";
import { connectedViewer } from "./team-viewer";
import { TeamFormsService } from "./team.service";

function shown(answers: FormAnswer[] | null, questions: { id: string | null }[]) {
  if (!answers) return null;
  const ids = new Set(questions.map((question) => question.id));
  return answers
    .filter((answer) => ids.has(answer.questionId))
    .map(({ file, ...answer }) => ({ ...answer, hasFile: !!file }));
}

@Injectable()
export class TeamFormReads {
  constructor(
    private readonly forms: TeamFormsService,
    private readonly results: TeamResultsService,
  ) {}
  tools() {
    return [
      readTool(
        "list_team_forms",
        "List forms colleagues sent you and forms you sent. Those waiting for your answer come first.",
        searchInput,
        teamFormListOutput,
        (p, q) => this.forms.pageFor(p.agencyId, connectedViewer(p, "team_forms:read"), q),
      ),
      readTool(
        "get_team_form",
        "Read a team form, a page of questions and your answers to them. With canReadAll, people lists who answered. Pass a userId from it as personId for that person's answers.",
        teamFormInput,
        teamFormOutput,
        async (p, { id, page, personId, peoplePage }) => {
          const viewer = connectedViewer(p, "team_forms:read");
          const { sections, answers, ...form } = await this.forms.detailFor(p.agencyId, viewer, id);
          const questions = pageOfItems(
            sections.flatMap((section) => section.questions),
            page,
          );
          const given =
            personId === undefined
              ? answers
              : await this.results.answersOf(p.agencyId, viewer, id, personId);
          return {
            ...form,
            questions,
            answers: shown(given, questions.items),
            people: form.canReadAll
              ? await this.results.pageFor(p.agencyId, viewer, id, peoplePage)
              : null,
          };
        },
      ),
    ];
  }
}
