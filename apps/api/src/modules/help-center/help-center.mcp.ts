import { Injectable } from "@nestjs/common";
import {
  helpQuestionInput,
  helpQuestionOutput,
  helpQuestionsInput,
  helpQuestionsOutput,
} from "@cpsdesk/contracts";
import { pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import { HelpCenterService } from "./help-center.service";

/** The Help Center as whoever writes it reads it, hidden questions included. */
@Injectable()
export class HelpQuestionReads {
  constructor(private readonly helpCenter: HelpCenterService) {}

  tools() {
    return [
      readTool(
        "list_help_questions",
        "List the Help Center's questions in the order clients see them, hidden ones included. get_help_question reads an answer.",
        helpQuestionsInput,
        helpQuestionsOutput,
        async (p, { page }) => {
          const { items } = await this.helpCenter.listQuestions(p.agencyId);
          return pageOfItems(items.map(withoutAnswer), page);
        },
      ),
      readTool(
        "get_help_question",
        "Read one Help Center question with its answer.",
        helpQuestionInput,
        helpQuestionOutput,
        (p, { id }) => this.helpCenter.question(p.agencyId, id),
      ),
    ];
  }
}

const withoutAnswer = <Item extends { answer: string }>({ answer: _answer, ...item }: Item) => item;
