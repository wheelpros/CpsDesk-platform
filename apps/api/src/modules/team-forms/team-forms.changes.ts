import { Injectable } from "@nestjs/common";
import { checkAnswers } from "../forms/form-rules";
import { change, requireChange } from "../mcp/changes/change";
import type { RecordFacts } from "../mcp/changes/record-names";
import { TeamAnswerService } from "./answer/answer.service";
import { TeamResultsService } from "./results/results.service";
import { connectedViewer } from "./team-viewer";
import { TeamFormsService } from "./team.service";

const NAMED_RECIPIENTS = 10;

function recipientsOf(people: { name: string }[]): RecordFacts {
  const more = people.length - NAMED_RECIPIENTS;
  return {
    recipientCount: people.length,
    recipients: people.slice(0, NAMED_RECIPIENTS).map((person) => person.name),
    ...(more > 0 && { otherRecipients: more }),
  };
}

@Injectable()
export class TeamFormChanges {
  constructor(
    private readonly forms: TeamFormsService,
    private readonly answers: TeamAnswerService,
    private readonly results: TeamResultsService,
  ) {}
  tools() {
    return [
      change(
        "send_team_form",
        "Send a form to colleagues. Each is notified and can answer once.",
        async ({ agency, user, actor, key }, input) => {
          const people = await this.forms.prepareSend(agency, user, input);
          const picked = people.filter((person) => input.audience.userIds.includes(person.id));
          return {
            state: people,
            names: Object.fromEntries(picked.map((person) => [person.id, person.name])),
            about: recipientsOf(people),
            apply: async () =>
              (await this.forms.send(agency, user, { ...input, idempotencyKey: key }, actor)).id,
          };
        },
      ),
      change(
        "close_team_form",
        "Close a team form to answers, or reopen it with closed set to false.",
        async ({ agency, user, actor, principal }, { id, closed }) => {
          const viewer = connectedViewer(principal, "team_forms:write");
          const form = await this.forms.detailFor(agency.id, viewer, id);
          requireChange(form.canManage && form.closed !== closed);
          const { total, submitted } = await this.results.pageFor(agency.id, viewer, id, 1);
          return {
            state: form.closed,
            names: { [form.id]: form.title },
            about: {
              status: form.closed ? "closed" : "open",
              answered: submitted,
              stillWaiting: total - submitted,
            },
            apply: async () => (await this.forms.state(agency.id, user, id, closed, actor)).id,
          };
        },
      ),
      change(
        "delete_team_form",
        "Permanently delete a team form. Its questions, answers and uploaded files are erased for good.",
        async ({ agency, user, actor, principal }, { id }) => {
          const viewer = connectedViewer(principal, "form_deletion:write");
          const form = await this.forms.detailFor(agency.id, viewer, id);
          requireChange(form.canManage);
          const { total, submitted } = await this.results.pageFor(agency.id, viewer, id, 1);
          return {
            state: submitted,
            names: { [form.id]: form.title },
            about: {
              sender: form.sender,
              peopleWhoAnswered: submitted,
              stillWaiting: total - submitted,
            },
            apply: async () => {
              await this.forms.delete(agency.id, user, id, submitted, actor);
              return id;
            },
          };
        },
        (holds) => holds.has("team_forms.send"),
      ),
      change(
        "answer_team_form",
        "Send your answers to a team form. They can't be changed afterwards.",
        async ({ agency, user, actor }, { id, answers }) => {
          const form = await this.forms.detail(agency.id, user, id);
          const questions = form.sections.flatMap((section) => section.questions);
          // A required file can only be uploaded in the portal, so such a form is refused here.
          requireChange(form.canAnswer && !("problem" in checkAnswers(questions, answers)));
          return {
            state: form,
            names: {
              [form.id]: form.title,
              ...Object.fromEntries(questions.map((q) => [q.id, q.prompt])),
            },
            about: { sender: form.sender },
            apply: async () => {
              await this.answers.submit(agency.id, user, id, { answers }, actor);
              return form.id;
            },
          };
        },
      ),
    ];
  }
}
