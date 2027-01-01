import { Injectable } from "@nestjs/common";
import { MAX_HELP_QUESTIONS, type SaveHelpQuestion } from "@cpsdesk/contracts";
import { change, requireChange } from "../mcp/changes/change";
import { cleanAnswer } from "./clean-answer";
import { HelpCenterService } from "./help-center.service";

/** Writing the Help Center through a connected app, as its page under Settings does. */
@Injectable()
export class HelpCenterChanges {
  constructor(private readonly helpCenter: HelpCenterService) {}

  tools() {
    return [this.add(), this.update(), this.reorder(), this.remove()];
  }

  private add() {
    return change(
      "add_help_question",
      "Add a question and its answer at the end of the Help Center. Clients see it at once unless it is hidden.",
      async ({ agency, actor }, input) => {
        cleanAnswer(input.answer);
        const { items } = await this.helpCenter.listQuestions(agency.id);
        requireChange(items.length < MAX_HELP_QUESTIONS);
        return {
          state: null,
          apply: async () => (await this.helpCenter.add(agency.id, input, actor)).id,
        };
      },
    );
  }

  private update() {
    return change(
      "update_help_question",
      "Change a Help Center question, its answer or whether it is hidden. What is left out stays as it is.",
      async ({ agency, actor }, { id, ...edits }) => {
        const current = await this.helpCenter.question(agency.id, id);
        const answer = edits.answer === undefined ? current.answer : cleanAnswer(edits.answer);
        const next: SaveHelpQuestion = {
          question: edits.question ?? current.question,
          answer,
          hidden: edits.hidden ?? current.hidden,
        };
        const replaces = (["question", "answer", "hidden"] as const).filter(
          (part) => next[part] !== current[part],
        );
        requireChange(replaces.length);
        return {
          state: current,
          names: { [id]: current.question },
          about: { hidden: current.hidden, replaces },
          apply: async () => (await this.helpCenter.update(agency.id, id, next, actor)).id,
        };
      },
    );
  }

  private reorder() {
    return change(
      "reorder_help_questions",
      "Change the order clients see the Help Center's questions in. List every question once, hidden ones included.",
      async ({ agency, actor }, { ids }) => {
        const { items } = await this.helpCenter.listQuestions(agency.id);
        const current = items.map((item) => item.id);
        requireChange(ids.length === current.length && current.every((id) => ids.includes(id)));
        requireChange(ids.some((id, index) => id !== current[index]));
        return {
          state: current,
          names: Object.fromEntries(items.map((item) => [item.id, item.question])),
          apply: async () => {
            await this.helpCenter.reorder(agency.id, ids, actor);
            return agency.id;
          },
        };
      },
    );
  }

  private remove() {
    return change(
      "remove_help_question",
      "Delete a Help Center question and its answer. This can't be undone. Hiding it with update_help_question keeps it.",
      async ({ agency, actor }, { id }) => {
        const current = await this.helpCenter.question(agency.id, id);
        return {
          state: current,
          names: { [id]: current.question },
          about: { hidden: current.hidden },
          apply: async () => {
            await this.helpCenter.remove(agency.id, id, actor);
            return id;
          },
        };
      },
    );
  }
}
